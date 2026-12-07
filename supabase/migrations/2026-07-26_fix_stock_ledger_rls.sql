-- Fix: stock_ledger had row-level security enabled but no policy allowing
-- writes at all, so every direct insert (opening stock on a new item, and
-- every "Adjust stock -> Apply") was silently blocked by Postgres.
--
-- Run this once in Supabase: Project > SQL Editor > paste > Run.

create policy "write ledger" on stock_ledger
  for all
  using (is_stock_editor())
  with check (is_stock_editor());
