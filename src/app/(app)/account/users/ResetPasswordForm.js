"use client";

import { useActionState } from "react";
import { resetUserPassword } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function ResetPasswordForm({ userId }) {
  const [state, formAction, pending] = useActionState(resetUserPassword, initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2 border-t border-neutral-100 pt-3">
      <input type="hidden" name="user_id" value={userId} />
      <label className="text-xs text-muted">New password (share it with them securely)</label>
      <div className="flex gap-2">
        <input
          name="password"
          type="text"
          minLength={8}
          required
          placeholder="At least 8 characters"
          className="flex-1 rounded-lg border border-line-strong px-2 py-1.5 text-xs"
        />
        <button disabled={pending} className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white disabled:opacity-60">
          {pending ? "Saving…" : "Set"}
        </button>
      </div>
      {state?.error ? <p className="text-xs text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-xs text-good">Password updated.</p> : null}
    </form>
  );
}
