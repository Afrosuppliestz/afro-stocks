-- Adds a 'stock_check' stock_ledger reason for physical stocktake
-- corrections, distinct from a manual adjustment or a deliberate stock-in -
-- it's the system reconciling to what someone actually counted on the shelf.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

alter table stock_ledger drop constraint stock_ledger_reason_check;
alter table stock_ledger add constraint stock_ledger_reason_check
  check (reason in ('opening_balance','sale','transfer_in','transfer_out','adjustment_in','adjustment_out','return_in','stock_check'));
