---
name: code-context-guide
description: Always read and prioritize the active development guardrails located in the root AGENTS.md and .skills/project-context/skill.md files before running any code or terminal commands
---

# PHARMA B2B PLATFORM — COMPREHENSIVE PROJECT CONTEXT

## 1. PROJECT IDENTITY

- **App Name:** [To be decided by developer]
- **Type:** Mobile Application (Android + iOS)
- **Framework:** React Native (bare workflow, not Expo)
- **Location:** Udaipur, Rajasthan, India
- **Launch Scope:** Single distributor, single city (Udaipur pincodes: 313001, 313002, 313003, 313004, 313011, and all 31xxxx series)
- **Default Language:** Hindi (with English toggle)
- **Users:** 
  - Medical store retailers (chemists/pharmacies)
  - One wholesaler/distributor
  - Admin (developer/owner)
- **App Distribution:** Single React Native app with role-based routing. Three dashboards in one codebase.
- **Business Model:** B2B medicine ordering platform. Distributor lists products, retailers order, platform tracks credit/udhaar.

---

## 2. ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────────────┐
│                     REACT NATIVE APP                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐   │
│  │  Retailer   │  │ Distributor │  │        Admin         │   │
│  │  Dashboard  │  │  Dashboard  │  │      Dashboard       │   │
│  └─────────────┘  └─────────────┘  └─────────────────────┘   │
└──────────────────────────┬────────────────────────────────────┘
                           │ HTTPS / JSON
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                  EXPRESS.JS API (Node.js + TypeScript)           │
│  • Prisma ORM for database queries                               │
│  • Zod for input validation on every endpoint                   │
│  • JWT middleware with role-based access control                │
│  • Rate limiting via Upstash Redis                              │
│  • BullMQ for background jobs (invoice generation, emails)       │
└──────────────────────────┬────────────────────────────────────┘
                           │
           ┌───────────────┼───────────────┐
           ▼               ▼               ▼
    ┌────────────┐  ┌────────────┐  ┌──────────────┐
    │  SUPABASE  │  │  UPSTASH   │  │ CLOUDFLARE   │
    │ PostgreSQL │  │   Redis    │  │     R2       │
    │   + Auth   │  │ (Cache/Queue)│  │ (File Storage)│
    └────────────┘  └────────────┘  └──────────────┘
           │
           ▼
    ┌─────────────────────────────────────────────────────┐
    │              EXTERNAL API SERVICES                   │
    │  MSG91 (SMS/OTP)  |  MasterGST (GST Verify)        │
    │  Razorpay (Payments)|  Resend (Email)                │
    │  Firebase FCM (Push) |  Puppeteer (PDF Invoices)      │
    └─────────────────────────────────────────────────────┘
```

---

## 3. COMPLETE TECH STACK WITH VERSIONS

| Layer | Technology | Version | Purpose | Cost (Now) | Cost (Scale) |
|-------|-----------|---------|---------|------------|--------------|
| Mobile Framework | React Native | 0.73+ | Cross-platform Android/iOS | ₹0 | ₹0 |
| Mobile Language | TypeScript | 5.3+ | Type-safe mobile code | ₹0 | ₹0 |
| Navigation | React Navigation | v6 | Screen routing, bottom tabs | ₹0 | ₹0 |
| Mobile State | Zustand | 4.5+ | UI state management | ₹0 | ₹0 |
| Server Cache | TanStack Query | v5 | Server state, caching | ₹0 | ₹0 |
| Forms | React Hook Form | v7 | Form handling | ₹0 | ₹0 |
| Validation | Zod | 3.22+ | Schema validation (shared mobile + backend) | ₹0 | ₹0 |
| Local Storage | MMKV | 2.11+ | Encrypted key-value storage for JWT | ₹0 | ₹0 |
| Images | react-native-fast-image | 8.6+ | Optimized image loading | ₹0 | ₹0 |
| Camera | react-native-image-picker | 7.0+ | Drug license photo capture | ₹0 | ₹0 |
| PDF Viewer | react-native-pdf | 6.7+ | View generated invoices | ₹0 | ₹0 |
| Push Notifications | @react-native-firebase/messaging | 18.7+ | FCM push notifications | ₹0 | ₹0 |
| Network | Axios | 1.6+ | API calls with interceptors | ₹0 | ₹0 |
| Backend Runtime | Node.js | 20 LTS | Server runtime | ₹0 | ₹0 |
| Backend Language | TypeScript | 5.3+ | Type-safe backend | ₹0 | ₹0 |
| Backend Framework | Express.js | 4.18+ | HTTP server, routing, middleware | ₹0 | ₹0 |
| ORM | Prisma | 5.7+ | Type-safe database queries, migrations | ₹0 | ₹0 |
| Database | Supabase PostgreSQL | 15+ | Primary database + Auth | ₹0 | $25/mo (~₹2,000) |
| Auth Service | Supabase Auth | - | OTP, JWT, session management | ₹0 | Included |
| Cache & Queue | Upstash Redis | 7.2+ | OTP rate limiting, BullMQ, sessions | ₹0 | ~$10/mo |
| Job Queue | BullMQ | 4.15+ | Background job processing | ₹0 | ₹0 |
| File Storage | Cloudflare R2 | - | Drug license images, product photos, invoices | ₹0 | ~$0.015/GB |
| SMS/OTP | MSG91 | - | OTP delivery, DLT compliant | ₹0 (test) | ~₹0.20/SMS |
| GST Verification | MasterGST | - | GSTIN validation API | ₹0-1,000 | ~₹500-2,000/mo |
| Payment Gateway | Razorpay | v2 | UPI, Cards, Netbanking, webhooks | ₹0 fixed | 2% + GST/txn |
| Email Service | Resend | - | Transactional emails, invoice PDFs | ₹0 (3K/mo) | ~₹100-500/mo |
| Push Service | Firebase Cloud Messaging | - | Order status notifications | ₹0 | ₹0 |
| PDF Generation | Puppeteer | 21+ | GST invoice PDF generation | ₹0 | ₹0 |
| Hosting | Railway / Render / Fly.io | - | Docker container deployment | ₹0 | ₹3,500-5,000/mo |
| Monitoring | Sentry | - | Error tracking and performance | ₹0 (5K errors) | ₹1,500/mo |
| Domain | None initially | - | Use platform URL (Railway/Render) | ₹0 | ₹800-1,200/year |
| Version Control | GitHub | - | Every feature commit + push for tracking | ₹0 | ₹0 |
| **TOTAL FIXED** | | | | **₹0 - 1,000/mo** | **₹11,000 - 19,000/mo** |

---

## 4. DATABASE SCHEMA (PRISMA)

```prisma
// schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  ADMIN
  DISTRIBUTOR
  RETAILER
}

