import InventoryClient from './InventoryClient';
import prisma from '../../../lib/prisma';

export default async function InventoryPage() {
  // 1. Fetch inventories with relations
  const inventory = await prisma.inventory.findMany({
    where: { deletedAt: null },
    include: {
      product: true,
      warehouse: true,
    },
    orderBy: { quantity: 'asc' }, // show lowest stocks first
  });

  // 2. Fetch products for forms
  const products = await prisma.product.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  // 3. Fetch warehouses for forms
  const warehouses = await prisma.warehouse.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="kgn-inventory-page-wrapper">
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>Multi-Warehouse Inventory Ledger</h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          Monitor stock volumes across your warehouses, execute internal stock transfers, adjust batches, and track cycle counts.
        </p>
      </div>

      <InventoryClient
        initialInventory={inventory}
        products={products}
        warehouses={warehouses}
      />
    </div>
  );
}
