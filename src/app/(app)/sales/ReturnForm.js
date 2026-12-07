"use client";

import { useActionState } from "react";
import { createReturn } from "@/lib/actions";

const initialState = { error: null, ok: false };

const REASONS = [
  { value: "damaged", label: "Damaged" },
  { value: "wrong_item", label: "Wrong item" },
  { value: "changed_mind", label: "Customer changed mind" },
  { value: "other", label: "Other" },
];

export default function ReturnForm({ saleId, warehouses, maxQuantity }) {
  const [state, formAction, pending] = useActionState(createReturn, initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
      <input type="hidden" name="sale_id" value={saleId} />
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted">Quantity</label>
          <input
            name="quantity"
            type="number"
            min="1"
            max={maxQuantity}
            required
            className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 font-mono text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-muted">Warehouse</label>
          <select name="warehouse_id" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 text-sm">
            <option value="">Choose…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs text-muted">Bay (optional)</label>
        <input name="bay" placeholder="e.g. L6" className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 text-sm" />
      </div>

      <div>
        <label className="text-xs text-muted">Reason</label>
        <select name="reason" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 text-sm">
          <option value="">Choose…</option>
          {REASONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-muted">Note (optional)</label>
        <input name="note" className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 text-sm" />
      </div>

      {state?.error ? <p className="text-xs text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-xs text-good">Return recorded and stock updated.</p> : null}

      <button disabled={pending} className="rounded-lg bg-ink py-1.5 text-xs font-medium text-white disabled:opacity-60">
        {pending ? "Recording…" : "Record return"}
      </button>
    </form>
  );
}
