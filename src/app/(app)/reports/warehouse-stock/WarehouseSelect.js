"use client";

import { useRouter } from "next/navigation";

export default function WarehouseSelect({ warehouses, value }) {
  const router = useRouter();
  return (
    <select
      defaultValue={value}
      onChange={(e) => router.push(`/reports/warehouse-stock?warehouse=${e.target.value}`)}
      className="rounded-[10px] border border-line-strong px-3 py-2 font-mono text-sm"
    >
      {warehouses.map((w) => (
        <option key={w.id} value={w.id}>{w.name}</option>
      ))}
    </select>
  );
}
