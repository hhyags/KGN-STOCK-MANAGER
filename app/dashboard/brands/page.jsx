import BrandsClient from './BrandsClient';
import prisma from '../../../lib/prisma';

export default async function BrandsPage() {
  // Query all product brands
  const brands = await prisma.brand.findMany({
    where: { deletedAt: null },
    orderBy: { name: 'asc' },
  });

  return (
    <div className="kgn-brands-page-wrapper">
      <div className="kgn-page-header" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', letterSpacing: '-0.02em' }}>Brand Master Registry</h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginTop: '4px' }}>
          Manage manufacturer labels, filter inventory catalogs, track brand sales volume, and configure vendor sources.
        </p>
      </div>

      <BrandsClient initialBrands={brands} />
    </div>
  );
}
