"use client";

import { useActionState } from "react";
import { createCategory } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function NewCategoryForm() {
  const [state, formAction, pending] = useActionState(createCategory, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <div>
        <label className="text-xs text-muted">Category name</label>
        <input
          name="name"
          required
          placeholder="e.g. Tubs and Trays"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Adding…" : "Add category"}
      </button>
    </form>
  );
}
