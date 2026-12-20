"use client";

import { useActionState, useEffect, useState } from "react";
import ItemPicker from "@/components/ItemPicker";
import { recordStockCheck } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function StockCheckForm({ warehouses }) {
  const [state, formAction, pending] = useActionState(recordStockCheck, initialState);
  const [item, setItem] = useState(null);
  const [warehouseId, setWarehouseId] = useState("");
  const [bay, setBay] = useState("");
  const [systemQty, setSystemQty] = useState(null);
  const [loadingQty, setLoadingQty] = useState(false);
  const [handledState, setHandledState] = useState(state);

  if (state !== handledState) {
    setHandledState(state);
    if (state?.ok) {
      setItem(null);
      setWarehouseId("");
      setBay("");
      setSystemQty(null);
    }
  }

  useEffect(() => {
    // Nothing to look up yet - the "System shows…" line below is only
    // rendered once both are set, so a stale systemQty value here is never
    // actually shown; no need to reset it.
    if (!item || !warehouseId) return;

    let cancelled = false;
    // Deferred via setTimeout rather than called directly, so this effect's
    // setState calls don't happen synchronously within the effect body.
    const timer = setTimeout(async () => {
      setLoadingQty(true);
      const params = new URLSearchParams({ item_id: item.id, warehouse_id: warehouseId });
      if (bay) params.set("bay", bay);
      try {
        const res = await fetch(`/api/items/balance?${params}`);
        const data = await res.json();
        if (!cancelled) setSystemQty(data.quantity ?? 0);
      } catch {
        if (!cancelled) setSystemQty(null);
      } finally {
        if (!cancelled) setLoadingQty(false);
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [item, warehouseId, bay]);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <p className="text-xs text-faint">
        Count an item at a specific location and compare it to what the system shows. If they don&apos;t match, a
        correcting stock entry is logged automatically - tagged as a stock check, not a regular stock-in/out.
      </p>

      <ItemPicker label="Item" onSelect={setItem} clearOnSelect={false} />

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted">Warehouse</label>
          <select
            name="warehouse_id"
            required
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-sm"
          >
            <option value="">Choose…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted">Bay (optional)</label>
          <input
            name="bay"
            value={bay}
            onChange={(e) => setBay(e.target.value)}
            placeholder="e.g. L6"
            className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
          />
        </div>
      </div>

      {item && warehouseId ? (
        <p className="text-xs text-muted">
          System shows <span className="font-mono font-semibold text-ink">{loadingQty ? "…" : systemQty}</span> at
          this location.
        </p>
      ) : null}

      <div>
        <label className="text-xs text-muted">Counted quantity</label>
        <input
          name="counted_quantity"
          type="number"
          min="0"
          required
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 font-mono text-sm"
        />
      </div>

      <div>
        <label className="text-xs text-muted">Note (optional)</label>
        <input name="note" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok && state.matched ? <p className="text-sm text-good">Matches - no correction needed.</p> : null}
      {state?.ok && !state.matched ? (
        <p className="text-sm text-good">
          Logged a correction of {state.delta > 0 ? `+${state.delta}` : state.delta} (system showed {state.systemQty},
          you counted {state.countedQty}).
        </p>
      ) : null}

      <button disabled={pending || !item} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Checking…" : "Submit count"}
      </button>
    </form>
  );
}
