"# Implementation Plan — Complete Authentication Module

Set up the core database schema, connection libraries, validation, middleware, controllers, routes, Express application, and seeding for the B2B Pharma B2B platform backend.

## User Review Required

> [!IMPORTANT]
> **Supabase Auth Integration with Custom OTP**
> Because we are using custom OTP generation and verification (via Redis/bcryptjs), we cannot use the standard passwordless Supabase Auth flows (`signInWithOtp`) without triggering redundant/duplicate SMS messages via Supabase.
> To resolve this, we will use a **deterministic password approach** via the Supabase Admin API:
> 1. When a user registers or logs in via OTP for the first time, we verify the OTP locally.
> 2. If valid, we create the user in Supabase with their phone number and a deterministic password (generated via HMAC-SHA256 of the phone number using `SUPABASE_SERVICE_ROLE_KEY` as a secret).
> 3. We then sign the user in with `signInWithPassword` using the deterministic password to retrieve the standard Supabase Access JWT and Refresh Token.
> This allows us to keep OTP verification local and secure while still leveraging Supabase Auth for session tokens and JWT verification.

> [!WARNING]
> **Environment Variables & Secrets**
> We will need a PostgreSQL database URL and active Supabase credentials to successfully run the migrations and seeds. We will create a local `.env` and `.env.example` in the backend folder.

## Open Questions

None at this time. All requirements are clear.

---

## Proposed Changes

We will organize all backend files under a new directory: `backend/`.

### Configuration & Package Management

#### [NEW] [package.json](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/package.json)
Initializes the Node.js project with the required dependencies and scripts.

#### [NEW] [tsconfig.json](file:///d:/Projects/Antigravity%20App/pharmaB2B/backend/tsconfig.json)
Sets up typescript configuration for build compilation and module reso
<truncated 4542 bytes>