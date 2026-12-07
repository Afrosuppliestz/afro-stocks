"use client";

export default function Error({ error, reset }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
      <p className="text-sm font-medium text-ink">Something went wrong.</p>
      <p className="text-sm text-muted">
        {error?.message || "Please try again. If this keeps happening, let the admin know."}
      </p>
      <button
        onClick={() => reset()}
        className="mt-2 rounded-lg bg-ink px-4 py-2 text-sm text-white"
      >
        Try again
      </button>
    </div>
  );
}
