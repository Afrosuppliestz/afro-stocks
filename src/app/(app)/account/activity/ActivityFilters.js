"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ActivityFilters({ people, range, person, item }) {
  const router = useRouter();
  const [itemValue, setItemValue] = useState(item || "");

  function updateParam(key, value) {
    const params = new URLSearchParams({
      range: range || "30",
      person: person || "",
      item: itemValue || "",
    });
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    router.push(`/account/activity?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        defaultValue={range || "30"}
        onChange={(e) => updateParam("range", e.target.value)}
        className="rounded-[10px] border border-line-strong px-3 py-2 font-mono text-sm"
      >
        <option value="7">Last 7 days</option>
        <option value="30">Last 30 days</option>
        <option value="90">Last quarter</option>
        <option value="365">Last year</option>
      </select>

      {people.length > 0 ? (
        <select
          defaultValue={person || ""}
          onChange={(e) => updateParam("person", e.target.value)}
          className="rounded-[10px] border border-line-strong px-3 py-2 text-sm"
        >
          <option value="">Everyone</option>
          {people.map((p) => (
            <option key={p.id} value={p.id}>{p.display_name}</option>
          ))}
        </select>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateParam("item", itemValue);
        }}
        className="flex items-center gap-1"
      >
        <input
          value={itemValue}
          onChange={(e) => setItemValue(e.target.value)}
          placeholder="Filter by item code"
          className="rounded-[10px] border border-line-strong px-3 py-2 font-mono text-sm"
        />
        <button type="submit" className="rounded-[10px] bg-ink px-3 py-2 text-xs font-medium text-white">
          Go
        </button>
      </form>
    </div>
  );
}
