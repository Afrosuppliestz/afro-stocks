-- Fixes schema drift: the original database had these added as untracked,
-- ad-hoc changes never captured in schema.sql or a migration file, so a
-- fresh project built from schema.sql alone was missing all three - meaning
-- adding/editing items, recording sales/reservations/transfers, viewing the
-- sales list, and the low-stock report all errored out.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

alter table items add column low_stock_threshold int;

alter table sales add column batch_id uuid;
alter table reservations add column batch_id uuid;
alter table transfers add column batch_id uuid;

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

alter table stock_ledger drop constraint stock_ledger_reason_check;
alter table stock_ledger add constraint stock_ledger_reason_check
  check (reason in ('opening_balance','sale','transfer_in','transfer_out','adjustment_in','adjustment_out','return_in'));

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

alter table returns enable row level security;
create policy "read returns" on returns for select using (auth.uid() is not null);
create policy "write returns" on returns for all using (is_stock_editor()) with check (is_stock_editor());

create or replace view item_catalog with (security_invoker = true) as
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
