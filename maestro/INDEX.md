# Maestro Test Index
> Auto-generated from source scan. Last updated: 2026-06-04.

This index maps every user-facing screen in `mobile/src/` to a Maestro test flow status.

---

## Auth Screens

| Source File | Test Flow | Status | Notes |
|---|---|---|---|
| `mobile/src/screens/auth/LoginScreen.tsx` | [screens_auth_login.yaml](flows/screens_auth_login.yaml) | ✅ WRITTEN | Brand display, input validation, OTP dispatch |
| `mobile/src/screens/auth/OtpScreen.tsx` | [screens_auth_otp.yaml](flows/screens_auth_otp.yaml) | ✅ WRITTEN | OTP entry, verify & proceed, back navigation |
| `mobile/src/screens/auth/SplashScreen.tsx` | — | ⏭️ SKIPPED | Launch-only transition screen, no interactive elements |

---

## Retailer Screens

| Source File | Test Flow | Status | Notes |
|---|---|---|---|
| `mobile/src/screens/retailer/HomeScreen.tsx` | [screens_retailer_home.yaml](flows/screens_retailer_home.yaml) | ✅ WRITTEN | Search, category filter, add to cart, cart badge |
| `mobile/src/screens/retailer/ProductDetailScreen.tsx` | [screens_retailer_product_detail.yaml](flows/screens_retailer_product_detail.yaml) | ✅ WRITTEN | Product info, quantity selector, add to cart |
| `mobile/src/screens/retailer/CartScreen.tsx` | [screens_retailer_cart.yaml](flows/screens_retailer_cart.yaml) | ✅ WRITTEN | Empty state, quantity controls, remove, proceed |
| `mobile/src/screens/retailer/CheckoutScreen.tsx` | [screens_retailer_checkout.yaml](flows/screens_retailer_checkout.yaml) | ✅ WRITTEN | Payment method selection, credit check, order placement |
| `mobile/src/screens/retailer/OrdersListScreen.tsx` | [screens_retailer_orders.yaml](flows/screens_retailer_orders.yaml) | ✅ WRITTEN | Orders list load, navigation to detail |
| `mobile/src/screens/retailer/OrderDetailScreen.tsx` | [screens_retailer_order_detail.yaml](flows/screens_retailer_order_detail.yaml) | ✅ WRITTEN | Timeline, billing, reorder action |
| `mobile/src/screens/retailer/ProfileScreen.tsx` | [screens_retailer_profile.yaml](flows/screens_retailer_profile.yaml) | ✅ WRITTEN | KYC display, language toggle, sign out |
| `mobile/src/screens/retailer/LedgerScreen.tsx` | [screens_retailer_ledger.yaml](flows/screens_retailer_ledger.yaml) | ✅ WRITTEN | Credit statement visibility |

---

## Distributor Screens

| Source File | Test Flow | Status | Notes |
|---|---|---|---|
| `mobile/src/screens/distributor/ProductsListScreen.tsx` | [screens_distributor_products.yaml](flows/screens_distributor_products.yaml) | ✅ WRITTEN | Inventory list, add/edit/delete actions |
| `mobile/src/screens/distributor/AddProductScreen.tsx` | [screens_distributor_add_product.yaml](flows/screens_distributor_add_product.yaml) | ✅ WRITTEN | Form validation, successful product creation |
| `mobile/src/screens/distributor/EditProductScreen.tsx` | [screens_distributor_edit_product.yaml](flows/screens_distributor_edit_product.yaml) | ✅ WRITTEN | Pre-filled form, update action |
| `mobile/src/screens/distributor/DistributorOrdersScreen.tsx` | [screens_distributor_orders.yaml](flows/screens_distributor_orders.yaml) | ✅ WRITTEN | Orders list, tab filters |
| `mobile/src/screens/distributor/OrderDetailScreen.tsx` | [screens_distributor_order_detail.yaml](flows/screens_distributor_order_detail.yaml) | ✅ WRITTEN | Status update buttons, items visibility |
| `mobile/src/screens/distributor/CreditManagementScreen.tsx` | [screens_distributor_credit.yaml](flows/screens_distributor_credit.yaml) | ✅ WRITTEN | Retailers credit list, block/unblock |
| `mobile/src/screens/distributor/LedgerScreen.tsx` | [screens_distributor_ledger.yaml](flows/screens_distributor_ledger.yaml) | ✅ WRITTEN | Audit log visibility |
| `mobile/src/screens/distributor/PaymentsScreen.tsx` | [screens_distributor_payments.yaml](flows/screens_distributor_payments.yaml) | ✅ WRITTEN | COD confirmation buttons visible |
| `mobile/src/screens/distributor/ProfileScreen.tsx` | [screens_distributor_profile.yaml](flows/screens_distributor_profile.yaml) | ✅ WRITTEN | Coverage zones, sign out |

