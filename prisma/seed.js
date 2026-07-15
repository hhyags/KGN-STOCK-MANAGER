const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${key}`;
}

async function main() {
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!password || password.length < 12) {
    throw new Error('SEED_ADMIN_PASSWORD must contain at least 12 characters.');
  }

  await prisma.user.upsert({
    where: { email: 'kgnwatersuppliers786@gmail.com' },
    update: {},
    create: {
      name: 'Stock Owner',
      email: 'kgnwatersuppliers786@gmail.com',
      passwordHash: hashPassword(password),
      role: 'Owner',
      status: 'Active',
      createdBy: 'seed',
    },
  });

  const mainWarehouse = await prisma.warehouse.create({
    data: { name: 'Main Warehouse', location: 'Primary storage', createdBy: 'seed' },
  });
  await prisma.warehouse.create({
    data: { name: 'Shop Inventory', location: 'Retail stock', createdBy: 'seed' },
  });

  const category = await prisma.category.create({
    data: { name: 'Packaged Beverages', createdBy: 'seed' },
  });
  const brand = await prisma.brand.create({
    data: { name: 'Sample Brand', createdBy: 'seed' },
  });
  const supplier = await prisma.supplier.create({
    data: { name: 'Sample Supplier', email: 'supplier@example.com', createdBy: 'seed' },
  });
  const product = await prisma.product.create({
    data: {
      name: 'Sample Product',
      sku: 'SAMPLE-001',
      price: 25,
      costPrice: 18,
      categoryId: category.id,
      brandId: brand.id,
      supplierId: supplier.id,
      minStock: 10,
      reorderLevel: 20,
      createdBy: 'seed',
    },
  });

  await prisma.inventory.create({
    data: {
      productId: product.id,
      warehouseId: mainWarehouse.id,
      quantity: 100,
      batchNumber: 'SAMPLE-BATCH-001',
      rackLocation: 'A-01',
      createdBy: 'seed',
    },
  });
  await prisma.stockTransaction.create({
    data: {
      productId: product.id,
      warehouseId: mainWarehouse.id,
      type: 'INITIAL',
      quantity: 100,
      reference: 'SEED',
      notes: 'Initial sample stock',
      createdBy: 'seed',
    },
  });

  console.log('Stock management seed completed. Login: kgnwatersuppliers786@gmail.com');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
