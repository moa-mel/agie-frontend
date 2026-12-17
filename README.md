<div align="center">

# Agie Frontend

### Every sale becomes credit.

![Next.js](https://img.shields.io/badge/Next.js-15-111827)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4)
![Network](https://img.shields.io/badge/Fiber-CKB_Testnet-166534)

The web interface for Agie, a merchant working-capital platform powered by real Fiber Network testnet payments and CKB-anchored receipt commitments.

**[Main project](https://github.com/moa-mel/agie)** · **[Backend API](https://github.com/moa-mel/agie-backend)** · **[Run locally](#getting-started)**

</div>

---

## Overview

Agie helps small merchants create customer-confirmed sales records, build a verifiable transaction history and request inventory financing based on settled Fiber payments.

This repository contains the role-specific Next.js interface for merchants, customers and lenders. Users can register a workspace, receive recovery credentials, record and confirm receipts, request or fund testnet loans, and view payments and repayments. The frontend delegates financial decisions and network settlement verification to the Django backend.

> **Status:** Testnet MVP. The core payment and lending lifecycle has been exercised locally using real Fiber testnet channels and CKB testnet receipt anchoring. This is not an audited financial service. The hosted demo URL is not yet verified.

For the complete product summary, market research, team, architecture and roadmap, see the [main Agie repository](https://github.com/moa-mel/agie).

## Features

| User | Capabilities |
|---|---|
| Merchant | Register a business workspace, record cash/Fiber sales, generate invoices and QR/shareable receipts, view borrowing eligibility, request working capital, authorize repayments, review statements and request withdrawals. |
| Customer | Create or recover a workspace, add merchant receipts, pay using a backed managed testnet allotment or appropriate external payment option, confirm receipts and track payment/anchor state. |
| Lender | Review merchant activity, approve eligible loan requests, fund approved deposits, inspect outstanding principal and retained repayments, and request withdrawals. |

### Walletless-first experience

The main managed-payment workflow does not require users to connect a KeyWay wallet, authenticate through FiberPay, or run their own Fiber node. Workspace access uses an application-issued bearer token and recovery code. The operator provisions testnet spending allotments and operates the funded payer node.

The legacy/optional `/fiber` interface and FiberPay-related dependencies are still present in the source; they are not required for the managed customer and lender workflow. Walletless refers to the user interface, not independent custody.

## User flow

```mermaid
flowchart TD
    S(["START: Open Agie"]) --> O["Register or recover workspace"]
    O --> R{"Select role"}
    R -->|Merchant| M["Record sale and generate receipt"]
    R -->|Customer| C["Add merchant receipt"]
    R -->|Lender| L["Review merchants and loan requests"]
    M --> C
    C --> T{"Payment method?"}
    T -->|Cash| U["Confirm cash receipt"]
    T -->|Fiber| P["Authorize managed payment or use external wallet"]
    P --> V{"Backend confirms settlement?"}
    V -->|No| W["Display pending status"]
    W -.->|Poll| V
    V -->|Yes| U
    U --> A["Display receipt signature and CKB anchor status"]
    M --> B["Review borrowing eligibility and request financing"]
    B --> L
    L --> F["Approve and fund eligible loan"]
    F --> K["View verified funding and repayment progress"]
    K --> Z(["END: View workspace history"])

    classDef terminal fill:#1E6248,stroke:#164C37,color:#FFFFFF
    classDef decision fill:#FFF4DA,stroke:#926017,color:#18362E
    classDef process fill:#E6F4ED,stroke:#1E6248,color:#18362E
    class S,Z terminal
    class R,T,V decision
    class O,M,C,L,U,P,W,A,B,F,K process
```

## Frontend architecture

```mermaid
flowchart LR
    U["Merchant / customer / lender"] --> N["Next.js App Router"]
    N --> C["React dashboard components"]
    C --> API["Typed API client: lib/api.ts"]
    API -->|HTTPS and bearer token| DJ["Django REST API"]
    C --> K["Browser Web Crypto: P-256"]
    K --> IDB[("IndexedDB signing identity")]
    C --> LS[("Local workspace token")]
    DJ --> F["Private Fiber nodes"]
    DJ --> R["Private CCC relayer"]
    R --> BK["CKB testnet"]
```

- Next.js App Router provides pages and role-specific dashboards.
- TypeScript models describe API responses, managed balances, transfers and receipt status.
- The API client sends JSON POST requests to the configured Django API.
- Customer receipt confirmation uses a persistent browser P-256 signing key. The private key is non-exportable and stored in IndexedDB; only the public key and signature are submitted.
- Payment settlement and CKB anchoring are verified by the backend, not by UI assertions.
- Managed purchase and withdrawal screens poll for updated backend status.

## Technology stack

| Technology | Purpose |
|---|---|
| Next.js 15 / React 19 | App Router pages and interactive dashboards |
| TypeScript | API types, UI logic and payment state handling |
| Tailwind CSS | Responsive styling |
| Lucide React | Icons |
| qrcode.react | QR codes for invoices and receipt sharing |
| Web Crypto API / IndexedDB | Customer receipt signing identity |
| FiberPay SDK | Optional/legacy browser wallet components |

## Project structure

```text
agie-frontend/
├── app/
│   ├── page.tsx
│   ├── layout.tsx
│   ├── globals.css
│   ├── onboard/
│   ├── recovery/
│   ├── customer/
│   ├── dashboard/
│   │   ├── account/
│   │   ├── capital/
│   │   ├── funds/
│   │   ├── pool/
│   │   ├── poster/
│   │   ├── sell/
│   │   └── statements/
│   ├── receipt/
│   ├── m/
│   ├── merchants/
│   ├── lenders/
│   └── fiber/
├── components/
│   ├── OperatorCheckout.tsx
│   ├── FinanceWorkspace.tsx
│   ├── ManagedLoanFunding.tsx
│   ├── ReceiptAnchorStatus.tsx
│   ├── RecoveryDetails.tsx
│   └── ...
├── lib/
│   ├── api.ts
│   └── customer-key.ts
├── package.json
└── README.md
```

### Main routes

| Route | Purpose |
|---|---|
| `/` | Landing page |
| `/how-it-works` | Product explanation |
| `/try` | Product exploration |
| `/onboard` | Register merchant, customer or lender |
| `/recovery` | Recover workspace using ID and recovery code |
| `/dashboard` | Merchant/lender dashboard |
| `/dashboard/sell` | Record sales |
| `/dashboard/capital` | Financing and lending workspace |
| `/dashboard/funds` | Available funds, retained repayments and outgoing transfers |
| `/dashboard/statements` | Statements |
| `/dashboard/poster` | Printable merchant QR poster |
| `/dashboard/account` | Workspace recovery settings |
| `/dashboard/pool` | Pool view |
| `/customer` | Managed purchases and receipt confirmation |
| `/receipt/[id]` | Shareable receipt and external payment option |
| `/m/[id]` | Public merchant activity profile |
| `/merchants`, `/lenders` | Discovery pages |
| `/fiber` | Optional browser Fiber interface |

## Getting started

### Prerequisites

- Node.js (Node 24 recommended to match the separate relayer runtime) and npm.
- Running [Agie backend](https://github.com/moa-mel/agie-backend) for functional API requests.
- For complete testnet payment flows: configured backend, funded Fiber nodes, CKB relayer and background worker.
- A modern browser with Web Crypto and IndexedDB. Use localhost for development and HTTPS in hosting.

### Installation

```bash
git clone https://github.com/moa-mel/agie-frontend.git
cd agie-frontend
npm ci
```

Create `.env.local` in the repository root:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

This is the public API base URL read by `lib/api.ts`. Include the `/api` prefix and omit the trailing slash. The frontend does not need Fiber RPC credentials, a database connection, a CKB private key or the relayer token.

### Start the interface

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Run the backend separately on port 8000. Use separate browser profiles for the merchant, customer and lender since the current workspace token is stored in localStorage.

## Development commands

```bash
npm run dev         # Start the development server
npm run typecheck   # TypeScript check
npm run build      # Create production build
npm run start      # Serve built application
```

## Testnet demonstration

1. Register a merchant, customer and lender in separate profiles. Save the recovery credentials privately.
2. As merchant, record a Fiber sale and generate the secure invoice.
3. Share the receipt link with the customer. Ask the operator to provision a backed testnet spending allotment if required.
4. As customer, add the receipt, authorize payment, wait for independent verification and confirm the receipt.
5. Observe the CKB anchor status progress from queued/pending to committed after backend verification.
6. As merchant, request financing within the borrowing limit. As lender, approve and fund the deposit after the borrower authorizes the mandate.
7. Activate the loan using internal merchant credit or the supported external disbursement flow.
8. Pay additional Fiber sales; verify that the repayment allocations reduce the principal.
9. Request merchant/lender withdrawals using fresh exact-amount receiving invoices and wait for verified paid status.

A cash receipt may be confirmed and anchored without a Fiber payment, but it does not increase the borrowing limit.

## Deployment

The frontend can be built independently, but functional checkout, lending and receipt anchoring require the other backend services to remain online.

For a separately hosted frontend, set `NEXT_PUBLIC_API_URL` to the public HTTPS backend URL ending in `/api`, and configure the backend's allowed hosts and CORS origins. For the proposed single-domain VPS deployment (reverse proxy routes `/api/*` to Django), build with:

```bash
NEXT_PUBLIC_API_URL=/api npm run build
npm run start
```

The public Next.js variable is embedded at build time; rebuild after changing it. Use HTTPS, do not expose private RPC ports, and do not place server secrets in any `NEXT_PUBLIC_` variable.

## Security and limitations

- The UI shows testnet balances that are backed by operator-managed infrastructure; they are not personal wallets.
- Recovery codes and bearer tokens are private credentials. Workspace recovery rotates the old token and code.
- A browser signature attests receipt confirmation; it does not identify a real-world customer.
- Submitted/pending transfers are not completed payments. Never retry an ambiguous request merely because it timed out.
- This frontend has no mainnet production readiness claim. Public access must be controlled until abuse prevention and financial security are reviewed.

## Related repositories

- [Agie — project overview and hackathon submission](https://github.com/moa-mel/agie)
- [Agie Backend — Django API, ledgers, Fiber and receipt worker](https://github.com/moa-mel/agie-backend)
- [Fiber Network](https://github.com/nervosnetwork/fiber)

Built by [Olaitan Akano](https://github.com/moa-mel).
