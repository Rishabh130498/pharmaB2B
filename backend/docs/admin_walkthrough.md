# Walkthrough — Admin Dashboard & Order Placement Module

This walkthrough summarizes the completed backend features for the **Admin Dashboard & Order Placement** module.

## Features Accomplished

### 1. Admin Dashboard Module
- **Retailer KYC Auditing:** List retailers with status filters, proprietor/store search, and automatic credit ledger outstanding calculations (`sum(DEBIT) - sum(CREDIT)`).
- **Profile Dossier & KYC Verification:** Detailed profile retrievals. Admin approval endpoints (auto-generating standard 30,000 credit limit & FCM notification) and rejection endpoints (storing reason & FCM notification).
- **Credit overrides & Blocks:** Manual admin configuration overrides of credit limit limits and store blocks.
- **KPIS & Dashboard Stats:** Dashboard endpoint returning counts of total/pending retailers, active/today's orders, monthly revenue, and total overdue debt.
- **Wholesaler Profiles:** Get/update distributor credentials and address parameters.

### 2. Retailer Order Placement & Razorpay Payments
- **Credit Check Checkout:** Validates default mapped distributor, checks stock availability, evaluates credit check rules (blocking if blocked or limit exceeded), and creates orders in a transactional scope.
- **Razorpay Orders Integration:** Generates Razorpay checkout orders for online payments (`CARD`, `UPI`, `NETBANKING`, `BANK_TRANSFER`), with mock fallback logging in local/dev mode.
- **Unified Credit Ledger:** Every order posts a `DEBIT` entry to the `CreditLedger` to record current outstanding.
- **Public Razorpay Webhooks:** Authenticates public webhook signatures using raw body HMAC verifications:
  - `payment.captured`: Logs `Payment` receipt, sets paymentStatus to `PAID`, and posts a `CREDIT` to the `CreditLedger` to decrease outstanding.
  - `payment.failed`: Sets paymentStatus to `PENDING`.

---

## Verification Results

TypeScript compilation:
```bash
$ npm run build
> pharma-b2b-backend@1.0.0 build
> tsc
```

**Result:** The build completes successfully with **zero errors**.
