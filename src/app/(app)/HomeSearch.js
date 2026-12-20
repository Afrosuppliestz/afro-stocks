"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import ItemCard from "@/components/ItemCard";

export default function HomeSearch({ categories, canEdit }) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const timer = useRef(null);
  // Guards against a slow earlier request resolving after a faster later one
  // and clobbering its results.
  const requestId = useRef(0);

  function reset() {
    setSearched(false);
    setItems([]);
    setLoading(false);
  }

  async function runSearch(q) {
    const trimmed = q.trim();
    if (!trimmed) {
      reset();
      return;
    }
    const id = ++requestId.current;
    setSearched(true);
    setLoading(true);
    try {
      const res = await fetch(`/api/items/search?q=${encodeURIComponent(trimmed)}&full=1`);
      const data = await res.json();
      if (id === requestId.current) setItems(data.items || []);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  function handleChange(e) {
    const next = e.target.value;
    setQuery(next);
    clearTimeout(timer.current);
    if (!next.trim()) {
      reset();
      return;
    }
    timer.current = setTimeout(() => runSearch(next), 250);
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearTimeout(timer.current);
    runSearch(query);
  }

  return (
    <div>
      <form
        onSubmit={handleSubmit}
        className="flex h-[54px] items-center gap-2.5 rounded-[15px] border border-line-strong bg-white px-4 shadow-[0_1px_2px_rgba(20,22,26,0.04)]"
      >
        <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.7" strokeLinecap="round">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="M12.8 12.8L17 17" />
        </svg>
        <input
          type="text"
          value={query}
          onChange={handleChange}
          placeholder="Search across all categories…"
          className="w-full font-mono text-[15px] outline-none placeholder:font-sans placeholder:text-faint"
          autoComplete="off"
        />
      </form>

      {!searched ? (
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/categories/${c.slug}`}
              className="rounded-2xl border border-line bg-white px-3 py-4 text-center text-sm hover:border-line-strong"
            >
              {c.name}
            </Link>
          ))}
        </div>
      ) : (
        <>
          <p className="mt-3 mb-2 text-xs text-muted">
            {loading ? "Searching…" : `${items.length} result${items.length === 1 ? "" : "s"} across all categories`}
          </p>
          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <Link key={item.id} href={canEdit ? `/categories/${item.category_slug}/${item.id}` : "#"}>
                <ItemCard item={item} />
              </Link>
            ))}
            {!loading && items.length === 0 ? (
              <p className="py-8 text-center text-sm text-faint">No matching items.</p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
