# Walkthrough — Capsulit B2B React Native Mobile Application

This document summarizes the layout, state, routing, and screens completed for the Capsulit B2B mobile application.

## Completed Infrastructure

### 1. State, Validation & Storage
- **MMKV Persistence:** Fast key-value tokens caching in `/src/utils/storage.ts`.
- **Zustand Sessions Store:** Global auth and state mapping in `/src/store/authStore.ts` and cart calculations in `/src/store/cartStore.ts`.
- **Validation Rules:** Zod schemas in `/src/utils/validation.ts` ensuring clean mobile inputs.

### 2. Client Mocking Mode
- **Axios Sandbox Adapter:** Built-in interceptor in `/src/api/client.ts` bypassing backend connections to run full mock operations.
- **SMS Logs & Verification:** Simulates OTP console logging and triggers dynamic dashboard role routing (e.g. phone ending in 9 routes to ADMIN, 8 routes to DISTRIBUTOR, 7 routes to PENDING RETAILER, others to VERIFIED RETAILER).

### 3. Navigation Dashboard Systems
- **Retailer Hub:** HomeScreen product catalog search, item detailed compositions, cart counters, checkout payment selections, credit limits updates, and orders auditing.
- **Distributor Hub:** Catalog products addition and edits, order dispatch status controls, cash collections, and credit limits.
- **Admin Hub:** KPI operation stats, kyc queue verification panels, individual ledgers audits, and overdue dues tracking.
