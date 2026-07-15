# KGN Stock Manager

A focused stock management application for KGN Suppliers.

## Included modules

- Product, category, and brand management
- Multi-warehouse inventory
- Stock adjustments and transfers
- Batch, expiry, minimum-stock, and reorder tracking
- Supplier management
- Purchase intake with automatic stock updates
- Stock transaction and audit history
- Secure authentication and role-based access

## Local setup

1. Copy `.env.example` to `.env` and `.env.local`.
2. Set `DATABASE_URL="file:./dev.db"`.
3. Run `npm ci`.
4. Run `npx prisma generate`.
5. Run `npx prisma db push`.
6. Set a strong `SEED_ADMIN_PASSWORD`, then run `node prisma/seed.js` if sample data is needed.
7. Run `npm run dev`.

Open `http://localhost:3000`. The root route opens the inventory screen.

The seeded Owner account uses `kgnwatersuppliers786@gmail.com`. Its password is read from the `SEED_ADMIN_PASSWORD` environment variable and is never stored in this repository.
