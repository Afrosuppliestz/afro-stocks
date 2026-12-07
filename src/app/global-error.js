"use client";

export default function GlobalError({ error, reset }) {
  return (
    <html lang="en">
      <body className="bg-paper text-ink antialiased">
        <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
          <p className="text-sm font-medium text-ink">This page couldn&apos;t load.</p>
          <p className="text-sm text-muted">
            {error?.message || "A server error occurred. Please try again."}
          </p>
          <button
            onClick={() => reset()}
            className="mt-2 rounded-lg bg-ink px-4 py-2 text-sm text-white"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
