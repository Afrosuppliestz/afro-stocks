-- Afro Stocks database schema
-- Run this once in the Supabase SQL editor on a fresh project.

create extension if not exists "pgcrypto";

-- ========== Reference tables ==========

create table warehouses (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,        -- 'TOWN', 'N1', 'N2', 'G1', 'G2', 'G3'
  name text not null,
  is_town boolean not null default false,
  active boolean not null default true,
  sort_order int not null default 0
);

create table categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,        -- 'floor-tiles', 'toilets', ...
  name text not null,
  sort_order int not null default 0
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text not null,
  notification_email text,
  phone text,
  role text not null default 'viewer' check (role in ('admin','manager','stock_editor','viewer')),
  active boolean not null default true,
  -- When true, this person's sales/holds/transfers go to an admin for
  -- approval instead of taking effect immediately.
  needs_approval boolean not null default false,
  created_at timestamptz not null default now()
);

-- Auto-create a profile row whenever a new auth user is created.
-- Username/display_name/role are passed in via the sign-up metadata.
create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, display_name, notification_email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'notification_email',
    coalesce(new.raw_user_meta_data->>'role', 'viewer')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- ========== Items ==========

create table items (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  category_id uuid not null references categories(id),
  description text,
  size_cm text,                 -- entered manually, free text e.g. "60 X 60"
  packaging text,                -- e.g. "1.44 sq.m / 4 pcs per box"
  photo_url text,
  attributes jsonb not null default '{}'::jsonb,  -- category-specific fields: brand, type, style...
  low_stock_threshold int,       -- null = never flag this item as low stock
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index items_category_idx on items(category_id);
create index items_search_idx on items using gin (
  to_tsvector('simple', coalesce(code,'') || ' ' || coalesce(name,'') || ' ' || coalesce(description,''))
);
-- Trigram index for true substring ("contains these letters in this order") search
create extension if not exists pg_trgm;
create index items_trgm_idx on items using gin (
  (coalesce(code,'') || ' ' || coalesce(name,'') || ' ' || coalesce(description,'')) gin_trgm_ops
);

-- ========== Stock ledger (single source of truth for physical quantities) ==========

create table stock_ledger (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  warehouse_id uuid not null references warehouses(id),
  bay text,                       -- e.g. 'L6', 'R3', 'RM1', 'U9', null for Town
  qty_delta int not null,         -- positive = stock in, negative = stock out
  reason text not null check (reason in ('opening_balance','sale','transfer_in','transfer_out','adjustment_in','adjustment_out','return_in','stock_check')),
  ref_table text,                 -- 'sales' | 'transfers' | 'returns' | null for manual adjustments
  ref_id uuid,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  batch_id uuid,                   -- groups a multi-item "stock in" submission together
  note text
);

create index stock_ledger_item_idx on stock_ledger(item_id);

-- ========== Sales ==========

create table sales (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  quantity int not null check (quantity > 0),
  customer_name text not null,
  warehouse_id uuid not null references warehouses(id),
  bay text,
  sold_by uuid references profiles(id),
  sold_at timestamptz not null default now(),
  -- Groups several lines submitted together (one multi-item sale) so the UI
  -- can show them as a single card instead of N separate ones.
  batch_id uuid
);

create function handle_sale_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into stock_ledger (item_id, warehouse_id, bay, qty_delta, reason, ref_table, ref_id, created_by)
  values (new.item_id, new.warehouse_id, new.bay, -new.quantity, 'sale', 'sales', new.id, new.sold_by);
  return new;
end;
$$;

create trigger on_sale_insert
  after insert on sales
  for each row execute procedure handle_sale_insert();

-- ========== Returns ==========

create table returns (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references sales(id),
  quantity int not null check (quantity > 0),
  warehouse_id uuid not null references warehouses(id),
  bay text,
  reason text not null check (reason in ('damaged','wrong_item','changed_mind','other')),
  note text,
  returned_by uuid references profiles(id),
  returned_at timestamptz not null default now()
);

create index returns_sale_idx on returns(sale_id);

-- Enforces that returns can't exceed what was actually sold (across one or
-- more partial returns) and moves the returned quantity back into stock,
-- mirroring handle_sale_insert in reverse.
create function handle_return_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  sold_qty int;
  already_returned int;
