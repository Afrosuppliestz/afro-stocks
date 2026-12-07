# Deploying Afro Stocks

This is a Next.js app (works on phone and desktop, in any browser) backed by a
free Supabase database. No monthly fees at this scale on the free tiers below.
Follow these steps in order.

## 1. Create the database (Supabase)

1. Go to supabase.com and sign up (use your friend's own account/email, not a
   shared one — this makes handover clean from day one).
2. Create a new project. Pick any region close to where the app will be used.
   Save the database password somewhere safe.
3. Once the project is ready, open the **SQL Editor** and paste in the entire
   contents of `supabase/schema.sql` from this project, then run it. This
   creates every table, view, security rule, and the 6 warehouses / 14
   categories.
4. Go to **Project Settings > API**. You'll need three values later:
   - **Project URL**
   - **anon public key**
   - **service_role key** (keep this one secret — never put it in the browser)
5. Go to **Project Settings > API > Auth** and turn off "Confirm email" if you
   want new accounts to work immediately without an email step (optional,
   since usernames use a fake email domain anyway).
6. Optional but recommended: under **Database > Extensions**, enable
   `pg_cron`, then run this once in the SQL Editor so expired reservations
   get formally released every night at 2am:
   ```sql
   select cron.schedule('release-expired-reservations', '0 2 * * *', $$select release_expired_reservations();$$);
   ```

## 2. Create the 5 staff logins

Each person gets a username and password — no real email required, except
optionally for whoever should get reservation-expiry emails.

On your own computer (with Node.js installed), from this project folder:

```bash
npm install
export SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
export AUTH_EMAIL_DOMAIN=afrostocks.local

node scripts/create-user.mjs --username asha --password "ChooseAStrongOne1" \
  --name "Asha K." --role admin --email asha@realaddress.com

node scripts/create-user.mjs --username ben --password "AnotherStrongOne2" \
  --name "Ben O." --role stock_editor

node scripts/create-user.mjs --username cleo --password "Password3" \
  --name "Cleo M." --role viewer
```

Roles: `admin` (one person — full access plus user/warehouse management),
`stock_editor` (the other stock editor), `viewer` (search-only, for the
remaining accounts). Run the command again any time to add or remove staff —
removing someone is just deactivating their profile row in the `profiles`
table from the Supabase Table Editor (set `active` to false).

## 3. Deploy the app (Vercel)

1. Push this project folder to a new GitHub repository (your friend's own
   GitHub account).
2. Go to vercel.com, sign up with your friend's own account, and choose
   **Add New > Project**, then import that GitHub repo.
3. When asked for environment variables, add:
   - `NEXT_PUBLIC_SUPABASE_URL` — the Project URL from step 1
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the anon public key from step 1
   - `AUTH_EMAIL_DOMAIN` — `afrostocks.local` (or anything you like)
4. Click **Deploy**. Vercel gives you a free `.vercel.app` address right away
   — this is your testing link. Log in with one of the accounts you created
   in step 2 and try everything out.

## 4. Point your own domain at it (only once you're ready to go live)

1. In the Vercel project, go to **Settings > Domains** and add your domain or
   subdomain (e.g. `stock.yourdomain.com`).
2. Vercel shows you one or two DNS records to add. Add them wherever your
   domain's DNS is managed (your registrar, or wherever it currently points).
3. Wait a few minutes for DNS to propagate, then the app is live on your own
   domain, still on the free tier.

## Costs at this scale

Vercel's free "Hobby" tier and Supabase's free database tier both cost
nothing and comfortably cover 5 users and one shop's worth of inventory.
Two things worth knowing:
- Vercel's free tier is intended for personal/non-commercial projects, which
  is a grey area for a small business tool — low risk in practice for
  something this size, but worth knowing.
- Supabase's free database pauses itself after 7 days with no activity. If
  that ever happens, log into the Supabase dashboard and click "Restore" —
  takes about a minute, no data is lost.

## What's intentionally left manual

- Adding new stock deliveries is entered by hand by the two Stock Editors —
  there's no invoice-scanning step.
- No barcode/QR scanning.
- Photo upload is built in (Stock Editors can attach a photo when adding or
  editing an item).
