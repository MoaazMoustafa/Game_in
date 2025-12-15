import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { FilterOrderDto } from './dto/filter-order.dto';
import { ProductsService } from '../products/products.service';
import { User, UserRole } from '../users/entities/user.entity';

@Injectable()
export class OrdersService {
  private readonly statusTransitions: Record<OrderStatus, OrderStatus[]> = {
    [OrderStatus.PENDING]: [OrderStatus.PROCESSING],
    [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED],
    [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
    [OrderStatus.DELIVERED]: [],
  };

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    private readonly productsService: ProductsService,
  ) {}

  async create(createOrderDto: CreateOrderDto, userId: string): Promise<Order> {
    if (!createOrderDto.items || createOrderDto.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

      return await this.orderRepository.manager.transaction(
        async (transactionalEntityManager) => {
          let totalAmount = 0;
          const orderItems: Partial<OrderItem>[] = [];

          for (const item of createOrderDto.items) {
            // Use SELECT FOR UPDATE to lock the product row
            const product = await transactionalEntityManager
              .createQueryBuilder()
              .select('product')
              .from('products', 'product')
              .where('product.id = :id', { id: item.productId })
              .setLock('pessimistic_write')
              .getOne();

            if (!product) {
              throw new BadRequestException(
                `Product with ID ${item.productId} not found`,
              );
            }

            // Check stock availability with locked row
            if (!product.available || product.stock < item.quantity) {
              throw new BadRequestException(
                `Product ${product.name} is not available or has insufficient stock`,
              );
            }

            const itemTotal = Number(product.price) * item.quantity;
            totalAmount += itemTotal;

            orderItems.push({
              productId: item.productId,
              quantity: item.quantity,
              priceAtPurchase: Number(product.price),
            });

            // Decrement stock immediately within the lock
            product.stock -= item.quantity;
            await transactionalEntityManager.save(product);
          }

        const order = this.orderRepository.create({
          userId,
          totalAmount,
          status: OrderStatus.PENDING,
          orderItems: orderItems as OrderItem[],
        });

          // Save the order with all items
          const savedOrder = await transactionalEntityManager.save(order);

          return savedOrder;
      },
    );
  }

  async findAll(
    user: any,
    filterDto: FilterOrderDto,
  ): Promise<{
    data: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { status, page = 1, limit = 10 } = filterDto;

    const queryBuilder = this.orderRepository.createQueryBuilder('order');

    if (user.role !== UserRole.ADMIN) {
      queryBuilder.andWhere('order.userId = :userId', { userId: user.sub });
    }


    if (status) {
      queryBuilder.andWhere('order.status = :status', { status });
    }

    queryBuilder.orderBy('order.createdAt', 'DESC');

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string, user: any): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    if (user.role !== UserRole.ADMIN && order.userId !== user.sub) {
      throw new ForbiddenException('You do not have permission to view this order');
    }

    return order;
  }

  async updateStatus(
    id: string,
    updateOrderStatusDto: UpdateOrderStatusDto,
  ): Promise<Order> {
    const order = await this.orderRepository.findOne({ where: { id } });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    const allowedTransitions = this.statusTransitions[order.status];
    if (!allowedTransitions.includes(updateOrderStatusDto.status)) {
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${updateOrderStatusDto.status}`,
      );
    }

    order.status = updateOrderStatusDto.status;
    return this.orderRepository.save(order);
  }
}

