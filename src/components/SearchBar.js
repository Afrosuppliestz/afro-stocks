"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "./icons";

export default function SearchBar({ defaultValue, action = "/", placeholder = "Search item code, description, or size" }) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue || "");
  const timer = useRef(null);

  function navigate(q) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    const query = params.toString();
    router.replace(`${action}${query ? `?${query}` : ""}`);
  }

  function handleChange(e) {
    const next = e.target.value;
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(next), 250);
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearTimeout(timer.current);
    navigate(value);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex h-[54px] items-center gap-2.5 rounded-[15px] border border-line-strong bg-white px-4 shadow-[0_1px_2px_rgba(20,22,26,0.04)]"
    >
      <SearchIcon stroke="#14161A" />
      <input
        type="text"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full font-mono text-[15px] outline-none placeholder:font-sans placeholder:text-faint"
        autoComplete="off"
      />
    </form>
  );
}
