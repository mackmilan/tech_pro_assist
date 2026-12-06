# Tech Assist Pro - ERP Module

This project is a complete modernization of an ERP module, originally built with Laravel 12 and Keycloak, into a decoupled, high-performance architecture:

- **Backend**: [NestJS](https://nestjs.com/) (TypeScript) + [TypeORM](https://typeorm.io/) + [SQLite3](https://www.sqlite.org/)
- **Frontend**: [Vue 3](https://vuejs.org/) (Composition API, `<script setup>`, TypeScript) + [Vite](https://vitejs.dev/) + [Tailwind CSS v4](https://tailwindcss.com/) + [Pinia](https://pinia.vuejs.org/) + [Vue Router](https://router.vuejs.org/)
- **Authentication**: Local JWT authentication with bcrypt-hashed passwords stored in SQLite. Keycloak is not required.

---

## Architecture and Structure

```
tech_pro_assist/
├── backend/                  # NestJS API + TypeORM + SQLite
│   ├── data/                 # SQLite database (database.sqlite)
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/         # Local JWT authentication (login, current user, guards)
│   │   │   ├── users/        # SQLite user management
│   │   │   ├── branches/     # Multi-branch management
│   │   │   ├── erp/
│   │   │   │   ├── categories/          # Hierarchical categories
│   │   │   │   ├── brands/              # Brands
│   │   │   │   ├── suppliers/           # Suppliers
│   │   │   │   ├── product-conditions/  # Product conditions (new, pre-owned, etc.)
│   │   │   │   ├── product-attributes/  # Custom product attributes
│   │   │   │   ├── products/            # Products and tax attributes (NCM, CEST, etc.)
│   │   │   │   ├── stock/               # Inventory, locations, movements, and IMEIs
│   │   │   │   ├── purchase-orders/     # Purchase orders and goods receiving
│   │   │   │   └── stock-transfers/     # Transfers between branches and locations
│   │   │   └── seed/         # Automatic initial data setup
│   │   └── main.ts
│   └── test-e2e.js           # End-to-end test suite
│
├── frontend/                 # Vue 3 SPA + Tailwind CSS v4
│   ├── src/
│   │   ├── api/              # Axios client with JWT interceptor
│   │   ├── stores/           # Pinia stores (authentication, active branch)
│   │   ├── components/       # Reusable components (data grid, combobox, quick modals)
│   │   ├── layouts/          # Main layout (sidebar, header, branch selector)
│   │   ├── pages/            # ERP screens
│   │   └── router/           # Routes and navigation guards
│   └── vite.config.ts
│
└── package.json              # Root orchestration scripts
```

---

## ERP Features

1. **Product Catalog**
   - Detailed product records with SKU, EAN barcode, cost and sale prices, profit margin, and minimum stock control.
   - Supports standard and serialized products, including device tracking by IMEI or serial number.
   - Quick barcode lookup (`/api/v1/erp/products/by-barcode/:code`).
   - Bulk product import from CSV or JSON.
   - Hierarchical categories, brands, suppliers, and product conditions.
   - Custom and tax attributes per product (NCM, CEST, origin, CFOP, CSOSN).

2. **Inventory and Locations**
   - Multi-branch inventory with multiple stock locations per branch (for example, central warehouse, store showcase, and repair bench).
   - Stock movements for receipts, issues, transfers, and adjustments.
   - Serialized unit tracking (IMEI 1, IMEI 2, and availability status).
   - Consolidated real-time balance lookup by product and location.

3. **Purchasing and Receiving**
   - Purchase order workflow: draft → approved → received or cancelled.
   - Sequential purchase order numbers (`PO-YYYYMMDD-XXXX`).
   - Goods receipt screen that adds quantities to the destination location and records received item IMEIs.

4. **Stock Transfers**
   - Transfers between branches and/or locations with pending, in-transit, completed, and cancelled statuses.
   - Atomic inventory deductions and credits with movement tracking.

5. **Inventory Audit**
   - Physical stock counts and manual adjustments with a reason.

6. **Users and Branches**
   - Local user and branch management in SQLite.
   - Active branch selector in the application header.

---

## Demo Account

On first startup, the backend initializes the SQLite database with starter data. The included user is fictional:

- **Name:** `Alex Morgan` (fictional demo user)
- **Email:** `alex.morgan@techassistpro.com`
- **Password:** `Demo123!`
- **Default branch:** Head Office
- **Default locations:** Central Warehouse, Store Showcase
- **Sample products:** iPhone 15 Pro 128GB and a USB-C to Lightning cable.

The existing local user records have been cleared. The seed creates this account only when the users table is empty; users added later are preserved on subsequent startups.

---

## Running the Project

### 1. Prerequisites

- Node.js 18+ (Node 20+ recommended)
- npm or pnpm

### 2. Install Dependencies

From the project root:

```bash
npm run install:all
```

### 3. Start in Development Mode

Start the backend and frontend in separate terminals, or run them in parallel:

**Backend (NestJS):**

```bash
npm run dev:backend
# Starts at http://localhost:3000
```

**Frontend (Vue 3 + Vite):**

```bash
npm run dev:frontend
# Starts at http://localhost:5173
```

The frontend uses the Vite development proxy to forward `/api` requests to the backend on port 3000.

---

## End-to-End Tests

The existing end-to-end suite covers:

- Authentication and local JWT issuance
- User and branch creation and listing
- Product and attribute creation
- Stock movements and IMEI persistence
- Purchase order lifecycle (creation, approval, and goods receipt)
- Stock transfers between branches and locations

Run the tests with:

```bash
npm run test:e2e
```

---

## Production Build

To check TypeScript types and generate the distribution builds (`dist/`):

```bash
npm run build
```

Or build each application separately:

- `npm run build:backend`
- `npm run build:frontend`