begin
  select quantity into sold_qty from sales where id = new.sale_id;
  select coalesce(sum(quantity), 0) into already_returned from returns where sale_id = new.sale_id;

  if sold_qty is null then
    raise exception 'Sale not found';
  end if;

  if already_returned + new.quantity > sold_qty then
    raise exception 'Cannot return % units - only % of % sold remain returnable', new.quantity, (sold_qty - already_returned), sold_qty;
  end if;

  insert into stock_ledger (item_id, warehouse_id, bay, qty_delta, reason, ref_table, ref_id, created_by)
  select s.item_id, new.warehouse_id, new.bay, new.quantity, 'return_in', 'returns', new.id, new.returned_by
  from sales s where s.id = new.sale_id;

  return new;
end;
$$;

create trigger on_return_insert
  before insert on returns
  for each row execute procedure handle_return_insert();

-- ========== Reservations ==========

create table reservations (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  quantity int not null check (quantity > 0),
  customer_name text not null,
  warehouse_id uuid references warehouses(id),
  bay text,
  reserved_by uuid references profiles(id),
  reserved_at timestamptz not null default now(),
  hold_until date not null,
  status text not null default 'active' check (status in ('active','released','fulfilled')),
  released_at timestamptz,
  nudge_sent_at timestamptz,
  batch_id uuid
);

create index reservations_item_idx on reservations(item_id);

-- Effective status accounts for hold_until lapsing even if no cron has run yet.
create view reservations_effective as
  select r.*,
    case
      when r.status = 'active' and r.hold_until < current_date then 'expired'
      else r.status
    end as effective_status
  from reservations r;

-- Run on a daily schedule (pg_cron) to formally release lapsed holds.
create function release_expired_reservations()
returns void
language sql
security definer
set search_path = public
as $$
  update reservations
  set status = 'released', released_at = now()
  where status = 'active' and hold_until < current_date;
$$;

-- ========== Warehouse transfers ==========

create table transfers (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items(id),
  quantity int not null check (quantity > 0),
  from_warehouse_id uuid not null references warehouses(id),
  from_bay text,
  to_warehouse_id uuid not null references warehouses(id),
  to_bay text,
  transferred_by uuid references profiles(id),
  transferred_at timestamptz not null default now(),
  note text,
  batch_id uuid
);

create function handle_transfer_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into stock_ledger (item_id, warehouse_id, bay, qty_delta, reason, ref_table, ref_id, created_by)
  values (new.item_id, new.from_warehouse_id, new.from_bay, -new.quantity, 'transfer_out', 'transfers', new.id, new.transferred_by);
  insert into stock_ledger (item_id, warehouse_id, bay, qty_delta, reason, ref_table, ref_id, created_by)
  values (new.item_id, new.to_warehouse_id, new.to_bay, new.quantity, 'transfer_in', 'transfers', new.id, new.transferred_by);
  return new;
end;
$$;

create trigger on_transfer_insert
  after insert on transfers
  for each row execute procedure handle_transfer_insert();

-- ========== Approvals ==========

-- Holds a requested sale/reservation/transfer awaiting approval, for staff
-- flagged needs_approval on their profile. `payload` carries everything
-- needed to actually create the real record(s) once approved - nothing
-- touches stock_ledger until then. Rejected requests have no stock effect.
create table pending_requests (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('sale','reservation','transfer')),
  payload jsonb not null,
  requested_by uuid not null references profiles(id),
  requested_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  decision_note text
);

create index pending_requests_status_idx on pending_requests(status);

-- ========== Notifications ==========

-- In-app notification feed (the bell icon) + source of truth for push
-- notifications: an insert here triggers a push to the recipient's devices.
create table notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references profiles(id),
  type text not null,
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_recipient_idx on notifications(recipient_id, read_at);

