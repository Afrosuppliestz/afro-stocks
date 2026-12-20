-- Adds: per-user "needs approval" flag + a pending-requests queue, the
-- notifications table backing the bell icon and push notifications, Web
-- Push subscriptions, and an audit log for admin actions the Activity log
-- doesn't otherwise capture.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

alter table profiles add column needs_approval boolean not null default false;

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

alter table pending_requests enable row level security;
create policy "read pending_requests" on pending_requests for select using (is_stock_editor());
create policy "write pending_requests" on pending_requests for all using (is_stock_editor()) with check (is_stock_editor());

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

alter table notifications enable row level security;
create policy "read own notifications" on notifications for select using (recipient_id = auth.uid());
create policy "update own notifications" on notifications for update using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

alter table push_subscriptions enable row level security;
create policy "manage own push subscriptions" on push_subscriptions for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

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

alter table audit_log enable row level security;
create policy "read audit_log" on audit_log for select using (auth.uid() is not null);
