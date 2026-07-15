import CategoriesClient from './CategoriesClient';
import prisma from '../../../lib/prisma';

export default async function CategoriesPage() {
  // Query all product categories
  const categories = await prisma.category.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="kgn-categories-page-wrapper">
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>Category Master Registry</h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          Define product classifications, group inventories, organize retail menus, and audit tax classifications.
        </p>
      </div>

      <CategoriesClient initialCategories={categories} />
    </div>
  );
}
