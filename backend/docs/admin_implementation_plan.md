# Implementation Plan — Admin Dashboard & Order Placement Module

Implement order checkouts, credit checks, Razorpay online payments, webhook verifications, and admin dashboards for KYC reviews and KPIs.

## User Review Required

> [!IMPORTANT]
> **Razorpay API Keys Configuration**
> To run payments and capture webhooks, active Razorpay API Keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`) must be provided. In local environments, if credentials are set to default values, the services will **log mock transactions and signatures**, keeping the order checkout path functional.

> [!NOTE]
> **Document Storage & Isolated Builds**
> As with the previous modules, all planning, task lists, and walkthroughs will be stored under the build-isolated `backend/docs/` folder to prevent any compile-time footprint.

## Open Questions

None. The specifications are fully detailed.

---

## Proposed Changes

### Dependencies Configuration

#### [MODIFY] [package.json](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/package.json)
Add `razorpay` to dependencies.

---

### Core Services & Utilities

#### [NEW] [date.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/utils/date.ts)
Date auditing utility containing functions:
- `isOverdue`: checks if an order's age exceeds the retailer's payment term days limit.
- `formatDate`: outputs `DD-MM-YYYY` string format.

#### [NEW] [credit.service.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/services/credit.service.ts)
Core transactional helper managing retailer credit accounts:
- `getOutstandingAmount`: calculates exact current outstanding debt using decimal arithmetic.
- `checkCreditLimit`: verifies credit limits and block status before checkout.
- `createDebitEntry` / `createCreditEntry`: locks running balances and posts ledger updates (supporting transaction database clients).

#### [NEW] [razorpay.service.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/services/razorpay.service.ts)
Coordinates payments with the Razorpay API SDK. Generates orders and verifies signature payloads.

---

### Controllers & Middlewares

#### [NEW] [admin.controller.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/controllers/admin.controller.ts)
Admin control center endpoints:
- `GET /admin/retailers`: Lists retailers with dynamic outstanding calculations.
- `GET /admin/retailer/:id`: Detailed retailer dossier containing credit limits, history, and last 10 orders.
- `POST /admin/retailer/:id/verify`: Approves retailer credentials, configures default limit `30,000`, and fires FCM notifications.
- `POST /admin/retailer/:id/reject`: Rejects KYC, stores reasons, and fires notifications.
- `GET /admin/orders`: Filterable orders archive.
- `GET /admin/order/:id`: Order item audit, payments, and ledger logs.
- `GET /admin/dashboard`: Dashboard KPIs (revenue, pending verify counts, overdue debts).
- `GET /admin/distributor`: Distributor summaries.
- `PUT /admin/distributor`: Modifies distributor profiles.
- `PUT /admin/retailer/:id/credit-override`: Updates limits, overrides distributor settings, and logs actions.

#### [NEW] [order.controller.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/controllers/order.controller.ts)
Coordinates retail checkouts:
- `POST /retailer/order`: Runs inventory check, validates default distributor ownership, evaluates credit restrictions, records ledger debits, establishes Razorpay orders, and dispatches FCM alerts.
- `GET /retailer/orders`: Lists user order histories.
- `GET /retailer/order/:id`: Retrieves specific order invoice URLs and status logs.

#### [NEW] [webhook.controller.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/controllers/webhook.controller.ts)
Public endpoint capturing Razorpay webhooks:
- `payment.captured`: Marks order as `PAID`, posts credit ledger inputs, and notifies the retailer.
- `payment.failed`: Records logs and updates status to PENDING.

---

### Routing Configuration

#### [NEW] [admin.routes.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/routes/admin.routes.ts)
Admin paths under strict `auth` and `ADMIN` role guarding.

#### [NEW] [order.routes.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/routes/order.routes.ts)
Checkout routes under auth and status guards.

#### [NEW] [webhook.routes.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/routes/webhook.routes.ts)
Public webhook routes.

#### [MODIFY] [app.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/app.ts)
Mount routes at `/admin`, `/retailer` (orders), and `/webhooks`.

---

## Verification Plan

### Automated Tests
1. Verify typescript compiler build `npm run build`.
2. Apply migrations `npx prisma migrate dev --name add_admin_order_module`.

### Manual Verification
- We will verify order placement, credit limit validation blockages, and simulated payment captures via webhooks.
