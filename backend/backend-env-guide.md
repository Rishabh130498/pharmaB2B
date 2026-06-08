# Backend Environment Setup & Storage Guide

This project is configured with a generic, S3-compatible file storage utility. You can switch between **Supabase Storage** and **Cloudflare R2** entirely by changing the environment variables in your `backend/.env` file. **No code modifications are required.**

---

## 1. Storage Configuration

### Option A: Supabase Storage (Current / Free Testing)

To use your Supabase Storage free tier:

1. **Create Bucket**: Log in to Supabase -> Go to **Storage** -> Create a **Public** bucket named `capsulit_uploads`.
2. **Retrieve API Credentials**: Go to **Settings** -> **API** and find:
   * **Project Ref**: Look at your Project URL (e.g., `https://[project-ref].supabase.co`).
   * **Service Role JWT**: The secret API key (starts with `eyJ...`).
3. **Configure `.env`**:
   ```env
   # Cloudflare R2 config blocks (Redirected to Supabase S3 endpoint)
   R2_ACCESS_KEY_ID="[your-project-ref]"
   R2_SECRET_ACCESS_KEY="[your-supabase-service-role-key]"
   R2_BUCKET_NAME="capsulit_uploads"
   R2_ENDPOINT="https://[your-project-ref].supabase.co/storage/v1/s3"
   R2_PUBLIC_URL="https://[your-project-ref].supabase.co/storage/v1/object/public/capsulit_uploads"
   ```

---

### Option B: Cloudflare R2 (Production / Client Handoff)

To transition to the client's paid Cloudflare R2 bucket:

1. **Create Bucket**: Log in to Cloudflare -> **R2 Object Storage** -> Create bucket named `capsulit_uploads`. Set it to **Public** or link a Custom Domain.
2. **Generate API Token**:
   * Go to R2 -> **Manage R2 API Tokens**.
   * Click **Create API Token** (Choose *Edit* permissions).
   * Copy the generated **Access Key ID** and **Secret Access Key**.
3. **Configure `.env`**:
   * Replace the Supabase credentials with your R2 credentials.
   * Clear the `R2_ENDPOINT` variable (or set it to your custom endpoint if needed).
   ```env
   # Cloudflare R2 production keys
   R2_ACCESS_KEY_ID="[your-cloudflare-r2-access-key-id]"
   R2_SECRET_ACCESS_KEY="[your-cloudflare-r2-secret-access-key]"
   R2_BUCKET_NAME="capsulit_uploads"
   R2_ENDPOINT="https://[your-cloudflare-account-id].r2.cloudflarestorage.com"
   R2_PUBLIC_URL="[your-cloudflare-public-r2-domain-url]"
   ```

---

### Developer Mock Fallback (Default)

If you leave the variables `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, or endpoint fields blank or set to defaults:
* The backend will automatically generate **dummy mock presigned URLs**.
* The mobile application will simulate progress bars and complete registration with mock paths without making any cloud network requests.
