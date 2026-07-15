import prisma from '../../../../lib/prisma';
import ProductDetailClient from './ProductDetailClient';
import { notFound } from 'next/navigation';

export default async function ProductDetailPage({ params }) {
  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      category: true,
      brand: true,
      supplier: true,
      inventories: {
        where: { deletedAt: null },
        include: { warehouse: true },
      },
      invoiceItems: {
        where: { deletedAt: null },
        include: {
          invoice: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      purchaseItems: {
        where: { deletedAt: null },
        include: {
          purchaseOrder: {
            include: { supplier: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      stockTransactions: {
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 30,
      },
    },
  });

  if (!product || product.deletedAt) {
    notFound();
  }

  // Calculate summary stats
  const totalStock = product.inventories.reduce((sum, inv) => sum + inv.quantity, 0);
  const totalSold = product.invoiceItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPurchased = product.purchaseItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalRevenue = product.invoiceItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const totalCost = product.purchaseItems.reduce((sum, item) => sum + (item.costPrice * item.quantity), 0);
  const grossProfit = totalRevenue - totalCost;

  let stockStatus = 'In Stock';
  if (totalStock <= 0) stockStatus = 'Out of Stock';
  else if (totalStock <= product.minStock) stockStatus = 'Low Stock';

  const summary = {
    totalStock,
    totalSold,
    totalPurchased,
    totalRevenue,
    totalCost,
    grossProfit,
    stockStatus,
  };

  return (
    <div>
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
          <a href="/dashboard/products" style={{ fontSize: '13px', color: '#2563eb', textDecoration: 'none', fontWeight: '600' }}>
            ← Back to Products
          </a>
        </div>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>
          {product.name}
        </h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          SKU: {product.sku} · {product.category.name} · {product.brand.name}
        </p>
      </div>

      <ProductDetailClient product={product} summary={summary} />
    </div>
  );
}