enum AccountStatus {
  PENDING
  VERIFIED
  REJECTED
}

enum OrderStatus {
  PLACED
  ACCEPTED
  PACKED
  OUT_FOR_DELIVERY
  DELIVERED
  CANCELLED
}

enum PaymentMethod {
  CREDIT
  COD
  UPI
  CARD
  NETBANKING
  BANK_TRANSFER
}

enum PaymentStatus {
  PENDING
  PAID
  OVERDUE
  PARTIAL
}

enum TransactionType {
  DEBIT    // Order placed - increases outstanding
  CREDIT   // Payment received - decreases outstanding
}

model User {
  id        String   @id @default(uuid())
  mobile    String   @unique
  role      UserRole
  name      String?
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  // Relations
  retailer    Retailer?
  distributor Distributor?

  @@map("users")
}

model Retailer {
  id                   String        @id @default(uuid())
  userId               String        @unique @map("user_id")
  storeName            String        @map("store_name")
  proprietorName       String        @map("proprietor_name")
  address              String
  pincode              String        // Udaipur: 31xxxx
  gstin                String        // 15-digit GSTIN
  drugLicenseUrl       String?       @map("drug_license_url")
  drugLicenseStatus    AccountStatus @default(PENDING) @map("drug_license_status")
  drugLicenseRejectReason String?    @map("drug_license_reject_reason")
  bankAccount          String?       @map("bank_account")
  upiId                String?       @map("upi_id")
  accountStatus        AccountStatus @default(PENDING) @map("account_status")
  verifiedBy           String?       @map("verified_by")
  verifiedAt           DateTime?     @map("verified_at")
  createdAt            DateTime      @default(now()) @map("created_at")
  updatedAt            DateTime      @updatedAt @map("updated_at")

  // Relations
  user        User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  distributorMappings RetailerDistributorMapping[]
  creditLimit RetailerCreditLimit?
  orders      Order[]
  creditLedgers CreditLedger[]
  payments    Payment[]

  @@map("retailers")
}

model Distributor {
  id                String   @id @default(uuid())
  userId            String   @unique @map("user_id")
  businessName      String   @map("business_name")
  gstin             String
  drugLicenseNo     String   @map("drug_license_no")
  address           String
  pincodeCoverage   String[] @map("pincode_coverage") // Array of pincodes
  bankAccount       String?  @map("bank_account")
  upiId             String?  @map("upi_id")
  isActive          Boolean  @default(true)
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  // Relations
  user     User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  products Product[]
  orders   Order[]

  @@map("distributors")
}

model RetailerDistributorMapping {
  id            String  @id @default(uuid())
  retailerId    String  @map("retailer_id")
  distributorId String  @map("distributor_id")
  isDefault     Boolean @default(true) @map("is_default")
  isActive      Boolean @default(true) @map("is_active")
  createdAt     DateTime @default(now()) @map("created_at")

  // Relations
  retailer    Retailer    @relation(fields: [retailerId], references: [id], onDelete: Cascade)
  distributor Distributor @relation(fields: [distributorId], references: [id], onDelete: Cascade)

  @@unique([retailerId, distributorId])
  @@map("retailer_distributor_mappings")
}

model RetailerCreditLimit {
  id              String    @id @default(uuid())
  retailerId      String    @unique @map("retailer_id")
  creditLimit     Decimal   @map("credit_limit") @db.Decimal(10, 2)
  paymentTermDays Int       @default(15) @map("payment_term_days")
  isBlocked       Boolean   @default(false) @map("is_blocked")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  // Relations
  retailer Retailer @relation(fields: [retailerId], references: [id], onDelete: Cascade)

  @@map("retailer_credit_limits")
}

model Product {
  id               String  @id @default(uuid())
  distributorId    String  @map("distributor_id")
  name             String
  salt             String? // Composition
  company          String? // Manufacturer
  packSize         String  @map("pack_size")
  mrp              Decimal @db.Decimal(10, 2)
  distributorPrice Decimal @map("distributor_price") @db.Decimal(10, 2)
  hsnCode          String? @map("hsn_code")
  schedule         String? // H, H1, OTC, etc.
  stockStatus      Boolean @default(true) @map("stock_status")
  imageUrl         String? @map("image_url")
  isActive         Boolean @default(true)
  createdAt        DateTime @default(now()) @map("created_at")
  updatedAt        DateTime @updatedAt @map("updated_at")

  // Relations
  distributor Distributor @relation(fields: [distributorId], references: [id], onDelete: Cascade)
  orderItems  OrderItem[]

  @@map("products")
}

