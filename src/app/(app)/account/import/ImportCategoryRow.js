"use client";

import { useActionState } from "react";
import { importSheetTab, importCatalogFile } from "@/lib/actions";

const initialState = { error: null, ok: false, result: null };

function ResultSummary({ state }) {
  if (state?.error) return <p className="mt-2 text-xs text-bad">{state.error}</p>;
  if (!state?.result) return null;

  return (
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
  );
}

export default function ImportCategoryRow({ label, slug }) {
  const [sheetState, sheetAction, sheetPending] = useActionState(importSheetTab, initialState);
  const [fileState, fileAction, filePending] = useActionState(importCatalogFile, initialState);

  return (
    <div className="rounded-xl border border-line bg-white p-3 text-sm">
      <p className="mb-2 font-medium">{label}</p>

      <form action={sheetAction} className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
        <input type="hidden" name="tab_name" value={label} />
        <span className="text-xs text-muted">Google Sheet tab &quot;{label}&quot;</span>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-muted">
            <input type="checkbox" name="commit" /> Actually import
          </label>
          <button disabled={sheetPending} className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white disabled:opacity-60">
            {sheetPending ? "Running…" : "Run"}
          </button>
        </div>
      </form>
      <ResultSummary state={sheetState} />

      <form action={fileAction} className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <input type="hidden" name="category_slug" value={slug} />
        <input type="file" name="file" accept=".xlsx,.xls,.csv" required className="max-w-[55%] text-xs" />
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-muted">
            <input type="checkbox" name="commit" /> Actually import
          </label>
          <button disabled={filePending} className="rounded-lg border border-line-strong px-3 py-1.5 text-xs disabled:opacity-60">
            {filePending ? "Uploading…" : "Upload"}
          </button>
        </div>
      </form>
      <ResultSummary state={fileState} />
    </div>
  );
}
