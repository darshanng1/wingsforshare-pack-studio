# Phase 2 Cloud Setup Guide (5 Minutes)

Everything in the codebase is already wired for the **Cloud Client Data Vault**, **Server-Side Admin Auth**, and **Automated Invoice Emails**. Add your real accounts below whenever you're ready to scale past soft launch.

## 1. Create Free Supabase Database (Cloud Vault)
1. Go to [supabase.com](https://supabase.com/) → **New Project**.
2. Open **SQL Editor → New Query**.
3. Paste and run **`supabase/schema.sql`**.
   - Creates `wfs_profiles`, `wfs_saved_designs`, `wfs_orders`, and `wfs_admin_audit_logs` with **Row Level Security (RLS)** enabled and public `anon` access locked down.
4. Go to **Project Settings → API** and copy:
   - `Project URL` → Vercel env var **`NEXT_PUBLIC_SUPABASE_URL`**
   - `service_role` secret key → Vercel env var **`SUPABASE_SERVICE_ROLE_KEY`** (server-only, never prefix with `NEXT_PUBLIC_`).

## 2. Create Free Resend Account (Invoice Emails)
1. Go to [resend.com](https://resend.com/) → verify your domain (`wingsforshare.com`).
2. Create an API key → Vercel env var **`RESEND_API_KEY`**.
3. Optional: **`RESEND_FROM_EMAIL`** = `WingsForShare <info@wingsforshare.com>`.

## 3. Domain & Admin Security (Vercel → Settings → Environment Variables)
| Variable | Purpose |
| --- | --- |
| `ADMIN_SECRET` | Strong password (12+ chars) protecting `/api/admin/auth`, `/api/orders/verify`, `/api/vault/*`, `/api/email/invoice`, `/api/ai-mockup` |
| `NEXT_PUBLIC_SITE_URL` | Your final custom domain (e.g. `https://pack.yourdomain.com`) — auto-updates `sitemap.xml`, `robots.txt`, canonicals, OG image, JSON-LD |
| `NEXT_PUBLIC_UPI_ID` | Your merchant/business UPI ID when ready (holds current ID until set) |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Optional Google Search Console HTML verification token |
| `OPENAI_API_KEY` | Already configured for owner-only studio photo generation in `/admin` |

## 4. Verify Connection
Open **`/admin` → Overview → Cloud Vault & Server Readiness**:
- **Server Admin Session**: Turns green once you sign in with `ADMIN_SECRET` inside Security (issues an HttpOnly Secure SameSite=Strict cookie).
- **Supabase Cloud Vault**: Turns green as soon as both Supabase env vars are live and redeployed.
- **Invoice Email (Resend)**: Turns green as soon as `RESEND_API_KEY` is live and redeployed.
- Until then, **Download Vault Backup (.JSON)** and **Restore (.JSON)** inside `/admin` let you back up orders & users safely right now with zero data loss.

## API Routes Added
- `GET / POST / DELETE /api/admin/auth` — HttpOnly cookie admin session
- `GET /api/vault/status` — boolean readiness check (zero secret leaks)
- `GET / POST /api/vault/designs` — admin-authenticated cloud saved designs
- `GET / POST /api/vault/orders` — admin-authenticated cloud orders
- `POST /api/email/invoice` — sends branded HTML receipt/invoice email