model Order {
  id            String        @id @default(uuid())
  retailerId    String        @map("retailer_id")
  distributorId String        @map("distributor_id")
  totalAmount   Decimal       @map("total_amount") @db.Decimal(10, 2)
  status        OrderStatus   @default(PLACED)
  paymentMethod PaymentMethod @map("payment_method")
  paymentStatus PaymentStatus @default(PENDING) @map("payment_status")
  invoiceUrl    String?       @map("invoice_url")
  razorpayOrderId String?     @map("razorpay_order_id")
  razorpayPaymentId String?   @map("razorpay_payment_id")
  createdAt     DateTime      @default(now()) @map("created_at")
  updatedAt     DateTime      @updatedAt @map("updated_at")

  // Relations
  retailer    Retailer    @relation(fields: [retailerId], references: [id], onDelete: Cascade)
  distributor Distributor @relation(fields: [distributorId], references: [id], onDelete: Cascade)
  items       OrderItem[]
  creditLedgers CreditLedger[]
  payments    Payment[]

  @@map("orders")
}

model OrderItem {
  id          String  @id @default(uuid())
  orderId     String  @map("order_id")
  productId   String  @map("product_id")
  quantity    Int
  mrp         Decimal @db.Decimal(10, 2)
  unitPrice   Decimal @map("unit_price") @db.Decimal(10, 2) // Distributor price at time of order
  total       Decimal @db.Decimal(10, 2)
  createdAt   DateTime @default(now()) @map("created_at")

  // Relations
  order   Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@map("order_items")
}

model CreditLedger {
  id              String          @id @default(uuid())
  retailerId      String          @map("retailer_id")
  orderId         String?         @map("order_id")
  orderAmount     Decimal         @map("order_amount") @db.Decimal(10, 2)
  transactionType TransactionType @map("transaction_type")
  runningBalance  Decimal         @map("running_balance") @db.Decimal(10, 2)
  description     String
  createdAt       DateTime        @default(now()) @map("created_at")

  // Relations
  retailer Retailer @relation(fields: [retailerId], references: [id], onDelete: Cascade)
  order    Order?    @relation(fields: [orderId], references: [id], onDelete: SetNull)

  @@map("credit_ledger")
}

model Payment {
  id          String        @id @default(uuid())
  retailerId  String        @map("retailer_id")
  orderId     String?       @map("order_id")
  amount      Decimal       @db.Decimal(10, 2)
  method      PaymentMethod
  receivedBy  String?       @map("received_by") // Admin/Distributor who confirmed
  receivedAt  DateTime?     @map("received_at")
  razorpayPaymentId String? @map("razorpay_payment_id")
  createdAt   DateTime      @default(now()) @map("created_at")

  // Relations
  retailer Retailer @relation(fields: [retailerId], references: [id], onDelete: Cascade)
  order    Order?    @relation(fields: [orderId], references: [id], onDelete: SetNull)

  @@map("payments")
}
```

---

## 5. COMPLETE API SPECIFICATION

### 5.1 Authentication (Public)

| Endpoint | Method | Auth | Request | Response | Description |
|----------|--------|------|---------|----------|-------------|
| `/auth/otp/send` | POST | None | `{ "mobile": "9876543210" }` | `{ "success": true, "messageId": "msg_123" }` | Send OTP via MSG91. Rate limited: 3 per 10 min per mobile. |
| `/auth/otp/verify` | POST | None | `{ "mobile": "9876543210", "otp": "123456" }` | `{ "token": "jwt", "role": "retailer", "status": "pending" }` | Verify OTP. Returns JWT + role + account status. |
| `/auth/refresh` | POST | Refresh Token | `{ "refreshToken": "..." }` | `{ "token": "new_jwt", "refreshToken": "new_refresh" }` | Refresh access token. |

### 5.2 Retailer (Requires `role: RETAILER` + Verified Account)

| Endpoint | Method | Request | Response | Description |
|----------|--------|---------|----------|-------------|
| `/retailer/signup` | POST | `{ storeName, proprietorName, address, pincode, gstin, drugLicenseUrl, bankAccount?, upiId? }` | `{ success: true, status: "pending" }` | Complete profile after OTP. Triggers manual admin review. |
| `/retailer/profile` | GET | - | Retailer object | Get own profile. |
| `/retailer/catalog` | GET | Query: `?distributorId=1` (auto-set to default) | Product[] | Browse distributor catalog. |
| `/retailer/order` | POST | `{ items: [{ productId, quantity }], paymentMethod }` | `{ orderId, status, totalAmount }` | Place order. Credit check runs: `outstanding + total <= limit`. |
| `/retailer/orders` | GET | Query: `?status=&page=&limit=` | Order[] with items | View order history. |
| `/retailer/order/:id` | GET | - | Order with items | View single order details. |
| `/retailer/ledger` | GET | - | CreditLedger[] | View own credit history. |
| `/retailer/payments` | GET | - | Payment[] | View own payment history. |

### 5.3 Distributor (Requires `role: DISTRIBUTOR`)

| Endpoint | Method | Request | Response | Description |
|----------|--------|---------|----------|-------------|
| `/distributor/profile` | GET | - | Distributor object | Get own profile. |
| `/distributor/products` | GET | Query: `?page=&limit=&search=` | Product[] | List own products. |
| `/distributor/product` | POST | `{ name, salt?, company?, packSize, mrp, distributorPrice, hsnCode?, schedule?, stockStatus, imageUrl? }` | `{ productId }` | Add new product. |
| `/distributor/product/:id` | PUT | Same as POST | `{ success: true }` | Update product. |
| `/distributor/product/:id` | DELETE | - | `{ success: true }` | Soft delete (set isActive=false). |
| `/distributor/orders` | GET | Query: `?status=&page=&limit=` | Order[] | View orders from mapped retailers. |
| `/distributor/order/:id/status` | PUT | `{ status: "ACCEPTED" | "PACKED" | "OUT_FOR_DELIVERY" | "DELIVERED" }` | `{ success: true }` | Update order status. Triggers push notification. |
| `/distributor/retailers` | GET | - | Retailer[] with credit info | View mapped retailers. |
| `/distributor/retailer/:id/credit` | PUT | `{ creditLimit, paymentTermDays, isBlocked }` | `{ success: true }` | Set credit limit for retailer. |
| `/distributor/retailer/:id/ledger` | GET | - | CreditLedger[] | View retailer's credit history. |
| `/distributor/payments` | GET | - | Payment[] with retailer info | View all payments received. |
| `/distributor/payment/manual` | POST | `{ orderId, amount, method }` | `{ success: true }` | Mark COD/bank transfer as paid. |

### 5.4 Admin (Requires `role: ADMIN`)

| Endpoint | Method | Request | Response | Description |
|----------|--------|---------|----------|-------------|
| `/admin/retailers` | GET | Query: `?status=&page=&limit=&search=` | Retailer[] | List all retailers with KYC status. |
| `/admin/retailer/:id` | GET | - | Retailer with documents | View single retailer details. |
| `/admin/retailer/:id/verify` | POST | - | `{ success: true }` | Approve retailer KYC. Sets status=VERIFIED. |
| `/admin/retailer/:id/reject` | POST | `{ reason: "License expired" | "GST mismatch" | "Blurry document" | "Other" }` | `{ success: true }` | Reject retailer KYC. Sets status=REJECTED. |
| `/admin/orders` | GET | Query: `?distributorId=&status=&page=&limit=` | Order[] | View all orders across platform. |
| `/admin/order/:id` | GET | - | Order with items | View single order. |
| `/admin/distributor` | GET | - | Distributor object | View/manage single distributor. |
| `/admin/distributor` | PUT | `{ businessName, address, pincodeCoverage, isActive }` | `{ success: true }` | Update distributor settings. |
| `/admin/ledgers` | GET | Query: `?retailerId=&overdue=` | CreditLedger[] with retailer info | View all credit ledgers. |
| `/admin/retailer/:id/credit-override` | PUT | `{ creditLimit, isBlocked }` | `{ success: true }` | Override distributor-set credit limit. |
| `/admin/dashboard` | GET | - | `{ totalRetailers, pendingVerifications, todayOrders, activeOrders, totalRevenue, overdueAmount }` | Dashboard KPIs. |

### 5.5 Webhooks (Public but signature verified)

| Endpoint | Method | Source | Description |
|----------|--------|--------|-------------|
| `/webhooks/razorpay` | POST | Razorpay | Payment success/failure webhook. Updates order payment status and credit ledger. |
| `/webhooks/msg91` | POST | MSG91 | Delivery status webhook for SMS. |

---

## 6. USER FLOWS (SCREEN-BY-SCREEN)

### 6.1 Retailer Flow

```
[Splash Screen]
    ↓
