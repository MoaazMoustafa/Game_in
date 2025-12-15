# E-Commerce API

A production-ready, scalable e-commerce backend API built with NestJS, PostgreSQL, and Redis. Features include JWT authentication with Role-Based Access Control (RBAC), product management with caching, and real-time order tracking.

## Features

- **Advanced Authentication & User Management**
  - Email/password authentication with JWT
  - Role-Based Access Control (Admin & Customer)
  - Strict password policy validation
  - Extensible architecture ready for OAuth providers

- **Product Inventory & Management**
  - Full CRUD operations for products
  - Advanced filtering (category, price range, availability)
  - Pagination support
  - Redis caching for optimized performance
  - Admin-only product management

- **Order System**
  - Multi-item order creation
  - Server-side total calculation
  - Order status management (Pending → Processing → Shipped → Delivered)
  - Stock validation and management
  - Role-based order access control

- **Security & Performance**
  - Rate limiting to prevent API abuse
  - Helmet for HTTP security headers
  - Global exception handling
  - Structured logging system
  - Input validation and sanitization
  - CORS configuration

- **Developer Experience**
  - Comprehensive Swagger/OpenAPI documentation
  - Docker Compose for one-command deployment
  - Database seeding scripts
  - Integration tests
  - Clean, modular architecture

## Technology Stack

- **Framework**: NestJS (Node.js)
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Caching**: Redis
- **Authentication**: JWT with Passport.js
- **Validation**: class-validator, class-transformer
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest, Supertest
- **Containerization**: Docker, Docker Compose

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Docker and Docker Compose (for containerized deployment)
- PostgreSQL (if running locally without Docker)
- Redis (if running locally without Docker)

## Installation & Setup

### Option 1: Using Docker (Recommended)

1. **Clone the repository**
```bash
git clone <repository-url>
cd api
```

2. **Create environment file**
```bash
cp .env.example .env
```

3. **Start all services with Docker Compose**
```bash
docker-compose up -d
```

This will start:
- PostgreSQL database on port 5432
- Redis cache on port 6379
- NestJS API on port 3000

4. **Seed the database**
```bash
docker-compose exec api npm run seed
```

The API will be available at:
- API: http://localhost:3000/api
- Swagger Docs: http://localhost:3000/api/docs

### Option 2: Local Development

1. **Install dependencies**
```bash
npm install
```

2. **Set up environment variables**

Create a `.env` file in the root directory:
```env
# Application
NODE_ENV=development
PORT=3000

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=ecommerce

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
JWT_EXPIRES_IN=24h

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=100

# Seeding
ADMIN_EMAIL=admin@game-in.com
ADMIN_PASSWORD=Admin@123456
ADMIN_NAME=Admin User
```

3. **Start PostgreSQL and Redis**

Make sure you have PostgreSQL and Redis running locally.

4. **Run database migrations** (automatic with synchronize in dev mode)

5. **Seed the database**
```bash
npm run seed
```

6. **Start the application**
```bash
# Development mode with hot-reload
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

## Database Seeding

The seed script creates:
- **Admin User**: `admin@game-in.com` / `Admin@123456`
- **15 Sample Products** across different categories (Electronics, Furniture, Accessories, Storage)

To run the seeder:
```bash
npm run seed
```

The seeder is idempotent and will skip existing records.

## API Documentation

### Interactive API Documentation

Once the application is running, visit the Swagger documentation:
- **URL**: http://localhost:3000/api/docs

The Swagger UI provides:
- Complete API endpoint documentation
- Request/response schemas
- Try-it-out functionality
- Authentication testing

### API Endpoints

#### Authentication (`/api/auth`)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/signup` | Register a new user | No |
| POST | `/auth/login` | Login with email/password | No |
| GET | `/auth/profile` | Get current user profile | Yes |

#### Products (`/api/products`)

