import { createClient } from "@/lib/supabaseServer";
import StockInForm from "./StockInForm";

export default async function StockInPage() {
  const supabase = await createClient();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");
  const { data: entries } = await supabase
    .from("stock_ledger")
    .select("id, batch_id, created_at, qty_delta, bay, note, items(code), warehouses(name), profiles(display_name)")
    .eq("reason", "adjustment_in")
    .order("created_at", { ascending: false })
    .limit(100);

  // Group consecutive entries sharing a batch_id (submitted together in one
  // multi-item stock-in) into a single card, same as the Transfer log.
  const batches = [];
  const seenBatchIds = new Map();
  for (const e of entries || []) {
    if (e.batch_id && seenBatchIds.has(e.batch_id)) {
      batches[seenBatchIds.get(e.batch_id)].push(e);
    } else {
      if (e.batch_id) seenBatchIds.set(e.batch_id, batches.length);
      batches.push([e]);
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <div>
        <h1 className="mb-3 text-sm font-medium">Stock in</h1>
        <StockInForm warehouses={warehouses || []} />
      </div>
      <div>
        <h1 className="mb-3 text-sm font-medium">Stock-in log</h1>
        <div className="flex flex-col gap-2">
          {batches.map((batch) => {
            const first = batch[0];
            return (
              <div key={first.id} className="rounded-xl border border-line bg-white p-3 text-sm">
                <div className="flex items-start justify-between">
                  <span className="font-medium">
                    {first.warehouses?.name}
                    {first.bay ? ` – ${first.bay}` : ""}
                    {batch.length > 1 ? (
                      <span className="ml-1.5 font-mono text-xs font-normal text-faint">· {batch.length} items</span>
                    ) : null}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-col gap-1">
                  {batch.map((e) => (
                    <p key={e.id} className="font-mono text-xs">
                      {e.items?.code} +{e.qty_delta}
                    </p>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-faint">
                  Logged by {first.profiles?.display_name}, {new Date(first.created_at).toLocaleDateString()}
                </p>
                {first.note ? <p className="mt-1 text-xs text-muted">{first.note}</p> : null}
              </div>
            );
          })}
          {entries && entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-faint">No stock-in entries logged yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