[Enter Mobile Number] → [Enter OTP] → [Role Detection: RETAILER]
    ↓
[Account Status Check]
    ├─ NOT_SIGNED_UP → [Signup Flow]
    │   ├─ Step 1: Store Name, Proprietor Name, Address, Pincode (dropdown: 31xxxx)
    │   ├─ Step 2: GSTIN (auto-verify via API) + Drug License Upload (camera/PDF)
    │   ├─ Step 3: Bank Account / UPI ID
    │   └─ [Account Pending Screen] → "Your account is under review. Browse products while you wait."
    │
    ├─ PENDING → [Browse-Only Dashboard] → Can view catalog, cannot checkout
    │
    └─ VERIFIED → [Full Dashboard]
        ↓
[Home Screen]
    ├─ Search Bar (by name, salt, company)
    ├─ Categories (Tablets, Syrups, Injections, OTC, etc.)
    ├─ "Order Again" (last 5 ordered items)
    └─ Promotional banners
        ↓
[Product Detail]
    ├─ Name, Company, Salt, Pack Size
    ├─ MRP (strikethrough), Distributor Price
    ├─ Schedule badge (H1, OTC, etc.)
    └─ Add to Cart (quantity selector)
        ↓
[Cart Screen]
    ├─ Items grouped by distributor (single distributor for now)
    ├─ Total calculation
    ├─ Delivery address (auto-filled from profile)
    └─ Proceed to Checkout
        ↓
[Checkout Screen]
    ├─ Payment Method Selection:
    │   ├─ Razorpay (UPI/Card/Netbanking)
    │   ├─ Cash on Delivery (COD)
    │   └─ Bank Transfer
    ├─ Credit Check: "Available Credit: ₹XX,XXX"
    ├─ If credit insufficient → Block with message
    └─ Place Order
        ↓
[Order Confirmation]
    ├─ Order ID, estimated delivery
    └─ View Order Details
        ↓
[Orders Tab]
    ├─ Active Orders (status tracking)
    ├─ Past Orders (with invoice download)
    └─ Tap order → View timeline + Invoice PDF
        ↓
[Account Tab]
    ├─ Store Details (view/edit)
    ├─ GSTIN (view only)
    ├─ Drug License (view status, re-upload if rejected)
    ├─ Bank/UPI Details
    ├─ Credit Ledger (view history)
    └─ Logout
```

### 6.2 Distributor Flow

```
[Enter Mobile Number] → [Enter OTP] → [Role Detection: DISTRIBUTOR]
    ↓
