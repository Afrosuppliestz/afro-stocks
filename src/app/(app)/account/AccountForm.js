"use client";

import { useActionState } from "react";
import { updatePassword } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function AccountForm() {
  const [state, formAction, pending] = useActionState(updatePassword, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <div>
        <label className="text-xs text-muted">New password</label>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="text-xs text-muted">Confirm new password</label>
        <input
          name="confirm_password"
          type="password"
          required
          minLength={8}
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-good">Password updated.</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Saving…" : "Update password"}
      </button>
    </form>
  );
}