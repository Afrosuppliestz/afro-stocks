"use client";

import { useActionState } from "react";
import { adjustStock } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function StockAdjustForm({ itemId, warehouses }) {
  const [state, formAction, pending] = useActionState(adjustStock, initialState);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="item_id" value={itemId} />
      <div>
        <label className="text-xs text-muted">Quantity</label>
        <input
          name="quantity"
          type="number"
          min="1"
          required
          className="mt-1 w-24 rounded-lg border border-line-strong px-2 py-1.5 font-mono text-sm"
        />
      </div>
      <div>
        <label className="text-xs text-muted">Direction</label>
        <select name="direction" className="mt-1 rounded-lg border border-line-strong px-2 py-1.5 text-sm">
          <option value="in">Stock in</option>
          <option value="out">Stock out</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-muted">Warehouse</label>
        <select name="warehouse_id" required className="mt-1 rounded-lg border border-line-strong px-2 py-1.5 text-sm">
          <option value="">Choose…</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>{w.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="text-xs text-muted">Bay</label>
        <input name="bay" placeholder="e.g. L6" className="mt-1 w-24 rounded-lg border border-line-strong px-2 py-1.5 text-sm" />
      </div>
      <button disabled={pending} className="rounded-lg bg-ink px-3 py-2 text-sm text-white">
        {pending ? "Saving…" : "Apply"}
      </button>
      {state?.error ? <p className="w-full text-xs text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="w-full text-xs text-good">Stock updated.</p> : null}
    </form>
  );
}