[Distributor Dashboard]
    ├─ Bottom Tabs:
    │   ├─ CATALOG
    │   │   ├─ Product List (search, filter)
    │   │   ├─ Add Product Button
    │   │   │   └─ Form: Name, Salt, Company, Pack Size, MRP, Distributor Price, HSN, Schedule, Stock Toggle, Image Upload
    │   │   └─ Tap Product → Edit/Delete
    │   │
    │   ├─ ORDERS
    │   │   ├─ New Orders (PLACED)
    │   │   ├─ Processing (ACCEPTED, PACKED)
    │   │   ├─ Out for Delivery
    │   │   └─ Delivered
    │   │   └─ Tap Order → View items, retailer details, update status
    │   │
    │   ├─ PAYMENTS
    │   │   ├─ Razorpay Payments (auto)
    │   │   ├─ COD Pending (manual mark paid)
    │   │   ├─ Bank Transfer Pending (manual mark paid)
    │   │   └─ View Ledger per retailer
    │   │
    │   └─ ACCOUNT
    │       ├─ Business Profile
    │       ├─ Credit Management
    │       │   └─ List of retailers with: Credit Limit, Outstanding, Available, Block Status
    │       │   └─ Tap Retailer → Edit Limit, Block/Unblock, View Ledger
    │       └─ Logout
```

### 6.3 Admin Flow

```
[Enter Mobile Number] → [Enter OTP] → [Role Detection: ADMIN]
    ↓
[Admin Dashboard]
    ├─ Top Cards: Total Retailers | Pending Verifications | Today's Orders | Overdue Amount
    ├─ Bottom Tabs:
    │   ├─ RETAILERS
    │   │   ├─ Filters: All | Pending | Verified | Rejected
    │   │   ├─ Search by name, mobile, GSTIN
    │   │   └─ Tap Retailer → Full Profile + Documents
    │   │       ├─ View Drug License Image
    │   │       ├─ View GST Details (auto-filled from API)
    │   │       ├─ [VERIFY] Button → Approve
    │   │       └─ [REJECT] Button → Select Reason → Submit
    │   │
    │   ├─ ORDERS
    │   │   ├─ All Orders (filter by distributor, status, date)
    │   │   └─ Tap Order → View details, download invoice
    │   │
    │   ├─ DISTRIBUTOR
    │   │   ├─ View Single Distributor Profile
    │   │   ├─ Edit Pincode Coverage
    │   │   ├─ View Catalog Size
    │   │   └─ View Revenue
    │   │
    │   └─ CREDIT
    │       ├─ All Retailer Ledgers
    │       ├─ Overdue Accounts (highlighted)
    │       └─ Override Credit Limits
    │
    └─ [Verification Queue] Badge on Retailers tab when pending > 0
```

---

## 7. BUSINESS RULES & LOGIC

### 7.1 GST Verification
- GSTIN format: 15 characters. State code (2) + PAN (10) + Entity (1) + Z + Checksum (1)
- Auto-verify via MasterGST API on signup
- Must be **Active** and **Regular** scheme (not Composition)
- Must match Rajasthan state code (08 or 24 depending on format)
- Auto-fill: Legal name, PAN, address from API response

### 7.2 Credit Check Formula
```
Before creating order:
  outstanding = SELECT SUM(order_amount) FROM credit_ledger 
                WHERE retailer_id = ? AND transaction_type = 'DEBIT'
                MINUS
                SELECT SUM(order_amount) FROM credit_ledger 
                WHERE retailer_id = ? AND transaction_type = 'CREDIT'

  IF (outstanding + new_order_total) > credit_limit:
     THROW ERROR: "Credit limit exceeded. Outstanding: ₹X. Available: ₹Y."

  IF is_blocked = true:
     THROW ERROR: "Your account is blocked. Contact distributor."
```

### 7.3 Order Status Flow
```
PLACED → ACCEPTED → PACKED → OUT_FOR_DELIVERY → DELIVERED
   ↓         ↓         ↓            ↓              ↓
Retailer  Retailer  Retailer     Retailer      Retailer
notified  notified  notified     notified      notified
          Distributor           Distributor   Invoice
          confirms              ships         generated
```

### 7.4 Invoice Generation
- Trigger: When order status changes to DELIVERED
- Template: HTML with GST-compliant footer
- Contains: Seller GSTIN + Drug License, Buyer GSTIN + Drug License, HSN-wise tax breakdown, total with tax
- Generated via Puppeteer → PDF → Uploaded to R2 → URL saved in order.invoiceUrl
- Auto-emailed to retailer via Resend

### 7.5 Payment Flow
```
Razorpay:
  Order created → Razorpay order created → Retailer pays → Webhook received
  → Payment status = PAID → Credit ledger CREDIT entry → Push notification

COD/Bank Transfer:
  Order created → Status = PENDING → Distributor/Admin marks "Received"
  → Payment status = PAID → Credit ledger CREDIT entry → Push notification
```

### 7.6 Pincode Rules (Udaipur)
- Valid pincodes: 313001 through 313099 (Udaipur city and suburbs)
- Retailer signup: Dropdown with valid pincodes only
- Distributor coverage: Array of pincodes they deliver to
- Retailer auto-mapped to distributor if pincode in coverage
- For now: All retailers auto-mapped to single distributor (ID = 1)

---

## 8. SECURITY REQUIREMENTS (IMPLEMENTATION DETAILS)

### 8.1 HTTPS Everywhere
- Railway/Render provide free SSL certificates
- All API calls must use HTTPS
- Never expose HTTP endpoints in production

### 8.2 JWT Security
- Access token: 15 minutes expiry
- Refresh token: 7 days expiry, stored in httpOnly cookie or secure mobile storage
- Supabase Auth handles JWT signing/verification
- Custom Express middleware verifies Supabase JWT on every protected route

### 8.3 OTP Rate Limiting
```javascript
// Upstash Redis implementation
const OTP_LIMIT = 3;
const OTP_WINDOW = 600; // 10 minutes in seconds

