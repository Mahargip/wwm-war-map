# Cloud Deployment Guide (No Terminal Server Needed)

This app is a static Vite + React site that syncs live between you and your friends using **Supabase Realtime** (free tier) + **Vercel** or **Netlify** (free tier). Once deployed, anyone who opens your URL sees and edits the exact same War Map and Roster Sheet immediately.

## 1. Set Up Free Supabase Cloud Sync (2 minutes)
1. Go to https://supabase.com and create a free project.
2. Open **SQL Editor** in your Supabase project, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Copy your two values:
   - **Project Settings → Data API** → **Project URL** (`https://xxxx.supabase.co` — base URL only, without `/rest/v1`)
   - **Project Settings → API Keys** → **Publishable key** (`sb_publishable_...`, or the legacy `anon` key under the Legacy tab)

## 2. Deploy to Vercel (1 minute)
1. Push this folder to a GitHub repo (or drag-and-drop into Netlify Drop).
2. Import the repo into https://vercel.com.
3. Add two **Environment Variables** in Vercel:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase Publishable key (or legacy anon key)
4. Click **Deploy**. *(If you added or changed environment variables after your first deploy, go to **Deployments → ⋯ → Redeploy** so Vite bakes the new values into the build.)*

## 3. Share With Your Friends
- Send them your Vercel URL — everyone lands on the default **`main`** room and edits live together.
- Want separate strategy boards? Change the **Room** box in the top header (e.g., `?room=saturday-gvg`) and click **Share Link**.
- You can also configure or test Supabase credentials directly in the browser via the **Local Sync / Cloud Live** pill in the top-right header without rebuilding!
