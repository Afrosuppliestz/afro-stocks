"use client";

import { useActionState } from "react";
import { updateNotificationEmail } from "@/lib/actions";

const initialState = { error: null, ok: false };

export default function NotificationEmailForm({ currentEmail }) {
  const [state, formAction, pending] = useActionState(updateNotificationEmail, initialState);

  return (
    <form action={formAction} className="mb-4 flex flex-col gap-3 rounded-xl border border-line bg-white p-4">
      <div>
        <label className="text-xs text-muted">Email address</label>
        <input
          name="notification_email"
          type="email"
          defaultValue={currentEmail || ""}
          placeholder="you@example.com"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        />
      </div>

      {state?.error ? <p className="text-sm text-bad">{state.error}</p> : null}
      {state?.ok ? <p className="text-sm text-good">Email updated.</p> : null}

      <button disabled={pending} className="w-full rounded-lg bg-ink py-2 text-sm text-white disabled:opacity-60">
        {pending ? "Saving…" : "Update email"}
      </button>
    </form>
  );
}