async function checkOtpLimit(mobile) {
  const key = `otp:${mobile}`;
  const current = await redis.get(key);
  if (current && parseInt(current) >= OTP_LIMIT) {
    throw new Error(`Too many OTP requests. Try again in ${OTP_WINDOW/60} minutes.`);
  }
  await redis.incr(key);
  await redis.expire(key, OTP_WINDOW);
}
```

### 8.4 Role-Based Access Control (RBAC)
```javascript
// Express middleware
function requireRole(roles) {
  return (req, res, next) => {
    const userRole = req.user.role; // From JWT
    if (!roles.includes(userRole)) {
      return res.status(403).json({ error: "Access denied. Required role: " + roles.join(" or ") });
    }
    next();
  };
}

// Usage:
app.post('/distributor/product', requireRole(['DISTRIBUTOR']), createProduct);
app.get('/admin/retailers', requireRole(['ADMIN']), listRetailers);
```

### 8.5 Input Validation (Zod)
- Every API endpoint must validate request body/query/params with Zod
- No raw user input reaches database queries
- Prisma ORM prevents SQL injection by default (parameterized queries)

### 8.6 File Upload Security
```javascript
const uploadConfig = {
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only images and PDFs allowed'));
    }
    cb(null, true);
  }
};
```
- Random filename generation (UUID) before uploading to R2
- Never use original filename
- Store only URL in database, never file path

### 8.7 Secrets Management
- All API keys (MSG91, MasterGST, Razorpay, Supabase) in `.env` file
- `.env` added to `.gitignore` — never committed to GitHub
- Use `dotenv` package to load environment variables
- In production, use platform environment variables (Railway/Render dashboard)

### 8.8 Razorpay Webhook Security
```javascript
// Verify webhook signature
const crypto = require('crypto');

function verifyRazorpayWebhook(body, signature, secret) {
  const expected = crypto.createHmac('sha256', secret)
    .update(JSON.stringify(body))
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expected)
  );
}
```

### 8.9 PII Encryption
- GSTIN and bank account numbers encrypted at rest using AES-256
- Encryption key stored in environment variable
- Decryption only in memory during API request

### 8.10 Database Security
- Supabase Row Level Security (RLS) enabled
- Database connection uses SSL
- No direct database access from mobile app — only via Express API

---

## 9. GITHUB WORKFLOW (VERSION CONTROL)

### 9.1 Repository Structure
```
pharma-b2b-platform/
├── mobile/                    # React Native app
│   ├── src/
│   │   ├── api/              # Axios instances, interceptors
│   │   ├── components/       # Reusable UI components
│   │   ├── screens/          # Screen components
│   │   │   ├── auth/         # Login, OTP, Splash
│   │   │   ├── retailer/     # Retailer dashboard screens
│   │   │   ├── distributor/    # Distributor dashboard screens
│   │   │   └── admin/        # Admin dashboard screens
│   │   ├── navigation/       # React Navigation setup
│   │   ├── store/            # Zustand stores
│   │   ├── hooks/            # Custom React hooks
│   │   ├── utils/            # Helpers, constants
│   │   └── types/            # TypeScript types
│   ├── package.json
│   └── ...
├── backend/                   # Express.js API
│   ├── src/
│   │   ├── controllers/      # Route handlers
│   │   ├── services/         # Business logic
│   │   ├── middleware/       # Auth, validation, error handling
│   │   ├── routes/           # API route definitions
│   │   ├── models/           # Prisma client extensions
│   │   ├── utils/            # Helpers, email templates
│   │   ├── jobs/             # BullMQ job processors
│   │   ├── types/            # TypeScript types
│   │   └── config/           # Environment, database
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── migrations/       # Generated migrations
│   ├── tests/                # Unit and integration tests
│   ├── package.json
│   └── ...
├── .github/
│   └── workflows/            # CI/CD pipelines (future)
├── README.md
└── .gitignore
```

### 9.2 Git Commit Rules (Capsulit Commit Standard)
We strictly follow the CAPSULIT COMMIT STANDARD for all version control, commits, and releases:

> [!IMPORTANT]
> **CRITICAL RELEASE COMMIT RULE:**
> You MUST ALWAYS follow the exact release commit format specified in Pointer 7 below.
> Daily commit messages MUST NEVER contain version numbers. Version numbers are allowed and required ONLY inside the official release commit (matching the `release: v<major>.<minor>.<patch>` pattern) and corresponding Git tags. This is an urgent, non-negotiable standard.

#### 1. Commit Message Format
`<type>(<scope>): <subject>`

`[optional body]`

`[optional footer]`

#### 2. Types (Map to Semantic Versioning)
- `feat` (MINOR): New features
- `fix` (PATCH): Bug fixes
- `refactor` (None): Code change, same behavior
- `perf` (None): Performance improvement
- `test` (None): Adding/updating tests
- `docs` (None): Documentation only
- `chore` (None): Deps, build, CI, tooling, config
- `release` (Tag-based): Version bump commits ONLY

#### 3. Scopes
- `auth`      → Authentication, OTP, biometric, login
- `cart`      → Cart, add/remove items, quantities
- `orders`    → Order placement, tracking, history
- `profile`   → User profile, KYC, documents
- `payments`  → UPI, Razorpay, invoicing
- `products`  → Drug catalog, search, filters
- `api`       → Backend API, endpoints
- `ui`        → Screens, components, navigation
- `security`  → Encryption, validation, audit
- `deps`      → Dependencies, packages
- `config`    → Environment, build settings
- `ci`        → CI/CD, GitHub Actions

#### 4. Subject Rules
- Maximum 50 characters
- Use imperative mood: "add" not "added", "fix" not "fixed"
- No period at the end
- No version numbers in subject (except release commits)

#### 5. Body Rules (Optional but recommended)
- Explain WHAT and WHY, not HOW
- Wrap at 72 characters

#### 6. Footer Rules (When applicable)
- Reference issue: `Closes #<issue-number>` or `Fixes JIRA-<ticket>`
- Breaking changes: `BREAKING CHANGE: <description>`