-- Web Push subscriptions, one row per browser/device a user has opted in on.
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- ========== Audit log ==========

-- Admin-action audit trail (role changes, activation toggles, category/user
-- creation) - the Activity log only derives from stock-moving tables, so
-- these had no record anywhere.
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  target_type text,
  target_id uuid,
  detail text,
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on audit_log(created_at desc);

-- ========== Rollup views used by the app ==========

create view item_location_balance as
  select item_id, warehouse_id, bay, sum(qty_delta) as quantity
  from stock_ledger
  group by item_id, warehouse_id, bay
  having sum(qty_delta) <> 0;

create view item_totals as
  select
    i.id as item_id,
    coalesce(sum(b.quantity) filter (where w.is_town), 0) as town_stock,
    coalesce(sum(b.quantity) filter (where not w.is_town), 0) as warehouse_stock,
    coalesce(sum(b.quantity), 0) as total_stock,
    coalesce((
      select sum(re.quantity) from reservations_effective re
      where re.item_id = i.id and re.effective_status = 'active'
    ), 0) as reserved_qty
  from items i
  left join item_location_balance b on b.item_id = i.id
  left join warehouses w on w.id = b.warehouse_id
  group by i.id;

create view item_locations_text as
  select item_id, string_agg(w.code || coalesce('-' || bay, ''), ', ' order by w.sort_order, bay) as location_summary
  from item_location_balance b
  join warehouses w on w.id = b.warehouse_id
  group by item_id;

-- ========== Seed data ==========

insert into warehouses (code, name, is_town, sort_order) values
  ('TOWN', 'Town', true, 0),
  ('N1', 'N1', false, 1),
  ('N2', 'N2', false, 2),
  ('G1', 'G1', false, 3),
  ('G2', 'G2', false, 4),
  ('G3', 'G3', false, 5);

insert into categories (slug, name, sort_order) values
  ('floor-tiles', 'Floor Tiles', 0),
  ('wall-tiles', 'Wall Tiles', 1),
  ('toilets', 'Toilets', 2),
  ('wash-basins', 'Wash Basins', 3),
  ('sinks', 'Sinks', 4),
  ('donald-products', 'Donald Products', 5),
  ('kludi-products', 'Kludi Products', 6),
  ('pool-tiles', 'Pool Tiles', 7),
  ('tile-accessories', 'Tile Accessories', 8),
  ('carpet-tiles', 'Carpet Tiles', 9),
  ('step-tiles', 'Step Tiles', 10),
  ('roof-tiles', 'Roof Tiles', 11),
  ('bathroom-accessories', 'Bathroom Accessories', 12),
  ('tubs-and-trays', 'Tubs and Trays', 13);

-- ========== Row Level Security ==========

alter table profiles enable row level security;
alter table items enable row level security;
alter table stock_ledger enable row level security;
alter table sales enable row level security;
alter table returns enable row level security;
alter table reservations enable row level security;
alter table transfers enable row level security;
alter table warehouses enable row level security;
alter table categories enable row level security;
alter table pending_requests enable row level security;
alter table notifications enable row level security;
alter table push_subscriptions enable row level security;
alter table audit_log enable row level security;

-- Manager sits between stock_editor and admin: full day-to-day write access
-- like a stock editor, plus the ability to decide approval requests -
-- but not admin-only things like managing users, warehouses, or categories.
create function is_stock_editor()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('admin','manager','stock_editor') and active
  );
$$;

create function is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and active);
$$;

create function can_approve_requests()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role in ('admin','manager') and active
  );
$$;

-- Everyone signed in can read reference/catalog data.
create policy "read warehouses" on warehouses for select using (auth.uid() is not null);
create policy "read categories" on categories for select using (auth.uid() is not null);
create policy "read items" on items for select using (auth.uid() is not null);
create policy "read ledger" on stock_ledger for select using (auth.uid() is not null);
create policy "read sales" on sales for select using (auth.uid() is not null);
create policy "read returns" on returns for select using (auth.uid() is not null);
create policy "read reservations" on reservations for select using (auth.uid() is not null);
create policy "read transfers" on transfers for select using (auth.uid() is not null);
create policy "read audit_log" on audit_log for select using (auth.uid() is not null);

