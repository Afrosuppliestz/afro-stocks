-- Adds a "manager" role, between stock_editor and admin: full day-to-day
-- write access like a stock editor, plus the ability to decide approval
-- requests - but not admin-only things like managing users, warehouses,
-- or categories.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

alter table profiles drop constraint profiles_role_check;
alter table profiles add constraint profiles_role_check check (role in ('admin','manager','stock_editor','viewer'));

create or replace function is_stock_editor()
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

drop policy "write pending_requests" on pending_requests;
create policy "insert pending_requests" on pending_requests for insert with check (is_stock_editor());
create policy "decide pending_requests" on pending_requests for update using (can_approve_requests()) with check (can_approve_requests());
