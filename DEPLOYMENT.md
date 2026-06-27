# Deployment Guide — Cashew FOS

## 1. Supabase
1. Create a Supabase project.
2. In SQL Editor, run the migrations in `supabase/migrations` in numeric order:
   `0001_schema.sql`, `0001b_schema_rest.sql`, then `0002` → `0011`.
   > Note: `0001b_schema_rest.sql` contains the canonical full table set
   > (products, warehouses, AR, AP, inventory lots/movements, reminders, diary,
   > notes, attachments, reports, sync/audit/outbox), all indexes, RLS policies
   > (ENABLE + FORCE) and triggers (journal balance, AR/AP recompute,
   > stock-non-negative, audit). Expand it from the architecture doc before first run.
3. Authentication > Providers: enable Email and Google. Set redirect URL to
   `https://YOUR_DOMAIN/auth/callback`.
4. Copy URL, anon key, service role key into env.

## 2. Firebase Cloud Messaging
1. Create a Firebase project, add a Web app.
2. Cloud Messaging > generate a VAPID key.
3. Service account > generate a private key (for `firebase-admin`).
4. Fill `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_*` env vars.
5. Edit `public/firebase-messaging-sw.js` with your web config values.

## 3. Environment
`cp .env.example .env.local` and fill every value. Set `CRON_SECRET` to a random string.

## 4. Run
```
npm install
npm run db:types   # generates real src/types/database.types.ts
npm run dev        # http://localhost:3000
```

## 5. Deploy (Vercel)
- Import the repo, set the same env vars.
- `vercel.json` schedules the reminder scan (daily 06:00) and dispatch (every 15 min).
  Add `CRON_SECRET` as the Authorization bearer for cron requests (Vercel Cron protected
  by the secret check in the route handlers).
- Add `public/icons/*` PNG icons (192, 512, maskable-512) for full PWA install.

## Architecture recap
Validation (Zod) -> Service (RBAC + business rules) -> Repository / RPC -> Supabase (RLS).
Financial integrity (double-entry balance, atomic posting, reversals, non-negative stock,
idempotent offline sync) is enforced in Postgres functions + triggers.
