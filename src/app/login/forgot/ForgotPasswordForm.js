"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "./actions";

const initialState = { ok: false, message: null };

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialState);

  if (state?.ok) {
    return <p className="text-center text-sm text-good">{state.message}</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div>
        <label className="text-xs text-muted">Admin email address</label>
        <input
          name="email"
          type="email"
          required
          placeholder="you@example.com"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>
      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}
