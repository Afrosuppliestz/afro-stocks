"use client";

import { useState } from "react";
import { useActionState } from "react";
import { decidePendingRequest } from "@/lib/actions";

const initialState = { error: null, ok: false };

const TYPE_LABEL = { sale: "Sale", reservation: "Hold", transfer: "Transfer" };

function LineList({ lines, itemById }) {
  return (
    <ul className="mt-1 flex flex-col gap-0.5">
      {(lines || []).map((line, i) => {
        const item = itemById[line.item_id];
        return (
          <li key={i} className="font-mono text-sm text-ink">
            {item ? `${item.code} — ${item.name}` : line.item_id} ×{line.quantity}
          </li>
        );
      })}
    </ul>
  );
}

function RequestDetails({ request, warehouseNameById, itemById }) {
  const { type, payload } = request;

  if (type === "sale") {
    return (
      <>
        <p className="text-xs text-faint">
          {payload.customer_name} · from {warehouseNameById[payload.warehouse_id] || "—"}
          {payload.bay ? ` (${payload.bay})` : ""}
        </p>
        <LineList lines={payload.lines} itemById={itemById} />
      </>
    );
  }

  if (type === "reservation") {
    return (
      <>
        <p className="text-xs text-faint">{payload.customer_name} · held until {payload.hold_until}</p>
        <LineList lines={payload.lines} itemById={itemById} />
      </>
    );
  }

  if (type === "transfer") {
    return (
      <>
        <p className="text-xs text-faint">
          {warehouseNameById[payload.from_warehouse_id] || "—"}
          {payload.from_bay ? ` (${payload.from_bay})` : ""} → {warehouseNameById[payload.to_warehouse_id] || "—"}
          {payload.to_bay ? ` (${payload.to_bay})` : ""}
        </p>
        {payload.note ? <p className="text-[11px] text-faint">{payload.note}</p> : null}
        <LineList lines={payload.lines} itemById={itemById} />
      </>
    );
  }

  return null;
}

export default function ApprovalCard({ request, requesterName, warehouseNameById, itemById }) {
  const [note, setNote] = useState("");
  const [state, formAction, pending] = useActionState(decidePendingRequest, initialState);

  return (
    <div className="rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink">{TYPE_LABEL[request.type] || request.type}</p>
          <p className="text-[11px] text-faint">
            Requested by {requesterName} · {new Date(request.requested_at).toLocaleString()}
          </p>
        </div>
      </div>

      <div className="mt-2 border-t border-line pt-2">
        <RequestDetails request={request} warehouseNameById={warehouseNameById} itemById={itemById} />
      </div>

      <form action={formAction} className="mt-3 flex flex-col gap-2 border-t border-line pt-3">
        <input type="hidden" name="request_id" value={request.id} />
        <input
          name="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional, shown to the requester)"
          className="rounded-lg border border-line-strong px-2 py-1.5 text-xs"
        />
        {state?.error ? <p className="text-xs text-bad">{state.error}</p> : null}
        <div className="flex gap-2">
          <button
            name="decision"
            value="rejected"
            disabled={pending}
            className="flex-1 rounded-[9px] border border-line-strong bg-chip-alt px-3 py-1.5 text-xs font-medium disabled:opacity-60"
          >
            {pending ? "Working…" : "Reject"}
          </button>
          <button
            name="decision"
            value="approved"
            disabled={pending}
            className="flex-1 rounded-[9px] bg-ink px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
          >
            {pending ? "Working…" : "Approve"}
          </button>
        </div>
      </form>
    </div>
  );
}
