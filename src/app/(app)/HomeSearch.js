"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import ItemCard from "@/components/ItemCard";
import { SearchIcon } from "@/components/icons";

const PAGE_SIZE = 20;

const STOCK_STATUS_OPTIONS = [
  { value: "", label: "Any stock level" },
  { value: "in", label: "In stock" },
  { value: "out", label: "Out of stock" },
];

function FilterLightbox({ categories, filters, onApply, onClose }) {
  const [category, setCategory] = useState(filters.category);
  const [stockStatus, setStockStatus] = useState(filters.stockStatus);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-2xl border border-line bg-white p-5 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-medium">Filter</h2>
          <button onClick={onClose} className="text-xs text-muted hover:underline">
            Close
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div>
            <label className="text-xs text-muted">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-muted">Stock level</label>
            <select
              value={stockStatus}
              onChange={(e) => setStockStatus(e.target.value)}
              className="mt-1 w-full rounded-lg border border-line-strong px-3 py-2 text-sm"
            >
              {STOCK_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex gap-2">
          <button
            onClick={() => {
              setCategory("");
              setStockStatus("");
              onApply({ category: "", stockStatus: "" });
            }}
            className="flex-1 rounded-lg border border-line-strong py-2 text-sm text-muted"
          >
            Clear
          </button>
          <button
            onClick={() => onApply({ category, stockStatus })}
            className="flex-1 rounded-lg bg-ink py-2 text-sm text-white"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HomeSearch({ categories, canEdit }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ category: "", stockStatus: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const timer = useRef(null);
  // Guards against a slow earlier request resolving after a faster later one
  // and clobbering its results.
  const requestId = useRef(0);

  const activeFilterCount = (filters.category ? 1 : 0) + (filters.stockStatus ? 1 : 0);

  function reset() {
    setSearched(false);
    setItems([]);
    setTotal(0);
    setHasMore(false);
    setLoading(false);
    setLoadingMore(false);
  }

  function buildParams(q, f, offset) {
    const params = new URLSearchParams();
    params.set("full", "1");
    if (q) params.set("q", q);
    if (f.category) params.set("category", f.category);
    if (f.stockStatus) params.set("stock_status", f.stockStatus);
    params.set("offset", String(offset));
    return params.toString();
  }

  async function runSearch(q, f) {
    const trimmed = q.trim();
    const hasFilters = f.category || f.stockStatus;
    if (!trimmed && !hasFilters) {
      reset();
      return;
    }
    const id = ++requestId.current;
    setSearched(true);
    setLoading(true);
    try {
      const res = await fetch(`/api/items/search?${buildParams(trimmed, f, 0)}`);
      const data = await res.json();
      if (id === requestId.current) {
        setItems(data.items || []);
        setTotal(data.total || 0);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }

  async function loadMore() {
    const id = requestId.current;
    setLoadingMore(true);
    try {
      const res = await fetch(`/api/items/search?${buildParams(query.trim(), filters, items.length)}`);
      const data = await res.json();
      if (id === requestId.current) {
        setItems((prev) => [...prev, ...(data.items || [])]);
        setHasMore(Boolean(data.hasMore));
      }
    } finally {
      setLoadingMore(false);
    }
  }

  function handleChange(e) {
    const next = e.target.value;
    setQuery(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => runSearch(next, filters), 250);
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearTimeout(timer.current);
    runSearch(query, filters);
  }

  function handleApplyFilters(nextFilters) {
    setFilters(nextFilters);
    setShowFilters(false);
    runSearch(query, nextFilters);
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <form
          onSubmit={handleSubmit}
          className="flex h-[54px] flex-1 items-center gap-2.5 rounded-[15px] border border-line-strong bg-white px-4 shadow-[0_1px_2px_rgba(20,22,26,0.04)]"
        >
          <SearchIcon stroke="#14161A" />
          <input
            type="text"
            value={query}
            onChange={handleChange}
            placeholder="Search across all categories…"
            className="w-full font-mono text-[15px] outline-none placeholder:font-sans placeholder:text-faint"
            autoComplete="off"
          />
        </form>
        <button
          onClick={() => setShowFilters(true)}
          className="relative flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[15px] border border-line-strong bg-white text-xs font-medium text-muted"
        >
          Filter
          {activeFilterCount > 0 ? (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[10px] text-white">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
      </div>

      {showFilters ? (
        <FilterLightbox
          categories={categories}
          filters={filters}
          onApply={handleApplyFilters}
          onClose={() => setShowFilters(false)}
        />
      ) : null}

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
            {loading ? "Searching…" : `${total} result${total === 1 ? "" : "s"} across all categories`}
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

          {hasMore ? (
            <div className="mt-3 flex justify-center">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-lg border border-line-strong px-4 py-2 text-xs font-medium text-muted disabled:opacity-60"
              >
                {loadingMore ? "Loading…" : "Show more"}
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
