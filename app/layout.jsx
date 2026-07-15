import './dashboard.css';

export const metadata = {
  title: 'KGN Stock Manager',
  description: 'Stock, warehouse, product, supplier, and purchase management for KGN Suppliers.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: `
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then(function (registrations) {
              registrations.forEach(function (registration) { registration.unregister(); });
            });
          }
          if ('caches' in window) {
            caches.keys().then(function (names) {
              names.forEach(function (name) { caches.delete(name); });
            });
          }
        ` }} />
      </body>
    </html>
  );
}
