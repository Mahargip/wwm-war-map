# Cloud Deployment Guide (No Terminal Server Needed)

This app is a static Vite + React site that syncs live between you and your friends using **Supabase Realtime** (free tier) + **Vercel** (free tier). Once deployed, anyone who opens your URL lands on the **Guide** and shares the exact same **War Map**, **Roster Sheet**, and **Guide Bulletin**.

## 1. Set Up Free Supabase Cloud Sync
1. Go to https://supabase.com and create a free project.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Copy your two public values:
   - **Project Settings → Data API** → **Project URL** (`https://xxxx.supabase.co` — base URL only)
   - **Project Settings → API Keys** → **Publishable key** (`sb_publishable_...`, or legacy `anon` key)

> Never use the Supabase **Secret key** or **`service_role`** key in frontend code or Vercel env vars.

## 2. Deploy to Vercel
1. Import `Mahargip/wwm-war-map` into https://vercel.com.
2. Add two **Environment Variables**:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase Publishable key
3. Click **Deploy** (or **Deployments → ⋯ → Redeploy** after updating env vars).

## 3. Security & Anti-DDoS Protections Included
- **HTTP Security Headers (`vercel.json`):** Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS`.
- **Database Anti-Abuse (`supabase/schema.sql`):**
  - Enforces strict `room_id` format (`^[a-z0-9][a-z0-9_-]{0,47}$`).
  - Caps each room state at **1 MB** to prevent storage/egress flooding.
  - Caps total rooms at **50** to prevent room-spam DoS.
  - Revokes `DELETE` and `TRUNCATE` privileges from `anon` / `authenticated`.
- **Client Hardening:**
  - Removed vulnerable `xlsx` package (`npm audit`: **0 vulnerabilities**); uses `read-excel-file` + `write-excel-file` with 2 MB / 200-row caps.
  - Strictly validates synced arrays, string lengths, and custom map data URLs (blocks SVG/XSS injection).
  - Read-only `Cloud Live` status pill; cloud credentials come strictly from build-time env vars.
- **Optional Extra Layer (Vercel Dashboard):** Under **Firewall**, you can enable **Attack Challenge Mode** anytime during heavy traffic or suspected bot attacks, and add rate-limiting rules for free on your Vercel project.
