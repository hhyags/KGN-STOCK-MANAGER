import prisma from '../../../lib/prisma';
import ProductsClient from './ProductsClient';

export default async function ProductsPage() {
  // Fetch all products with relations (including soft-deleted for recycle bin)
  const products = await prisma.product.findMany({
    where: { deletedAt: null },
    include: {
      category: true,
      brand: true,
      supplier: true,
      inventories: {
        where: { deletedAt: null },
        include: { warehouse: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Fetch deleted products for recycle bin
  const deletedProducts = await prisma.product.findMany({
    where: { deletedAt: { not: null } },
    include: { category: true, brand: true },
    orderBy: { deletedAt: 'desc' },
  });

  // Fetch dropdown data
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  const brands = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  const warehouses = await prisma.warehouse.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  const suppliers = await prisma.supplier.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  // Compute stock status for each product
  const productsWithStock = products.map(p => {
    const totalStock = p.inventories.reduce((sum, inv) => sum + inv.quantity, 0);
    let stockStatus = 'in-stock';
    if (totalStock <= 0) stockStatus = 'out-of-stock';
    else if (totalStock <= p.minStock) stockStatus = 'low-stock';

    return {
      ...p,
      totalStock,
      stockStatus,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    };
  });

  return (
    <div className="kgn-products-page-wrapper">
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>
          Product Management
        </h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          Add, edit, and manage your complete product catalog with inventory tracking, AI insights, and batch management.
        </p>
      </div>

      <ProductsClient
        initialProducts={productsWithStock}
        deletedProducts={deletedProducts}
        categories={categories}
        brands={brands}
        warehouses={warehouses}
        suppliers={suppliers}
      />
    </div>
  );
}
