# Deploying Ay Buna (አይ ቡና) to Vercel

## 1. Environment Variables (required in Vercel Project Settings)

Go to **Vercel → Project → Settings → Environment Variables** and add:

| Variable | Example / Notes | Required |
| --- | --- | --- |
| `ADMIN_EMAIL` | `owner@aybuna.com` | Yes (Admin login) |
| `ADMIN_PASSWORD` | Strong unique password (12+ chars) | Yes (Admin login) |
| `SESSION_SECRET` | Random 32+ byte secret (see command below) | Yes (Cookie signing) |
| `DATABASE_URL` | Neon / Supabase / Vercel Postgres URL | Recommended for persistent data |
| `CHAPA_SECRET_KEY` | Chapa **test** or live secret key | Optional (uses safe local test checkout when unset) |
| `CHAPA_WEBHOOK_SECRET` | Chapa webhook signing secret | Optional (recommended with live Chapa) |

Generate a strong `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Note on Demo Mode without `DATABASE_URL`:**  
> On Vercel, the app runs safely using `/tmp/aybuna-data/aybuna.json` + in-memory cache so it **never crashes** during demos. Because serverless functions are ephemeral, attach a managed Postgres database (`DATABASE_URL`) and run `schema.sql` before taking real customer orders.

---

## 2. Deploy via Vercel CLI (Fastest)

```bash
npm install
npx vercel login
npx vercel --prod
```

When prompted:
- Framework: **Next.js** (auto-detected via `vercel.json`)
- Region: **`fra1` (Frankfurt)** — lowest latency to Addis Ababa / East Africa

---

## 3. Deploy via GitHub (Recommended for Teams)

1. Push this repo to GitHub (`.data/`, `.env.local`, `.next/`, `.vercel/` are already gitignored).
2. Open [vercel.com/new](https://vercel.com/new) and import your repository.
3. Add the environment variables above.
4. Click **Deploy**.

---

## 4. Database Setup (When Ready for Real Orders)

1. Provision a PostgreSQL database (Vercel Postgres, [Neon](https://neon.tech), or [Supabase](https://supabase.com)).
2. Run [`schema.sql`](./schema.sql) once in the SQL editor.
3. Add `DATABASE_URL` in Vercel Environment Variables and redeploy.

## 5. Telebirr / Chapa Webhook Setup

Once you add `CHAPA_SECRET_KEY` and `CHAPA_WEBHOOK_SECRET`:
- Set your Chapa webhook URL to:  
  `https://<your-domain>.vercel.app/api/payments/chapa/webhook`
- Always test with **Chapa Test Keys** first before going live.
