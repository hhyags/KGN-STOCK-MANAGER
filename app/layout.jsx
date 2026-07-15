import './kgn.css';

export const metadata = {
  title: 'KGN Stock Manager',
  description: 'Stock, warehouse, product, supplier, and purchase management for KGN Suppliers.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
