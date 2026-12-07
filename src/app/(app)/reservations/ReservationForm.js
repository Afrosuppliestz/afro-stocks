"use client";

import { useActionState, useState } from "react";
import LineItemCart from "@/components/LineItemCart";
import { createReservation } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function ReservationForm() {
  const [state, formAction, pending] = useActionState(createReservation, initialState);
  const [lines, setLines] = useState([]);
  const [handledState, setHandledState] = useState(state);
  const today = new Date().toISOString().slice(0, 10);

  if (state !== handledState) {
    setHandledState(state);
    if (state?.ok) setLines([]);
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <LineItemCart lines={lines} setLines={setLines} />

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-muted">Hold until (required)</label>
          <input name="hold_until" type="date" min={today} required className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="text-xs text-muted">Customer name</label>
          <input name="customer_name" required className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
        </div>
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-good">Reservation created.</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Saving…" : "Create reservation"}
      </button>
    </form>
  );
}
