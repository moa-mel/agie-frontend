# Agie frontend (Next.js / TypeScript / Tailwind)

Routes: `/`, `/onboard`, `/dashboard`, `/receipt/[id]`, `/fiber`.

Run `npm install`, copy `.env.example` to `.env.local`, and use `npm run dev`. The `/fiber` page dynamically loads `FiberPayQuickCard` from `@fiber-pay/react`; it uses a browser Fiber node, not a Django-managed Fiber RPC URL.

**Limitations:** Checkout is an isolated testnet widget and not bound to merchant receipt IDs or backend settlement. Fiber receipts remain pending. Backend credit scoring only includes signed, CKB-anchored records. Do not use real funds.
