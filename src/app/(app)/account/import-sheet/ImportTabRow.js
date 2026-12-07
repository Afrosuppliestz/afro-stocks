"use client";

import { useActionState } from "react";
import { importSheetTab } from "@/lib/actions";

const initialState = { error: null, ok: false, result: null };

export default function ImportTabRow({ tabName }) {
  const [state, formAction, pending] = useActionState(importSheetTab, initialState);

  return (
    <form action={formAction} className="rounded-xl border border-line bg-white p-3 text-sm">
      <input type="hidden" name="tab_name" value={tabName} />
      <div className="flex items-center justify-between gap-2">
        <p className="font-medium">{tabName}</p>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-muted">
            <input type="checkbox" name="commit" /> Actually import
          </label>
          <button disabled={pending} className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white disabled:opacity-60">
            {pending ? "Running…" : "Run"}
          </button>
        </div>
      </div>

      {state?.error ? <p className="mt-2 text-xs text-bad">{state.error}</p> : null}

      {state?.result ? (
        <div className="mt-2 rounded-lg bg-paper p-2 text-xs text-muted">
          <p className="font-medium">{state.commit ? "Imported:" : "Preview only — nothing saved:"}</p>
          <ul className="ml-4 list-disc">
            <li>New items: {state.result.itemsCreated}</li>
            <li>Already existed: {state.result.itemsAlreadyExisted}</li>
            <li>Rows without a code: {state.result.rowsMissingCode}</li>
            <li>Town stock imported: {state.result.townStockImported}</li>
            <li>Godown stock auto-placed: {state.result.godownStockImportedByWarehouse}</li>
            <li>Godown stock needing manual review: {state.result.godownStockNeedsManualReview}</li>
          </ul>
          {state.result.issues.length > 0 ? (
            <details className="mt-1">
              <summary className="cursor-pointer text-muted">{state.result.issues.length} item(s) need a look</summary>
              <ul className="mt-1 ml-4 list-disc">
                {state.result.issues.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
