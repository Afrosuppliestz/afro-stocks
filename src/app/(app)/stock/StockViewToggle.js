"use client";

import { useRouter } from "next/navigation";

const OPTIONS = [
  { value: "in", label: "Stock in" },
  { value: "check", label: "Stock check" },
  { value: "archive", label: "Archive" },
];

export default function StockViewToggle({ view }) {
  const router = useRouter();
  return (
    <div className="flex gap-1 rounded-[10px] border border-line-strong bg-paper p-1 text-xs">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => router.push(`/stock?view=${o.value}`)}
          className={`rounded-lg px-3 py-1.5 font-medium whitespace-nowrap ${
            view === o.value ? "bg-ink text-white" : "text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
