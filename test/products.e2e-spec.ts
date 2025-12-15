import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Products (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let customerToken: string;
  let productId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    // Create admin user (using seeded admin or create new)
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@game-in.com',
        password: 'Admin@123456',
      });

    if (adminLogin.status === 200) {
      adminToken = adminLogin.body.access_token;
    }

    // Create customer user
    const timestamp = Date.now();
    const customerSignup = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({
        email: `customer${timestamp}@example.com`,
        password: 'Customer@123',
        name: 'Customer User',
      });

    customerToken = customerSignup.body.access_token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/api/products (POST)', () => {
    it('should create a product as admin', () => {
      if (!adminToken) {
        return Promise.resolve(); // Skip if no admin token
      }

      return request(app.getHttpServer())
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Product',
          description: 'A test product description',
          price: 99.99,
          category: 'Test Category',
          stock: 50,
          available: true,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.name).toBe('Test Product');
          productId = res.body.id;
        });
    });

    it('should fail to create product as customer', () => {
      return request(app.getHttpServer())
        .post('/api/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Test Product',
          description: 'A test product description',
          price: 99.99,
          category: 'Test Category',
          stock: 50,
          available: true,
        })
        .expect(403);
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer())
        .post('/api/products')
        .send({
          name: 'Test Product',
          description: 'A test product description',
          price: 99.99,
          category: 'Test Category',
          stock: 50,
        })
        .expect(401);
    });
  });

  describe('/api/products (GET)', () => {
    it('should get all products without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/products')
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('total');
          expect(res.body).toHaveProperty('page');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should filter products by category', () => {
      return request(app.getHttpServer())
        .get('/api/products?category=Electronics')
        .expect(200)
        .expect((res) => {
          expect(res.body.data.every((p) => p.category === 'Electronics')).toBe(
            true,
          );
        });
    });

    it('should filter products by price range', () => {
      return request(app.getHttpServer())
        .get('/api/products?minPrice=50&maxPrice=100')
        .expect(200)
        .expect((res) => {
          expect(
            res.body.data.every((p) => p.price >= 50 && p.price <= 100),
          ).toBe(true);
        });
    });

    it('should paginate products', () => {
      return request(app.getHttpServer())
        .get('/api/products?page=1&limit=5')
        .expect(200)
        .expect((res) => {
          expect(res.body.data.length).toBeLessThanOrEqual(5);
          expect(res.body.page).toBe(1);
          expect(res.body.limit).toBe(5);
        });
    });
  });

  describe('/api/products/:id (GET)', () => {
    it('should get a single product', async () => {
      if (!productId) {
        // Get any product from the list
        const products = await request(app.getHttpServer())
          .get('/api/products')
          .expect(200);

        if (products.body.data.length > 0) {
          productId = products.body.data[0].id;
        } else {
          return Promise.resolve();
        }
      }

      return request(app.getHttpServer())
        .get(`/api/products/${productId}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('name');
        });
    });

    it('should return 404 for non-existent product', () => {
      return request(app.getHttpServer())
        .get('/api/products/00000000-0000-0000-0000-000000000000')
        .expect(404);
    });
  });

  describe('/api/products/:id (PATCH)', () => {
    it('should update product as admin', async () => {
      if (!adminToken || !productId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .patch(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          price: 149.99,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.price).toBe('149.99');
        });
    });

    it('should fail to update as customer', async () => {
      if (!productId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .patch(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          price: 149.99,
        })
        .expect(403);
    });
  });

  describe('/api/products/:id (DELETE)', () => {
    it('should fail to delete as customer', async () => {
      if (!productId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('should delete product as admin', async () => {
      if (!adminToken || !productId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });
});

