import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { UsersService } from '../../modules/users/users.service';
import { ProductsService } from '../../modules/products/products.service';
import { UserRole } from '../../modules/users/entities/user.entity';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const usersService = app.get(UsersService);
  const productsService = app.get(ProductsService);

  console.log('🌱 Starting database seeding...');

  try {
    // Seed Admin User
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@game-in.com';
    const existingAdmin = await usersService.findByEmail(adminEmail);

    if (!existingAdmin) {
      await usersService.create(
        adminEmail,
        process.env.ADMIN_PASSWORD || 'Admin@123456',
        process.env.ADMIN_NAME || 'Admin User',
        UserRole.ADMIN,
      );
      console.log('✅ Admin user created');
    } else {
      console.log('ℹ️  Admin user already exists');
    }

    // Seed Sample Products
    const sampleProducts = [
      {
        name: 'Wireless Gaming Mouse',
        description: 'High-precision wireless gaming mouse with RGB lighting',
        price: 59.99,
        category: 'Electronics',
        stock: 50,
        available: true,
      },
      {
        name: 'Mechanical Keyboard',
        description: 'RGB mechanical keyboard with blue switches',
        price: 129.99,
        category: 'Electronics',
        stock: 30,
        available: true,
      },
      {
        name: 'Gaming Headset',
        description: '7.1 surround sound gaming headset with noise cancellation',
        price: 89.99,
        category: 'Electronics',
        stock: 40,
        available: true,
      },
      {
        name: '4K Gaming Monitor',
        description: '27-inch 4K gaming monitor with 144Hz refresh rate',
        price: 499.99,
        category: 'Electronics',
        stock: 15,
        available: true,
      },
      {
        name: 'Gaming Chair',
        description: 'Ergonomic gaming chair with lumbar support',
        price: 299.99,
        category: 'Furniture',
        stock: 20,
        available: true,
      },
      {
        name: 'USB-C Hub',
        description: '7-in-1 USB-C hub with HDMI, USB 3.0, and SD card reader',
        price: 39.99,
        category: 'Accessories',
        stock: 100,
        available: true,
      },
      {
        name: 'Laptop Stand',
        description: 'Aluminum laptop stand with adjustable height',
        price: 49.99,
        category: 'Accessories',
        stock: 60,
        available: true,
      },
      {
        name: 'Webcam 1080p',
        description: 'Full HD 1080p webcam with autofocus',
        price: 79.99,
        category: 'Electronics',
        stock: 35,
        available: true,
      },
      {
        name: 'Desk Mat',
        description: 'Extra large desk mat with anti-slip base',
        price: 24.99,
        category: 'Accessories',
        stock: 80,
        available: true,
      },
      {
        name: 'External SSD 1TB',
        description: 'Portable 1TB external SSD with USB 3.1',
        price: 149.99,
        category: 'Storage',
        stock: 45,
        available: true,
      },
      {
        name: 'Wireless Earbuds',
        description: 'True wireless earbuds with active noise cancellation',
        price: 119.99,
        category: 'Electronics',
        stock: 55,
        available: true,
      },
      {
        name: 'Cable Management Kit',
        description: 'Complete cable management solution for clean desk setup',
        price: 19.99,
        category: 'Accessories',
        stock: 120,
        available: true,
      },
      {
        name: 'Blue Light Glasses',
        description: 'Computer glasses with blue light filtering',
        price: 34.99,
        category: 'Accessories',
        stock: 70,
        available: true,
      },
      {
        name: 'Streaming Microphone',
        description: 'Professional USB streaming microphone with pop filter',
        price: 159.99,
        category: 'Electronics',
        stock: 25,
        available: true,
      },
      {
        name: 'RGB Light Strips',
        description: '16.4ft RGB LED light strips with remote control',
        price: 29.99,
        category: 'Accessories',
        stock: 90,
        available: true,
      },
    ];

    let productsCreated = 0;
    for (const product of sampleProducts) {
      try {
        await productsService.create(product);
        productsCreated++;
      } catch (error) {
        // Product might already exist, skip
      }
    }

    console.log(`✅ ${productsCreated} products created`);
    console.log('🎉 Database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

seed();