| Method | Endpoint | Description | Auth Required | Role |
|--------|----------|-------------|---------------|------|
| POST | `/products` | Create a product | Yes | Admin |
| GET | `/products` | List products with filters | No | - |
| GET | `/products/:id` | Get product by ID | No | - |
| PATCH | `/products/:id` | Update a product | Yes | Admin |
| DELETE | `/products/:id` | Delete a product | Yes | Admin |

**Query Parameters for GET /products:**
- `category`: Filter by category
- `minPrice`: Minimum price filter
- `maxPrice`: Maximum price filter
- `available`: Filter by availability (true/false)
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10)

#### Orders (`/api/orders`)

| Method | Endpoint | Description | Auth Required | Role |
|--------|----------|-------------|---------------|------|
| POST | `/orders` | Create an order | Yes | Customer/Admin |
| GET | `/orders` | List orders | Yes | Customer (own) / Admin (all) |
| GET | `/orders/:id` | Get order details | Yes | Owner / Admin |
| PATCH | `/orders/:id/status` | Update order status | Yes | Admin |

### Example Requests

#### Register a User
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "User@123456",
    "name": "John Doe"
  }'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@game-in.com",
    "password": "Admin@123456"
  }'
```

#### Create a Product (Admin)
```bash
curl -X POST http://localhost:3000/api/products \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gaming Laptop",
    "description": "High-performance gaming laptop",
    "price": 1299.99,
    "category": "Electronics",
    "stock": 10,
    "available": true
  }'
```

#### Get Products with Filters
```bash
curl "http://localhost:3000/api/products?category=Electronics&minPrice=50&maxPrice=200&page=1&limit=10"
```

#### Create an Order
```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "productId": "PRODUCT_UUID",
        "quantity": 2
      }
    ]
  }'
```

#### Update Order Status (Admin)
```bash
curl -X PATCH http://localhost:3000/api/orders/ORDER_UUID/status \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "processing"
  }'
