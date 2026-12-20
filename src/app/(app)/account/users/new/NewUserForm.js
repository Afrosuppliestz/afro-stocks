"use client";

import { useActionState } from "react";
import { createUserAccount } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function NewUserForm() {
  const [state, formAction, pending] = useActionState(createUserAccount, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <div>
        <label className="text-xs text-muted">Name</label>
        <input
          name="display_name"
          required
          placeholder="e.g. Anwar"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
        <p className="mt-1 text-[11px] text-faint">Their login is created automatically from this name.</p>
      </div>
      <div>
        <label className="text-xs text-muted">Role</label>
        <select name="role" defaultValue="stock_editor" className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-sm">
          <option value="viewer">Viewer</option>
          <option value="stock_editor">Stock Editor</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
      </div>
      <div>
        <label className="text-xs text-muted">Temporary password</label>
        <input
          name="password"
          type="text"
          minLength={8}
          required
          placeholder="At least 8 characters"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-muted">
        <input type="checkbox" name="needs_approval" />
        Needs approval — their sales, holds, and transfers require an admin to approve before taking effect
      </label>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Creating…" : "Create user"}
      </button>
    </form>
  );
}
