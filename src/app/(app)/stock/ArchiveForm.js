"use client";

import { useActionState, useState } from "react";
import ItemPicker from "@/components/ItemPicker";
import { archiveItems } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function ArchiveForm() {
  const [state, formAction, pending] = useActionState(archiveItems, initialState);
  const [items, setItems] = useState([]);
  const [handledState, setHandledState] = useState(state);

  if (state !== handledState) {
    setHandledState(state);
    if (state?.ok) setItems([]);
  }

  function addItem(item) {
    setItems((prev) => (prev.some((i) => i.id === item.id) ? prev : [...prev, item]));
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <p className="text-xs text-faint">
        Search for items that are no longer stocked and archive them. Archived items disappear from search, the
        catalog, and new sales/holds/transfers - but every past record involving them stays exactly as it was.
      </p>

      <ItemPicker label="Add item to archive" onSelect={addItem} />

      {items.length > 0 ? (
        <div className="flex flex-col gap-1.5 rounded-lg border border-line bg-paper p-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-md bg-white px-2 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate">
                <span className="font-mono text-xs font-semibold">{item.code}</span>
                <span className="ml-1.5 text-xs text-muted">{item.name}</span>
              </span>
              <span className={`shrink-0 font-mono text-xs ${Number(item.total_stock) > 0 ? "text-bad" : "text-faint"}`}>
                {item.total_stock} in stock
              </span>
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="shrink-0 text-faint hover:text-bad"
                aria-label={`Remove ${item.code}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-faint">No items selected yet.</p>
      )}

      <input type="hidden" name="item_ids" value={JSON.stringify(items.map((i) => i.id))} />

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok ? (
        <p className="text-sm text-good">{state.count} item{state.count === 1 ? "" : "s"} archived.</p>
      ) : null}

      <button
        disabled={pending || items.length === 0}
        className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60"
      >
        {pending ? "Archiving…" : `Archive ${items.length > 0 ? items.length : ""} item${items.length === 1 ? "" : "s"}`.trim()}
      </button>
    </form>
  );
}