-- Only Stock Editors / Admin can write.
create policy "write items" on items for all using (is_stock_editor()) with check (is_stock_editor());
create policy "write ledger" on stock_ledger for all using (is_stock_editor()) with check (is_stock_editor());
create policy "write sales" on sales for all using (is_stock_editor()) with check (is_stock_editor());
create policy "write returns" on returns for all using (is_stock_editor()) with check (is_stock_editor());
create policy "write reservations" on reservations for all using (is_stock_editor()) with check (is_stock_editor());
create policy "write transfers" on transfers for all using (is_stock_editor()) with check (is_stock_editor());
create policy "write warehouses" on warehouses for all using (is_admin()) with check (is_admin());
create policy "write categories" on categories for all using (is_admin()) with check (is_admin());

-- Everyone who can edit stock can see the approvals queue (so a stock editor
-- can see their own request's status); only managers/admins can decide one,
-- enforced both here and in app code (requireApprover() before any write).
create policy "read pending_requests" on pending_requests for select using (is_stock_editor());
create policy "insert pending_requests" on pending_requests for insert with check (is_stock_editor());
create policy "decide pending_requests" on pending_requests for update using (can_approve_requests()) with check (can_approve_requests());

-- Notifications: a user only ever sees/manages their own. Rows are inserted
-- by server actions using the service-role client, since the inserting
-- user usually isn't the recipient (e.g. a stock editor's request notifies
-- an admin).
create policy "read own notifications" on notifications for select using (recipient_id = auth.uid());
create policy "update own notifications" on notifications for update using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create policy "manage own push subscriptions" on push_subscriptions for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- Profiles: everyone can read all profiles (needed to show "reserved by" names etc), only admin manages roles.
create policy "read profiles" on profiles for select using (auth.uid() is not null);
create policy "admin manages profiles" on profiles for update using (is_admin()) with check (is_admin());

-- ========== Optional: nightly auto-release of expired reservations ==========
-- Requires the pg_cron extension (free, available on all Supabase tiers).
-- Run once, after enabling pg_cron in Database > Extensions:
--
-- select cron.schedule('release-expired-reservations', '0 2 * * *', $$select release_expired_reservations();$$);

-- ========== Security-invoker views ==========
-- Ensures each view enforces the RLS of the querying user, not the view owner.
alter view item_location_balance set (security_invoker = true);
alter view item_totals set (security_invoker = true);
alter view item_locations_text set (security_invoker = true);
alter view reservations_effective set (security_invoker = true);

-- Convenience view the app queries directly: one row per item with category,
-- rollup stock numbers, and a human-readable location summary all joined in.
create view item_catalog with (security_invoker = true) as
  select
    i.id, i.code, i.name, i.description, i.size_cm, i.packaging, i.photo_url,
    i.attributes, i.active, i.category_id,
    c.name as category_name, c.slug as category_slug,
    coalesce(t.town_stock, 0) as town_stock,
    coalesce(t.warehouse_stock, 0) as warehouse_stock,
    coalesce(t.total_stock, 0) as total_stock,
    coalesce(t.reserved_qty, 0) as reserved_qty,
    l.location_summary,
    i.low_stock_threshold
  from items i
  join categories c on c.id = i.category_id
  left join item_totals t on t.item_id = i.id
  left join item_locations_text l on l.item_id = i.id;

-- ========== Storage bucket for item photos ==========
insert into storage.buckets (id, name, public)
values ('item-photos', 'item-photos', true)
on conflict (id) do nothing;

create policy "anyone signed in can view item photos"
  on storage.objects for select
  using (bucket_id = 'item-photos' and auth.uid() is not null);

create policy "stock editors can upload item photos"
  on storage.objects for insert
  with check (bucket_id = 'item-photos' and is_stock_editor());

create policy "stock editors can update item photos"
  on storage.objects for update
  using (bucket_id = 'item-photos' and is_stock_editor());
