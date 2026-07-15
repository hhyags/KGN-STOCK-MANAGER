import SuppliersClient from './SuppliersClient';
import prisma from '../../../lib/prisma';

export default async function SuppliersPage() {
  // Query all supplier profiles
  const suppliers = await prisma.supplier.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="kgn-suppliers-page-wrapper">
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>Supplier CRM & Accounts Payable</h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          Manage your supply chain partners, track outstanding payables, register vendor profiles, and monitor fulfillment ratings.
        </p>
      </div>

      <SuppliersClient initialSuppliers={suppliers} />
    </div>
  );
}
