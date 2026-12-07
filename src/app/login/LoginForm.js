"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "./actions";

const initialState = { error: null };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div>
        <label className="text-xs text-muted">Username</label>
        <input
          name="username"
          autoComplete="username"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
          required
        />
      </div>
      <div>
        <label className="text-xs text-muted">Password</label>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
          required
        />
      </div>
      {state?.error ? (
        <p className="text-sm text-bad">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-full rounded-lg bg-ink py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-xs text-muted">
        <Link href="/login/forgot" className="hover:underline">
          Forgot your password?
        </Link>
      </p>
    </form>
  );
}
