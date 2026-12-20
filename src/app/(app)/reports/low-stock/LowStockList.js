"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import ItemCard from "@/components/ItemCard";

export default function LowStockList({ items, canEdit }) {
  const router = useRouter();
  const [selected, setSelected] = useState({});

  function toggle(item) {
    setSelected((prev) => {
      const next = { ...prev };
      if (next[item.id]) delete next[item.id];
      else next[item.id] = Math.max(1, Number(item.low_stock_threshold) - Number(item.total_stock));
      return next;
    });
  }

  function createTransfer() {
    const lines = Object.entries(selected).map(([itemId, quantity]) => {
      const item = items.find((i) => i.id === itemId);
      return { itemId, code: item?.code, name: item?.name, quantity };
    });
    router.push(`/transfers?prefill=${encodeURIComponent(JSON.stringify(lines))}`);
  }

  const selectedCount = Object.keys(selected).length;

  return (
    <div className="flex flex-col gap-2">
      {canEdit && selectedCount > 0 ? (
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 rounded-xl border border-line bg-white p-2.5 shadow-sm">
          <span className="text-xs text-muted">{selectedCount} selected</span>
          <button
            onClick={createTransfer}
            className="rounded-lg bg-ink px-3 py-1.5 text-xs font-medium text-white"
          >
            Create transfer with selected
          </button>
        </div>
      ) : null}

      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2">
          {canEdit ? (
            <input
              type="checkbox"
              checked={Boolean(selected[item.id])}
              onChange={() => toggle(item)}
              className="h-4 w-4 flex-shrink-0"
              aria-label={`Select ${item.code}`}
            />
          ) : null}
          <Link href={canEdit ? `/categories/${item.category_slug}/${item.id}` : "#"} className="min-w-0 flex-1">
            <ItemCard item={item} />
          </Link>
        </div>
      ))}
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-faint">
          Nothing is low right now. Set a threshold on an item&apos;s edit screen to have it show up here.
        </p>
      ) : null}
    </div>
  );
}