#### 7. Release Commits (ONLY place version appears)
Use EXACTLY this format:
`release: v<major>.<minor>.<patch>`

`## [<major>.<minor>.<patch>] - YYYY-MM-DD`

`### Added`
`- feat(<scope>): <description>`

`### Fixed`
`- fix(<scope>): <description>`

`### Changed`
`- chore(<scope>): <description>`

`---`
`Tag: v<major>.<minor>.<patch>`

Create Git tag:
`git tag -a v<major>.<minor>.<patch> -m "release: v<major>.<minor>.<patch>"`

#### 8. Version Management Rules
- NEVER put version numbers in daily commit subjects
- Versions live in Git tags ONLY
- Use `npm version patch|minor|major` OR manual tag
- Always push with tags: `git push --follow-tags`
- Release commit must be the ONLY commit with version in message

---

### 9.3 Branch Strategy
```
main          ← Production-ready code
  └── develop ← Active development branch
        └── feature/auth
        └── feature/retailer-signup
        └── feature/distributor-catalog
        └── feature/order-flow
        └── feature/credit-ledger
        └── feature/invoice-generation
```

### 9.4 Rollback Procedure
- If a feature breaks production:
  1. `git revert <commit-hash>` — creates new commit undoing the change
  2. Push to main: `git push origin main`
  3. Redeploy via Railway/Render (auto-deploy on push)
- All history preserved in GitHub — no code is ever lost

---

## 10. DEVELOPER CONSTRAINTS & CONTEXT

### 10.1 Team
- **Solo developer** — frontend background, learning backend
- No DevOps team, no dedicated QA, no separate mobile team
- Must keep infrastructure simple and manageable by one person

### 10.2 Development Philosophy
- **API-first:** Mobile app is just a consumer. Backend is the source of truth.
- **Security-first:** Every feature must include security implementation. No shortcuts.
- **Git-first:** Every feature committed and pushed. Rollback-ready at all times.
- **Cost-first:** Free tier until revenue justifies paid services.

### 10.3 What NOT to Build Now
- No custom domain (use platform URL)
- No separate apps for each role (single app with role routing)
- No chat/call support in app
- No profile completion incentives or gamification
- No pharmacist name/degree field in signup
- No ERP integration (Marg/Tally sync)
- No physical bill matching
- No auto inventory sync
- No salesman tracking or beat routes
- No NBFC partnership for credit
- No complex analytics dashboard

### 10.4 What to Build for Future (Stage 2+)
- Multi-distributor selection UI
- Drug license OCR hybrid (Google Vision + regex)
- Bulk product upload via Excel
- Distributor analytics dashboard
- Overdue auto-alerts
- GST filing export
- Separate apps for retailer/distributor
- ERP integration
- NBFC credit partnership

---

## 11. EXTERNAL API INTEGRATION DETAILS

### 11.1 MSG91 (SMS)
- Endpoint: `https://api.msg91.com/api/v5/flow/`
- Auth: AuthKey in header
- DLT Template ID required for every SMS (India compliance)
- Template: "Your OTP for [AppName] is {otp}. Valid for 10 minutes. Do not share."

### 11.2 MasterGST (GST Verification)
- Endpoint: `https://api.mastergst.com/public/search?gstin={gstin}`
- Auth: API key + client ID
- Response fields: tradeName, legalName, status, address, taxpayerType
- Must check: `status === "Active"` and `taxpayerType === "Regular"`

### 11.3 Razorpay (Payments)
- Create order: `POST /v1/orders`
- Capture payment: Webhook `payment.captured` event
- Key ID and Key Secret stored in `.env`
- Webhook endpoint: `/webhooks/razorpay` — must verify signature

### 11.4 Resend (Email)
- Endpoint: `POST https://api.resend.com/emails`
- Auth: Bearer token
- Send invoice PDF as attachment
- From address: `noreply@yourapp.com` (verify domain later)

### 11.5 Firebase Cloud Messaging (Push)
- Server key stored in `.env`
- Send to device token: `POST https://fcm.googleapis.com/fcm/send`
- Payload: `{ notification: { title, body }, data: { orderId, status } }`

---

## 12. ERROR HANDLING & RESPONSE FORMAT

### 12.1 Standard API Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional human-readable message"
}
```

### 12.2 Error Response
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "GSTIN is invalid or inactive",
    "details": { "field": "gstin", "issue": "inactive" }
  }
}
```

### 12.3 HTTP Status Codes
- `200` — Success
- `201` — Created
- `400` — Bad Request (validation error)
- `401` — Unauthorized (invalid/expired JWT)
- `403` — Forbidden (wrong role)
- `404` — Not Found
- `429` — Too Many Requests (rate limit)
- `500` — Internal Server Error

---

## 13. ENVIRONMENT VARIABLES (.env)

```bash
# Database
DATABASE_URL="postgresql://..."

# Supabase
SUPABASE_URL="https://...supabase.co"
SUPABASE_ANON_KEY="..."
SUPABASE_SERVICE_ROLE_KEY="..."

# JWT (Supabase handles this, but keep for reference)
JWT_SECRET="..."

# Redis
UPSTASH_REDIS_REST_URL="https://..."
UPSTASH_REDIS_REST_TOKEN="..."

# MSG91
MSG91_AUTH_KEY="..."
MSG91_TEMPLATE_ID="..."
MSG91_SENDER_ID="..."

# MasterGST
MASTERGST_API_KEY="..."
MASTERGST_CLIENT_ID="..."

# Razorpay
RAZORPAY_KEY_ID="..."
RAZORPAY_KEY_SECRET="..."
RAZORPAY_WEBHOOK_SECRET="..."

# Resend
RESEND_API_KEY="..."

# Cloudflare R2
R2_ACCESS_KEY_ID="..."
R2_SECRET_ACCESS_KEY="..."
R2_BUCKET_NAME="..."
R2_ENDPOINT="https://..."
R2_PUBLIC_URL="https://..."

# Firebase
FIREBASE_SERVER_KEY="..."

# App
PORT=3000
NODE_ENV="development"
FRONTEND_URL="" # Empty for now (mobile app)
```

