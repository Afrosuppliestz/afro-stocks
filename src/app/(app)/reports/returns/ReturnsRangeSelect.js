"use client";

import { useRouter } from "next/navigation";

export default function ReturnsRangeSelect({ value }) {
  const router = useRouter();
  return (
    <select
      defaultValue={value || "30"}
      onChange={(e) => router.push(`/reports/returns?range=${e.target.value}`)}
      className="rounded-[10px] border border-line-strong px-3 py-2 font-mono text-sm"
    >
      <option value="7">Last 7 days</option>
      <option value="30">Last 30 days</option>
      <option value="90">Last quarter</option>
      <option value="365">Last year</option>
    </select>
  );
}
