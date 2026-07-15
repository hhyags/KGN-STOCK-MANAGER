import PurchasesClient from './PurchasesClient';
import prisma from '../../../lib/prisma';

export default async function PurchasesPage() {
  // Query purchase orders with items and relations
  const purchases = await prisma.purchaseOrder.findMany({
    where: { deletedAt: null },
    include: {
      supplier: true,
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Query suppliers for PO creation form
  const suppliers = await prisma.supplier.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  // Query products for PO creation form
  const products = await prisma.product.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="kgn-purchases-page-wrapper">
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>Purchases & Goods Receipt Log</h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          Record incoming stock deliveries from suppliers, track outstanding payables, log purchase costs, and audit inventory acquisitions.
        </p>
      </div>

      <PurchasesClient
        initialPurchases={purchases}
        suppliers={suppliers}
        products={products}
      />
    </div>
  );
}