---

## Admin Screens

| Source File | Test Flow | Status | Notes |
|---|---|---|---|
| `mobile/src/screens/admin/DashboardScreen.tsx` | [screens_admin_dashboard.yaml](flows/screens_admin_dashboard.yaml) | ✅ WRITTEN | KPI cards, admin shortcuts, sign out |
| `mobile/src/screens/admin/RetailersListScreen.tsx` | [screens_admin_retailers.yaml](flows/screens_admin_retailers.yaml) | ✅ WRITTEN | Filter tabs, navigation to detail |
| `mobile/src/screens/admin/RetailerDetailScreen.tsx` | [screens_admin_retailer_detail.yaml](flows/screens_admin_retailer_detail.yaml) | ✅ WRITTEN | KYC review, approve/reject workflow |
| `mobile/src/screens/admin/AdminOrdersScreen.tsx` | [screens_admin_orders.yaml](flows/screens_admin_orders.yaml) | ✅ WRITTEN | Global order registry view |
| `mobile/src/screens/admin/OrderDetailScreen.tsx` | [screens_admin_order_detail.yaml](flows/screens_admin_order_detail.yaml) | ✅ WRITTEN | Full order audit view |
| `mobile/src/screens/admin/LedgersScreen.tsx` | [screens_admin_ledgers.yaml](flows/screens_admin_ledgers.yaml) | ✅ WRITTEN | Global credit ledger registry |
| `mobile/src/screens/admin/OverdueScreen.tsx` | [screens_admin_overdue.yaml](flows/screens_admin_overdue.yaml) | ✅ WRITTEN | Debt tracker and reminder actions |
| `mobile/src/screens/admin/DistributorProfileScreen.tsx` | [screens_admin_distributor_profile.yaml](flows/screens_admin_distributor_profile.yaml) | ✅ WRITTEN | Coverage config, credentials |

---

## Common Screens

| Source File | Test Flow | Status | Notes |
|---|---|---|---|
| `mobile/src/screens/common/PendingScreen.tsx` | [screens_common_pending.yaml](flows/screens_common_pending.yaml) | ✅ WRITTEN | KYC review state, read-only catalog, sign out |

---

## Intentionally Skipped (Non-UI / Logic-only)

| Category | Path | Reason |
|---|---|---|
| Stores | `mobile/src/store/` | State management — logic tested implicitly via UI flows |
| API Client | `mobile/src/api/client.ts` | Network layer — tested implicitly via UI flows hitting real/mock endpoints |
| Utils | `mobile/src/utils/` | Pure utility functions — no UI to test |
| Navigation | `mobile/src/navigation/` | Navigation config — verified via screen transition assertions in flows |
| Backend Routes | `backend/src/routes/` | Maestro is a mobile UI testing tool; backend is implicitly tested when app interacts with endpoints |
| Backend Controllers | `backend/src/controllers/` | Same as routes — no UI target |
| Backend Models | `backend/src/models/` | DB schema — no UI target |

---

## Summary

| Category | Total Screens | Tested | Skipped |
|---|---|---|---|
| Auth | 3 | 2 | 1 (SplashScreen) |
| Retailer | 8 | 8 | 0 |
| Distributor | 9 | 9 | 0 |
| Admin | 8 | 8 | 0 |
| Common | 1 | 1 | 0 |
| **TOTAL** | **29** | **28** | **1** |

---

## Running the Full Test Suite

```bash
# Run ALL flows (connected device required)
maestro test maestro/flows/

# Run a single flow
maestro test maestro/flows/screens_auth_login.yaml

# Run by role
maestro test maestro/flows/screens_retailer_*.yaml
maestro test maestro/flows/screens_distributor_*.yaml
maestro test maestro/flows/screens_admin_*.yaml
```

> **Rule**: Scan → Write Test → Run Test → PASS → then commit. No commit without green test.
