"use client";

import { useActionState, useState } from "react";
import LineItemCart from "@/components/LineItemCart";
import { recordSale } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function SalesForm({ warehouses }) {
  const [state, formAction, pending] = useActionState(recordSale, initialState);
  const [lines, setLines] = useState([]);
  const [handledState, setHandledState] = useState(state);

  if (state !== handledState) {
    setHandledState(state);
    if (state?.ok) setLines([]);
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <LineItemCart lines={lines} setLines={setLines} />

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted">Warehouse sold from</label>
          <select name="warehouse_id" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-sm">
            <option value="">Choose…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted">Bay (optional)</label>
          <input name="bay" placeholder="e.g. L6" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="text-xs text-muted">Customer name</label>
        <input name="customer_name" required className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-good">Sale recorded.</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Recording…" : "Record sale"}
      </button>
    </form>
  );
}