---

## 14. TESTING CHECKLIST (Per Feature)

Before marking any feature as complete:
- [ ] Feature works in happy path
- [ ] Feature handles error cases gracefully
- [ ] Security middleware applied (role check, rate limit)
- [ ] Zod validation covers all inputs
- [ ] No secrets hardcoded in code
- [ ] Feature committed to Git with descriptive message
- [ ] Feature pushed to GitHub
- [ ] Feature tested on both Android and iOS (if mobile)
- [ ] API documented in this file (if backend)

---

## 15. SCALING ROADMAP (When to Change What)

### Stage 1: MVP (Now — 0 to 200 retailers)
- Everything in this document
- Single distributor, manual KYC, basic credit ledger
- Free tiers everywhere

### Stage 2: Scale (500-2000 retailers, multiple distributors)
- **New:** Multi-distributor selection UI, pincode-based mapping
- **New:** Drug license OCR hybrid (Google Vision + regex)
- **New:** Bulk product upload via Excel/CSV
- **New:** Analytics dashboard (sales, buying patterns, credit risk)
- **New:** Auto overdue alerts
- **Infra:** Supabase Pro ($25/mo), CDN for images, Sentry paid
- **Code change:** Add `distributorId` query param to retailer catalog (currently hardcoded to 1)

### Stage 3: Enterprise (5000+ retailers)
- **New:** ERP sync (Marg/Tally), physical bill matching
- **New:** NBFC partnership (Lendingkart) for credit financing
- **New:** Separate apps for retailer/distributor, web admin portal
- **New:** Advanced credit scoring, interest calculation, EMI
- **Infra:** AWS ECS/Kubernetes, load balancers, read replicas, dedicated DevOps
- **Code change:** Zero backend rewrite (APIs already modular). Only UI splits.

---

*This document is the single source of truth. Every feature built must align with these specifications. Every security requirement must be implemented. Every commit must be tracked in GitHub.*

---

## 16. MAESTRO TEST AUTOMATION (MANDATORY)

### 16.1 The Golden Rule — ZERO EXCEPTIONS

> **Scan → Write Test → Run Test → PASS → Commit**

You MUST NOT commit any code change without:
1. Identifying which screens/flows are affected
2. Writing/updating the Maestro YAML test file(s) for those screens
3. Running the test(s) on the connected Android device
4. Confirming green PASS status
5. Only then staging and committing

**CRITICAL:** Always suggest and warn the USER to never push code to the remote repository without updating the relevant test files and ensuring all tests run and pass.

### 16.2 Infrastructure

| Resource | Location |
|---|---|
| Maestro config | `maestro/config.yaml` (appId: `com.capsulit.app`) |
| Test flows | `maestro/flows/*.yaml` |
| Test index | `maestro/INDEX.md` |
| Subflows (auth) | `maestro/flows/subflow_login_*.yaml` |
| Connected device | `6HXC69JZHYHEVWIZ` (RMX3085 Android 13) |

### 16.3 Run Commands

```bash
# Full test suite
maestro test maestro/flows/

# Single flow
maestro test maestro/flows/<flow_name>.yaml

# Role-specific batch
maestro test maestro/flows/screens_retailer_*.yaml
maestro test maestro/flows/screens_distributor_*.yaml
maestro test maestro/flows/screens_admin_*.yaml
```

### 16.4 Mock Login Credentials

| Role | Phone | OTP |
|---|---|---|
| Verified Retailer | Any number NOT ending in 7/8/9 | 123456 |
| Pending Retailer | ends in `7` (e.g. `9999999997`) | 123456 |
| Distributor | ends in `8` (e.g. `9999999998`) | 123456 |
| Admin | ends in `9` (e.g. `9999999999`) | 123456 |

### 16.5 Screen Coverage

28 of 29 screens have Maestro flows. 1 skipped (SplashScreen — no interactive UI).
See `maestro/INDEX.md` for the full map.

### 16.6 App Name / Bundle ID Config

- All naming is driven by `mobile/app.json` → `displayName`, `name`, `bundleId`
- Change app name in ONE place: `mobile/app.json`
- Run `node mobile/scripts/update-native-name.js` to propagate to Android/iOS native files
- Current: `Capsulit` / `com.capsulit.app`

---

## 17. CURRENT PROJECT STATE & LEARNED PATTERNS (As of recent commit)

### 17.1 Features Implemented
- **Complete Authentication & KYC**: OTP via MSG91, GSTIN verification, Drug License upload (Cloudflare R2).
- **Admin Hub**: Screens for verifying retailers, viewing ledgers, overriding credit limits.
- **Push Notifications**: Firebase Cloud Messaging (FCM) fully integrated for order status changes.
- **R2 Direct Uploader**: Pre-signed URLs for efficient file uploads to Cloudflare R2 directly from the React Native app.
- **Dynamic Project Renaming**: Automated native Android/iOS app renaming based on `app.json`.

### 17.2 E2E Testing Standard (Maestro)
- **Framework**: We use **Maestro** (`maestro/flows/`) for all end-to-end testing.
- **Simulation Triggers**: To test complex background events (like FCM pushes or Admin approvals), we implement hidden UI triggers (e.g., `testID="sim_verified"`, `testID="sim_reject"`) in the React Native screens (e.g., `ProfileScreen`). This allows Maestro to tap them and mock the event reliably in local emulators without needing real server interaction.
