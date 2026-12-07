"use client";

import { useState } from "react";
import ItemPicker from "./ItemPicker";

export default function LineItemCart({ name = "lines", lines, setLines }) {
  const [pendingQty, setPendingQty] = useState(1);

  function addLine(item) {
    setLines((prev) => {
      const existingIndex = prev.findIndex((l) => l.itemId === item.id);
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = { ...next[existingIndex], quantity: next[existingIndex].quantity + pendingQty };
        return next;
      }
      return [...prev, { itemId: item.id, code: item.code, name: item.name, quantity: pendingQty }];
    });
    setPendingQty(1);
  }

  function updateQuantity(index, quantity) {
    setLines((prev) => prev.map((l, i) => (i === index ? { ...l, quantity } : l)));
  }

  function removeLine(index) {
    setLines((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <ItemPicker label="Add item" onSelect={addLine} />
        </div>
        <div className="w-16">
          <label className="text-xs text-muted">Qty</label>
          <input
            type="number"
            min="1"
            value={pendingQty}
            onChange={(e) => setPendingQty(Math.max(1, Number(e.target.value) || 1))}
            className="mt-1 w-full rounded-lg border border-line-strong px-2 py-2 text-center font-mono text-sm"
          />
        </div>
      </div>

      {lines.length > 0 ? (
        <div className="flex flex-col gap-1.5 rounded-lg border border-line bg-paper p-2">
          {lines.map((line, i) => (
            <div key={line.itemId} className="flex items-center gap-2 rounded-md bg-white px-2 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate font-mono text-xs font-semibold">{line.code}</span>
              <input
                type="number"
                min="1"
                value={line.quantity}
                onChange={(e) => updateQuantity(i, Math.max(1, Number(e.target.value) || 1))}
                className="w-14 rounded border border-line-strong px-1 py-0.5 text-center font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => removeLine(i)}
                className="text-faint hover:text-bad"
                aria-label={`Remove ${line.code}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-faint">No items added yet.</p>
      )}

      <input type="hidden" name={name} value={JSON.stringify(lines.map((l) => ({ item_id: l.itemId, quantity: l.quantity })))} />
    </div>
  );
}
