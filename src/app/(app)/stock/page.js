import { createClient } from "@/lib/supabaseServer";
import StockInForm from "./StockInForm";
import StockCheckForm from "./StockCheckForm";
import ArchiveForm from "./ArchiveForm";
import StockViewToggle from "./StockViewToggle";
import ActivityRow from "@/components/ActivityRow";

export default async function StockPage({ searchParams }) {
  const { view } = await searchParams;
  const activeView = ["in", "check", "archive"].includes(view) ? view : "in";
  const supabase = await createClient();

  if (activeView === "check") {
    const { data: checkEntries } = await supabase
      .from("stock_ledger")
      .select("id, created_at, qty_delta, bay, note, items(code), warehouses(name), profiles(display_name)")
      .eq("reason", "stock_check")
      .order("created_at", { ascending: false })
      .limit(20);

    const recentChecks = (checkEntries || []).map((e) => ({
      at: e.created_at,
      type: "stock_check",
      badge: "Stock check",
      itemCode: e.items?.code,
      qty: e.qty_delta > 0 ? `+${e.qty_delta}` : `${e.qty_delta}`,
      actor: e.profiles?.display_name,
      detail: `${e.warehouses?.name}${e.bay ? ` – ${e.bay}` : ""}${e.note ? ` · ${e.note}` : ""}`,
    }));

    const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");

    return (
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-sm font-medium">Stock</h1>
          <StockViewToggle view={activeView} />
        </div>

        <StockCheckForm warehouses={warehouses || []} />

        <div className="mt-6">
          <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">Recent corrections</p>
          <div className="flex flex-col gap-1.5">
            {recentChecks.map((entry, i) => (
              <ActivityRow key={i} entry={entry} />
            ))}
            {recentChecks.length === 0 ? (
              <p className="py-6 text-center text-sm text-faint">No corrections logged yet.</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  if (activeView === "archive") {
    const { data: auditEntries } = await supabase
      .from("audit_log")
      .select("id, created_at, detail, profiles(display_name)")
      .eq("action", "items_archived")
      .order("created_at", { ascending: false })
      .limit(20);

    const recentlyArchived = (auditEntries || []).map((a) => ({
      at: a.created_at,
      type: "items_archived",
      badge: "Items archived",
      actor: a.profiles?.display_name,
      detail: a.detail,
    }));

    return (
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-sm font-medium">Stock</h1>
          <StockViewToggle view={activeView} />
        </div>

        <ArchiveForm />

        <div className="mt-6">
          <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">Recently archived</p>
          <div className="flex flex-col gap-1.5">
            {recentlyArchived.map((entry, i) => (
              <ActivityRow key={i} entry={entry} />
            ))}
            {recentlyArchived.length === 0 ? (
              <p className="py-6 text-center text-sm text-faint">Nothing archived yet.</p>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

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
    <div className="mx-auto max-w-4xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-sm font-medium">Stock</h1>
        <StockViewToggle view={activeView} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-medium">Stock in</h2>
          <StockInForm warehouses={warehouses || []} />
        </div>
        <div>
          <h2 className="mb-3 text-sm font-medium">Stock-in log</h2>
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
    </div>
  );
}
