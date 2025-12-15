import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Orders (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let customerToken: string;
  let orderId: string;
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

    // Login as admin
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'admin@game-in.com',
        password: 'Admin@123456',
      });

    if (adminLogin.status === 200) {
      adminToken = adminLogin.body.access_token;
    }

    // Create customer
    const timestamp = Date.now();
    const customerSignup = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({
        email: `ordercustomer${timestamp}@example.com`,
        password: 'Customer@123',
        name: 'Order Customer',
      });

    customerToken = customerSignup.body.access_token;

    // Get a product for testing
    const products = await request(app.getHttpServer())
      .get('/api/products')
      .expect(200);

    if (products.body.data.length > 0) {
      productId = products.body.data[0].id;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/api/orders (POST)', () => {
    it('should create an order as customer', () => {
      if (!productId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [
            {
              productId: productId,
              quantity: 2,
            },
          ],
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('totalAmount');
          expect(res.body.status).toBe('pending');
          expect(res.body.orderItems).toHaveLength(1);
          orderId = res.body.id;
        });
    });

    it('should fail without authentication', () => {
      if (!productId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .post('/api/orders')
        .send({
          items: [
            {
              productId: productId,
              quantity: 1,
            },
          ],
        })
        .expect(401);
    });

    it('should fail with empty items', () => {
      return request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [],
        })
        .expect(400);
    });

    it('should fail with invalid product', () => {
      return request(app.getHttpServer())
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          items: [
            {
              productId: '00000000-0000-0000-0000-000000000000',
              quantity: 1,
            },
          ],
        })
        .expect(400);
    });
  });

  describe('/api/orders (GET)', () => {
    it('should get customer own orders', () => {
      return request(app.getHttpServer())
        .get('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(res.body).toHaveProperty('total');
          expect(res.body).toHaveProperty('page');
          expect(Array.isArray(res.body.data)).toBe(true);
          if (res.body.data.length > 0) {
            expect(res.body.data[0]).toHaveProperty('id');
            expect(res.body.data[0]).toHaveProperty('status');
          }
        });
    });

    it('should get all orders as admin', () => {
      if (!adminToken) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .get('/api/orders')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('data');
          expect(Array.isArray(res.body.data)).toBe(true);
        });
    });

    it('should fail without authentication', () => {
      return request(app.getHttpServer()).get('/api/orders').expect(401);
    });
  });

  describe('/api/orders/:id (GET)', () => {
    it('should get order details for owner', () => {
      if (!orderId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(orderId);
        });
    });

    it('should get order details for admin', () => {
      if (!adminToken || !orderId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
    });
  });

  describe('/api/orders/:id/status (PATCH)', () => {
    it('should update order status as admin', () => {
      if (!adminToken || !orderId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'processing',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.status).toBe('processing');
        });
    });

    it('should fail to update as customer', () => {
      if (!orderId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          status: 'shipped',
        })
        .expect(403);
    });

    it('should fail with invalid status transition', () => {
      if (!adminToken || !orderId) {
        return Promise.resolve();
      }

      return request(app.getHttpServer())
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'delivered',
        })
        .expect(400);
    });
  });
});