```

## Testing

### Run Integration Tests
```bash
npm run test:e2e
```

The test suite includes:
- **Authentication Tests**: Signup, login, password validation, token validation
- **Product Tests**: CRUD operations, filtering, pagination, RBAC
- **Order Tests**: Order creation, status management, access control

### Test Coverage
```bash
npm run test:cov
```

## Project Structure

```
api/
├── src/
│   ├── modules/
│   │   ├── auth/                 # Authentication module
│   │   │   ├── dto/              # Data Transfer Objects
│   │   │   ├── strategies/       # Passport strategies
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.module.ts
│   │   ├── users/                # User management
│   │   │   ├── entities/
│   │   │   ├── users.service.ts
│   │   │   └── users.module.ts
│   │   ├── products/             # Product management
│   │   │   ├── dto/
│   │   │   ├── entities/
│   │   │   ├── products.controller.ts
│   │   │   ├── products.service.ts
│   │   │   └── products.module.ts
│   │   └── orders/               # Order management
│   │       ├── dto/
│   │       ├── entities/
│   │       ├── orders.controller.ts
│   │       ├── orders.service.ts
│   │       └── orders.module.ts
│   ├── common/
│   │   ├── decorators/           # Custom decorators
│   │   ├── guards/               # Auth & role guards
│   │   ├── filters/              # Exception filters
│   │   ├── interceptors/         # Logging interceptor
│   │   └── services/             # Shared services (Redis, Logger)
│   ├── config/                   # Configuration files
│   ├── database/
│   │   ├── entities/             # Base entities
│   │   ├── migrations/           # Database migrations
│   │   └── seeders/              # Database seeders
│   ├── app.module.ts
│   └── main.ts
├── test/                         # Integration tests
├── docker-compose.yml
├── Dockerfile
├── package.json
└── README.md
```

## Architecture Decisions

### Extensible Authentication

The authentication system is designed with extensibility in mind:

- **Strategy Pattern**: Uses Passport.js strategies for pluggable authentication methods
- **Current Implementation**: Email/Password (LocalStrategy) with JWT
- **Future-Ready**: New providers (Google OAuth, Facebook, etc.) can be added without refactoring the core auth module
- **How to Add OAuth**:
  1. Install provider strategy (e.g., `passport-google-oauth20`)
  2. Create new strategy file (e.g., `google.strategy.ts`)
  3. Register strategy in `auth.module.ts`
  4. Add new endpoint in controller

### TypeORM Choice

We chose TypeORM for this project because:

- **Native Integration**: First-class NestJS support with decorators
- **Active Record Pattern**: Familiar to most developers and easy to use
- **Mature Ecosystem**: Well-documented with large community
- **Migration System**: Built-in migration generation and management
- **TypeScript Support**: Excellent type safety and autocompletion

### Redis Caching Strategy

- **Cache Layer**: Product listing endpoints use Redis with 5-minute TTL
- **Cache Invalidation**: Automatic invalidation on product create/update/delete
- **Performance**: Dramatically reduces database load for frequently accessed data
- **Pattern-Based Deletion**: Uses key patterns for efficient cache clearing

### Folder Structure Philosophy

- **Module-Based**: Each feature is self-contained in its own module
- **Common Utilities**: Shared code (guards, decorators, filters) in common folder
- **Separation of Concerns**: Clear separation between DTOs, entities, services, and controllers
- **Testability**: Structure supports easy unit and integration testing

## Security Features

- **Password Security**: bcrypt hashing with cost factor 10
- **JWT Tokens**: Secure token-based authentication
- **Input Validation**: class-validator for DTO validation
- **Rate Limiting**: @nestjs/throttler prevents API abuse
- **Helmet**: HTTP security headers
- **CORS**: Configurable cross-origin resource sharing
- **SQL Injection Protection**: TypeORM parameterized queries
- **Data Sanitization**: Whitelist and forbidNonWhitelisted options

## Performance Optimizations

- **Redis Caching**: 5-minute cache for product listings
- **Database Indexing**: Indexes on frequently queried fields
- **Eager/Lazy Loading**: Optimized entity relationships
- **Pagination**: Prevents loading large datasets
- **Connection Pooling**: Efficient database connection management

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | API server port | `3000` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | `postgres` |
| `DB_NAME` | Database name | `ecommerce` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `JWT_SECRET` | JWT signing secret | - |
| `JWT_EXPIRES_IN` | Token expiration | `24h` |
| `THROTTLE_TTL` | Rate limit window (ms) | `60000` |
| `THROTTLE_LIMIT` | Max requests per window | `100` |
| `ADMIN_EMAIL` | Seeded admin email | `admin@game-in.com` |
| `ADMIN_PASSWORD` | Seeded admin password | `Admin@123456` |
| `ADMIN_NAME` | Seeded admin name | `Admin User` |

## Scripts

| Script | Description |
|--------|-------------|
| `npm run start` | Start the application |
| `npm run start:dev` | Start with hot-reload |
| `npm run start:prod` | Start in production mode |
| `npm run build` | Build the application |
| `npm run seed` | Seed the database |
| `npm run test` | Run unit tests |
| `npm run test:e2e` | Run integration tests |
| `npm run test:cov` | Generate test coverage |
| `npm run lint` | Lint and fix code |
| `npm run format` | Format code with Prettier |

## Troubleshooting

### Docker Issues

**Problem**: Containers won't start
```bash
# Check logs
docker-compose logs api
docker-compose logs postgres
docker-compose logs redis

# Rebuild containers
docker-compose down -v
docker-compose up --build
```

### Database Connection Issues

**Problem**: Cannot connect to database
- Verify PostgreSQL is running: `docker-compose ps` or `pg_isready`
- Check environment variables in `.env`
- Ensure database exists: `createdb ecommerce`

### Redis Connection Issues

**Problem**: Cache not working
- Verify Redis is running: `redis-cli ping` (should return PONG)
- Check Redis host and port in `.env`

### Port Already in Use

```bash
# Find process using port 3000
lsof -i :3000
# Kill the process
kill -9 <PID>
```

## License

UNLICENSED - Private Project

## Support

For issues, questions, or contributions, please contact the development team.

---

**Built with ❤️ for GAME ING**
