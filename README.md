# Cashew FOS — Financial Operating System

Enterprise-grade personal & business financial operating system for wholesale cashew trading.

## Stack
- Next.js 15 (App Router, RSC) + TypeScript
- Tailwind CSS + Shadcn UI
- Supabase (PostgreSQL, Auth, RLS)
- Firebase Cloud Messaging (push)
- PWA (offline-first, installable)

## Modules
Personal income/expense, monthly budgeting + progress meters, customers & receivables,
suppliers & payables, lot/grade cashew inventory, double-entry ledger, smart reminders
engine with push, daily diary, notes, reports (P&L, AR/AP aging, inventory valuation,
cash flow, GST), dashboard, net worth, multi-currency, global search, activity log, export.

## Quick start
See `DEPLOYMENT.md` for full setup. In short:
1. Run SQL in `supabase/migrations` (0001 -> 0011) on your Supabase project.
2. `cp .env.example .env.local` and fill in keys.
3. `npm install && npm run db:types && npm run dev`

## Project structure
- `supabase/migrations` — full schema, RLS, triggers, atomic posting & report RPCs
- `src/app` — routes (auth, app shell, pages, API/cron handlers)
- `src/features/*` — feature modules (services, repositories, schemas, components, actions)
- `src/lib` — supabase clients, auth/RBAC, errors, offline queue, FCM
- `src/components` — shared UI and layout
- `public` — manifest + service workers (PWA + FCM)

## Download as ZIP
GitLab > Code > **Download source code > zip**.
