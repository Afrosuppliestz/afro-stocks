"use client";

import { useState } from "react";
import { useActionState } from "react";
import { releaseReservation, fulfillReservation } from "@/lib/actions";

const initialFulfillState = { error: null, ok: false };

export default function ReservationRow({ r, warehouses }) {
  const daysLeft = Math.ceil((new Date(r.hold_until) - new Date()) / (1000 * 60 * 60 * 24));
  const expired = r.effective_status !== "active";
  const [showFulfill, setShowFulfill] = useState(false);
  const [fulfillState, fulfillAction, fulfillPending] = useActionState(fulfillReservation, initialFulfillState);

  return (
    <div className={`rounded-2xl border p-3.5 ${expired ? "border-line bg-paper" : "border-line bg-white"}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={`font-mono text-sm font-semibold ${expired ? "text-faint" : "text-ink"}`}>
            {r.items?.code} ×{r.quantity}
          </p>
          <p className="text-xs text-faint">{r.customer_name} · held until {r.hold_until}</p>
          <p className="text-[11px] text-faint">Reserved by {r.profiles?.display_name}</p>
        </div>
        <span
          className={`whitespace-nowrap rounded-[7px] px-2 py-1 font-mono text-[11px] font-semibold ${
            expired ? "bg-chip text-faint" : "bg-low-bg text-low"
          }`}
        >
          {r.effective_status === "active" ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} left` : r.effective_status}
        </span>
      </div>

      {!expired ? (
        <div className="mt-2.5 flex gap-2 border-t border-line pt-2.5">
          <form action={releaseReservation.bind(null, r.id)}>
            <button className="rounded-[9px] bg-chip-alt border border-line-strong px-3 py-1.5 text-xs font-medium">Release now</button>
          </form>
          <button
            onClick={() => setShowFulfill((v) => !v)}
            className="rounded-[9px] bg-ink px-3 py-1.5 text-xs font-medium text-white"
          >
            {showFulfill ? "Cancel" : "Mark sold"}
          </button>
        </div>
      ) : null}

      {showFulfill ? (
        <form action={fulfillAction} className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
          <input type="hidden" name="reservation_id" value={r.id} />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted">Sold from warehouse</label>
              <select name="warehouse_id" required className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 text-sm">
                <option value="">Choose…</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted">Bay (optional)</label>
              <input name="bay" placeholder="e.g. L6" className="mt-1 w-full rounded-lg border border-line-strong px-2 py-1.5 text-sm" />
            </div>
          </div>
          {fulfillState?.error ? <p className="text-xs text-bad">{fulfillState.error}</p> : null}
          {fulfillState?.ok ? <p className="text-xs text-good">Sale recorded.</p> : null}
          <button disabled={fulfillPending} className="rounded-lg bg-ink py-1.5 text-xs font-medium text-white disabled:opacity-60">
            {fulfillPending ? "Recording…" : "Confirm sale"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
