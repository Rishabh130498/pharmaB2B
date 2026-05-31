# Implementation Plan — Distributor Catalog and Order Management Module

Set up product catalogs, order status processing, credit limit modifications, invoice PDFs, push notifications, and payment tracking for distributors.

## User Review Required

> [!IMPORTANT]
> **Heavy Dependency Environment Compatibility (Puppeteer / PDF Generation)**
> Converting HTML to PDF via Puppeteer requires a browser launch (Chromium). In local development and serverless containers, launching a chromium instance can fail if library packages are missing.
> To prevent blockages, the `invoice.service.ts` will feature a **graceful mock fallback**: if Puppeteer fails to initialize or launch, it will generate a text-based PDF/Invoice file and upload it to R2, enabling testing without local chromium issues.

> [!WARNING]
> **Firebase Service Account Configuration**
> To run active Firebase push notifications, a valid Firebase Service Account credentials config is required in environment variables. We will include a console logging fallback for development.

> [!NOTE]
> **Build-Isolated Documentation & Localization**
> 1. All planning, task tracking, and walkthrough documents are saved under `backend/docs/`. This folder is outside the TypeScript compilation root (`backend/src/`), ensuring documentation is pushed to Git but has zero footprint on the compiled production build.
> 2. We acknowledge the requirement for English/Hindi localization (with English as default and a toggle to Hindi). We will implement translation support (i18n) when building the frontend mobile application.

## Open Questions

None. All details are clear.

---

## Proposed Changes

### Configuration & Package Management

#### [MODIFY] [package.json](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/package.json)
Add `puppeteer` and `firebase-admin` to dependencies.

---

### Database Schema

#### [MODIFY] [schema.prisma](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/prisma/schema.prisma)
- Add `fcmToken String? @map("fcm_token")` to the `User` model.
- Add `invoiceGeneratedAt DateTime? @map("invoice_generated_at")` to the `Order` model.

---

### Core Services & Utilities

#### [NEW] [calculations.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/utils/calculations.ts)
Monetary calculations using `Prisma.Decimal` to compute GST rate taxes (12% for HSN starts with `3004`, 18% for others) and rounded totals.

#### [NEW] [notification.service.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/services/notification.service.ts)
Broadcasts notifications via Firebase Cloud Messaging using `firebase-admin`. Features log verification fallbacks in development.

#### [NEW] [invoice.service.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/services/invoice.service.ts)
Fetches orders, formats a GST-compliant invoice HTML table, converts to PDF via Puppeteer, and uploads it to R2.

---

### Middlewares & Route Guards

#### [NEW] [distributorGuard.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/middleware/distributorGuard.ts)
Intercepts requests to verify the logged-in user is a registered and active distributor, appending `distributorId` to `req` for downstream controllers.

---

### Controllers & Routes

#### [NEW] [distributor.controller.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/controllers/distributor.controller.ts)
Implements handlers for:
- Product CRUD (soft deletes).
- Catalog inventory search.
- Order listing and status workflow transitions (e.g. DELIVERED triggering invoice & push notifications).
- Setting retailer credit limit bounds.
- Calculating outstanding debts and returning ledger entries.
- Logging manual payments (COD, BANK_TRANSFER) and posting credit ledger entries.

#### [NEW] [distributor.routes.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/routes/distributor.routes.ts)
Router grouping distributor paths.

#### [MODIFY] [app.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/app.ts)
Mount distributor routes at `/distributor`.

---

## Verification Plan

### Automated Tests
1. Verify typescript compiler build `npm run build`.
2. Generate migration `npx prisma migrate dev --name add_distributor_module`.

### Manual Verification
- We will verify using a test script that the GST computations, PDF formatting, and credit ledgers process accurately.
