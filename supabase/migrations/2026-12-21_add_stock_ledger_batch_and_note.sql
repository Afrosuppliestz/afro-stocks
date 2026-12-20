-- Lets a multi-item "Stock in" submission be grouped into one batch in the
-- log (same pattern as sales/reservations/transfers), and lets staff leave
-- a short note (e.g. supplier/invoice reference) on a stock-in entry.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

alter table stock_ledger add column batch_id uuid;
alter table stock_ledger add column note text;
