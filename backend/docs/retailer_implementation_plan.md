"# Implementation Plan — Retailer Signup and Profile Module

This module implements the retailer onboarding, GST verification, and profile management flows.

## User Review Required

> [!IMPORTANT]
> **Distributor ID & Seeding Strategy**
> Since the project specification maps all retailers to a single distributor with ID `"1"`, we will update the database seed script to explicitly use `"1"` as the Primary Key for the distributor record, rather than a random UUID. This guarantees that mapping lookups and foreign key constraints succeed during signup.

> [!TIP]
> **Mock GST & R2 Upload in Development**
> To allow local development without active MasterGST API credentials or Cloudflare R2 configurations, the services will fall back to successful mock operations when placeholders/defaults are detected in the environment.

## Open Questions

None. The requirements are fully detailed.

---

## Proposed Changes

### Dependencies Configuration

#### [MODIFY] [package.json](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/package.json)
Add `@aws-sdk/client-s3` and `@aws-sdk/s3-request-presigner` for Cloudflare R2 presigned URL generation.

---

### Database Schema & Seeding

#### [MODIFY] [schema.prisma](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/prisma/schema.prisma)
Add an optional `legalName` field to the `Retailer` model to store the verified legal name returned by the GST API.

#### [MODIFY] [seed.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/prisma/seed.ts)
Update the seed script to:
1. Seed the distributor with a fixed ID `"1"`.
2. Create one sample retailer (mobile `7777777777`, role `RETAILER`), verified by default, mapped to distributor `"1"`, with a credit limit of `50,000`.

---

### Core Services & Utilities

#### [NEW] [gst.service.ts](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/src/services/gst.service.ts)
Service to verify GSTIN status and taxpayer type via the MasterGST search API, returning the legal name 
<truncated 2063 bytes>