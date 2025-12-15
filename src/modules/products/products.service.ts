import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { FilterProductDto } from './dto/filter-product.dto';
import { RedisService } from '../../common/services/redis.service';

@Injectable()
export class ProductsService {
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = 'products:';

  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly redisService: RedisService,
  ) {}

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const product = this.productRepository.create(createProductDto);
    const savedProduct = await this.productRepository.save(product);
    await this.invalidateCache();
    return savedProduct;
  }

  async findAll(filterDto: FilterProductDto): Promise<{
    data: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { category, minPrice, maxPrice, available, page = 1, limit = 10 } = filterDto;
    
    const cacheKey = `${this.CACHE_PREFIX}list:${JSON.stringify(filterDto)}`;
    const cached = await this.redisService.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const queryBuilder = this.productRepository.createQueryBuilder('product');

    if (category) {
      queryBuilder.andWhere('product.category = :category', { category });
    }

    if (minPrice !== undefined) {
      queryBuilder.andWhere('product.price >= :minPrice', { minPrice });
    }

    if (maxPrice !== undefined) {
      queryBuilder.andWhere('product.price <= :maxPrice', { maxPrice });
    }

    if (available !== undefined) {
      queryBuilder.andWhere('product.available = :available', { available });
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    const result = {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };

    await this.redisService.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);

    return result;
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return product;
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    Object.assign(product, updateProductDto);
    const updated = await this.productRepository.save(product);
    await this.invalidateCache();
    return updated;
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
    await this.invalidateCache();
  }

  private async invalidateCache(): Promise<void> {
    await this.redisService.delPattern(`${this.CACHE_PREFIX}*`);
  }

  async checkStock(productId: string, quantity: number): Promise<boolean> {
    const product = await this.findOne(productId);
    return product.stock >= quantity && product.available;
  }

  async decrementStock(productId: string, quantity: number): Promise<void> {
    // Atomic UPDATE with stock check in WHERE clause
    // This prevents race conditions and is more efficient
    const result = await this.productRepository
      .createQueryBuilder()
      .update()
      .set({ stock: () => `stock - ${quantity}` })
      .where('id = :id', { id: productId })
      .andWhere('stock >= :quantity', { quantity })
      .andWhere('available = :available', { available: true })
      .execute();

    // If no rows were affected, stock was insufficient
    if (result.affected === 0) {
      const product = await this.findOne(productId);
      if (!product.available) {
        throw new BadRequestException('Product is not available');
      }
      throw new BadRequestException('Insufficient stock');
    }

    // Invalidate cache after stock change
    await this.invalidateCache();
  }
}

