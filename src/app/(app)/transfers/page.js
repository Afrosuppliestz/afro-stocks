import { createClient } from "@/lib/supabaseServer";
import TransferForm from "./TransferForm";

export default async function TransfersPage() {
  const supabase = await createClient();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");
  const { data: transfers } = await supabase
    .from("transfers")
    .select("id, batch_id, transferred_at, quantity, note, items(code), from:warehouses!from_warehouse_id(name), to:warehouses!to_warehouse_id(name), profiles(display_name)")
    .order("transferred_at", { ascending: false })
    .limit(100);

  // Group consecutive transfers sharing a batch_id (submitted together in
  // one multi-item transfer) into a single card.
  const batches = [];
  const seenBatchIds = new Map();
  for (const t of transfers || []) {
    if (t.batch_id && seenBatchIds.has(t.batch_id)) {
      batches[seenBatchIds.get(t.batch_id)].push(t);
    } else {
      if (t.batch_id) seenBatchIds.set(t.batch_id, batches.length);
      batches.push([t]);
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      <div>
        <h1 className="mb-3 text-sm font-medium">Warehouse transfer</h1>
        <TransferForm warehouses={warehouses || []} />
      </div>
      <div>
        <h1 className="mb-3 text-sm font-medium">Transfer log</h1>
        <div className="flex flex-col gap-2">
          {batches.map((batch) => {
            const first = batch[0];
            return (
              <div key={first.id} className="rounded-xl border border-line bg-white p-3 text-sm">
                <div className="flex items-start justify-between">
                  <span className="font-medium">
                    {first.from?.name} → {first.to?.name}
                    {batch.length > 1 ? (
                      <span className="ml-1.5 font-mono text-xs font-normal text-faint">· {batch.length} items</span>
                    ) : null}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-col gap-1">
                  {batch.map((t) => (
                    <p key={t.id} className="font-mono text-xs">
                      {t.items?.code} ×{t.quantity}
                    </p>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-faint">
                  Logged by {first.profiles?.display_name}, {new Date(first.transferred_at).toLocaleDateString()}
                </p>
                {first.note ? <p className="mt-1 text-xs text-muted">{first.note}</p> : null}
              </div>
            );
          })}
          {transfers && transfers.length === 0 ? (
            <p className="py-8 text-center text-sm text-faint">No transfers logged yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
