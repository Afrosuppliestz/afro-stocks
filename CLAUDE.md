# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Afro Stocks (cloned from Project Shida) is a small-business inventory/stock management app for a tile
and bathroom-fixtures retailer with a town showroom and multiple warehouses
("godowns"). It's a Next.js (App Router) frontend backed entirely by
Supabase (Postgres + Auth + Storage). Built for ~5 staff users with three
roles: `admin`, `stock_editor`, `viewer`.

## Commands

```bash
npm run dev      # start dev server (localhost:3000)
npm run build    # production build
npm run start    # run a production build
npm run lint     # eslint (flat config, eslint-config-next/core-web-vitals)
```

There is no test suite in this repo. Always run `npm run build` and
`npm run lint` yourself before considering any change finished — don't rely
solely on the Stop hook to catch failures. A Stop hook
(`.claude/hooks/check-build-lint.sh`) also runs `npm run build && npm run lint`
automatically before Claude Code finishes a turn and blocks completion if
either fails — keep changes buildable and lint-clean rather than trying to
work around it.

To create a staff login locally (requires `SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_URL`, `AUTH_EMAIL_DOMAIN` env vars):
```bash
node scripts/create-user.mjs --username asha --password "..." --name "Asha K." --role admin
```

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase client, used everywhere (browser, server, middleware).
- `SUPABASE_SERVICE_ROLE_KEY` — service-role key, server-only, bypasses RLS. Only ever read in `src/lib/supabaseAdmin.js`. Never expose to the browser.
- `AUTH_EMAIL_DOMAIN` — staff "log in with username" is implemented by mapping `username` → `username@<domain>` synthetic emails for Supabase Auth (see `usernameToEmail` in `src/lib/auth.js`). Defaults to `afrostocks.local`.
- `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, `GOOGLE_SHEET_ID` — used only by the Google Sheet side of the catalog import feature (Account > Import data). The same page also accepts uploaded `.xlsx`/`.xls`/`.csv` files per category, which don't need these env vars.

## Architecture

### Database is the source of truth for business logic

Almost all invariants live in `supabase/schema.sql` (run once against a
fresh Supabase project), not in application code:

- **`stock_ledger`** is an append-only ledger of quantity deltas
  (`qty_delta`, signed) per `item_id`/`warehouse_id`/`bay`. Current stock is
  never stored directly — it's always derived by summing the ledger. Never
  write code that mutates a "quantity" column; insert a ledger row instead.
- Inserting into `sales` or `transfers` fires a Postgres trigger
  (`handle_sale_insert`, `handle_transfer_insert`) that writes the
  corresponding `stock_ledger` rows automatically. App code just inserts the
  `sales`/`transfers` row and the stock effect follows.
- Rollup views (`item_location_balance`, `item_totals`,
  `item_locations_text`, and the combined `item_catalog` view the app
  queries directly) are all `security_invoker = true`, so they enforce the
  querying user's RLS, not the view owner's.
- Reservations ("holds") have a `status` column but effective expiry is
  computed live via the `reservations_effective` view (`hold_until <
  current_date` → `expired`), independent of whether the daily `pg_cron`
  job (`release_expired_reservations`) has run yet. Check both when
  reasoning about reservation state.
- Row Level Security is enforced in Postgres, not just in the app: `viewer`
  role can read everything but write nothing; `stock_editor`/`admin` can
  write items/ledger/sales/reservations/transfers; only `admin` can write
  warehouses/categories or manage other users' roles/active status. Helper
  functions `is_stock_editor()`/`is_admin()` (both `security definer`)
  back the policies.
- Ad-hoc fixes to the schema after initial creation live as numbered files
  under `supabase/migrations/` (not auto-applied — run manually in the
  Supabase SQL editor). Check there for schema drift before assuming
  `schema.sql` alone is current.

### Auth model

- No real user signup — an admin creates accounts (`createUserAccount` in
  `src/lib/actions.js`) via the Supabase Admin API using synthetic emails
  (`usernameToEmail`). A Postgres trigger (`handle_new_user`) auto-creates
  the matching `profiles` row from signup metadata.
- `src/proxy.js` (Next.js 16 renamed `middleware.js` → `proxy.js`; same
  role/config shape) refreshes the Supabase session cookie on every request
  and redirects unauthenticated users to `/login`.
- Session → role checks happen at the Server Component / Server Action
  layer via `src/lib/auth.js` (`requireProfile`, `canEdit`, `isAdmin`), not
  in the middleware — the middleware only checks "is there a session".
- Deactivating a user (`setUserActive`) both flips `profiles.active` and
  bans them at the Supabase Auth level (`ban_duration`), so it's a real
  lockout, not just an app-level permission change.

### Server Actions are the only write path

`src/lib/actions.js` is one large `"use server"` file containing every
mutation in the app (items, stock adjustments, sales, reservations,
transfers, returns, categories, users, the Google Sheet import). There is
no separate API layer for writes — Server Components/Client Components call
these actions directly. Conventions used throughout:

- Every action starts with `requireEditor()` or `requireAdmin()` (both
  throw on failure) before touching data.
- Actions follow the `(prevState, formData) => { error }|{ ok: true }|redirect`
  shape for use with `useActionState`/`<form action={...}>`; a few
  (`createItem`, `archiveItem`, `releaseReservation`, etc.) instead take
  positional args and are called directly.
- `unstable_rethrow(err)` is called in every catch block before returning a
  friendly error — this lets Next.js's internal redirect/navigation
  "errors" pass through instead of being swallowed as user-facing error
  messages.
- Multi-line submissions (sales, reservations, transfers) are built client
  side by `LineItemCart` as a single JSON `lines` field on the form, then
  parsed server-side by the shared `parseLines` helper and tagged with a
  shared `batch_id` so a multi-item transaction can be grouped/displayed
  together.
- The only read API route is `src/app/api/items/search/route.js` (used by
  the client-side `SearchBar`/`ItemPicker` autocomplete); everything else
  reads data directly in Server Components via `src/lib/supabaseServer.js`.

### Supabase client variants — use the right one

- `src/lib/supabaseServer.js` — `createClient()` (async), cookie-based,
  respects RLS. Use in Server Components and Server Actions.
- `src/lib/supabaseClient.js` — `createClient()`, browser client, respects
  RLS. Use in Client Components (`"use client"`).
- `src/lib/supabaseAdmin.js` — `createAdminClient()`, service-role key,
  **bypasses RLS**. Only used for admin user-management operations (create
  user, reset password, ban/unban) and the Google Sheet import. Never call
  from a Client Component; never let this key reach the browser.
- `src/proxy.js` builds its own inline `createServerClient` (can't import
  the `next/headers`-based helper in the edge middleware runtime).

### Routing / structure

- `src/app/(app)/` — the authenticated app, wrapped by
  `src/app/(app)/layout.js` which calls `requireProfile()` and renders
  `NavShell`. Route groups roughly map to one feature each: `categories`
  (catalog, nested by category slug and item), `sales`, `reservations`,
  `transfers`, `reports/*` (low-stock, sales, returns, stock-on-hold,
  warehouse-stock), `account/*` (profile, users, activity log, catalog
  import from a Google Sheet tab or an uploaded file).
- `src/app/login/` — outside the `(app)` group, no auth required.
- `src/components/` — shared UI (forms, cards, the search bar/item picker,
  the PWA service-worker registration, export-to-Excel buttons via `xlsx`).
- The app is a installable PWA (`public/manifest.json`, `public/sw.js`,
  `RegisterSW.js`).

### Warehouses, bays, and stock queries

Warehouses are fixed reference data seeded in `schema.sql`: `TOWN` (the
showroom, `is_town = true`) plus godowns `N1/N2/G1/G2/G3`. `bay` is a free-text
sub-location within a warehouse (e.g. `L6`, `R3`) and is nullable/unused for
Town. Most stock-affecting actions (sale, transfer, adjustment) require
picking a specific warehouse (+ optional bay); reservations deliberately
don't pin a warehouse at creation time — that's chosen later when the hold
is fulfilled, since the same item may exist in multiple locations by then.
