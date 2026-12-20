"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import LineItemCart from "@/components/LineItemCart";
import { createTransfer } from "@/lib/actions";

const initialState = { error: null, ok: false };

function prefillFromSearchParams(searchParams) {
  const raw = searchParams.get("prefill");
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((l) => l.itemId && l.quantity > 0);
  } catch {
    return [];
  }
}

export default function TransferForm({ warehouses }) {
  const searchParams = useSearchParams();
  const [state, formAction, pending] = useActionState(createTransfer, initialState);
  const [lines, setLines] = useState(() => prefillFromSearchParams(searchParams));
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
          <label className="text-xs text-muted">From</label>
          <select name="from_warehouse_id" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-sm">
            <option value="">Choose…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
          <input name="from_bay" placeholder="Bay (optional)" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted">To</label>
          <select name="to_warehouse_id" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-sm">
            <option value="">Choose…</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
          <input name="to_bay" placeholder="Bay (optional)" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
      </div>
      <div>
        <label className="text-xs text-muted">Note (optional)</label>
        <input name="note" className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-good">Transfer logged.</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Logging…" : "Log transfer"}
      </button>
    </form>
  );
}
