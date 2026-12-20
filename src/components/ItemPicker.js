"use client";

import { useEffect, useRef, useState } from "react";

export default function ItemPicker({ name = "item_id", label = "Item", onSelect, clearOnSelect = true }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    if (!query || selected) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const res = await fetch(`/api/items/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.items || []);
      setOpen(true);
    }, 200);
    return () => clearTimeout(timer.current);
  }, [query, selected]);

  function handleChange(e) {
    const value = e.target.value;
    setSelected(null);
    setQuery(value);
    if (!value) {
      setResults([]);
      setOpen(false);
    }
  }

  function handlePick(r) {
    if (onSelect) {
      onSelect(r);
      // Cart mode (the default): hand the picked item to the parent and
      // reset, ready to pick the next line item - this field doesn't hold
      // its own value. With clearOnSelect={false}, the pick instead stays
      // shown and the field keeps its own hidden item_id input, for a
      // single persistent selection (e.g. a stock-check form).
      setSelected(clearOnSelect ? null : r);
      setQuery("");
      setResults([]);
      setOpen(false);
      return;
    }
    setSelected(r);
    setOpen(false);
  }

  return (
    <div className="relative">
      <label className="text-xs text-muted">{label}</label>
      <input
        value={selected ? `${selected.code} — ${selected.name}` : query}
        onChange={handleChange}
        placeholder="Search item code or description"
        className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
        autoComplete="off"
        required={!onSelect}
      />
      {!onSelect || !clearOnSelect ? <input type="hidden" name={name} value={selected?.id || ""} required={!onSelect} /> : null}

      {open && results.length > 0 ? (
        <div className="absolute z-20 mt-1 w-full rounded-lg border border-line bg-white shadow-sm max-h-56 overflow-y-auto">
          {results.map((r) => (
            <button
              type="button"
              key={r.id}
              onClick={() => handlePick(r)}
              className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-paper"
            >
              <span className="font-mono font-semibold">{r.code}</span>
              <span className="text-xs text-muted">
                {r.name} · {r.category_name} · <span className="font-mono">{r.total_stock}</span> in stock
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
