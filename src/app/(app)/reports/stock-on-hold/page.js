import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import ExportButtons from "@/components/ExportButtons";

export default async function StockOnHoldPage() {
  const supabase = await createClient();

  const { data: holds } = await supabase
    .from("reservations_effective")
    .select("quantity, customer_name, items(code, name, categories(name))")
    .eq("effective_status", "active");

  const byItem = new Map();
  const byCategory = {};
  let grandTotal = 0;

  for (const h of holds || []) {
    const itemId = h.items?.code || "Unknown";
    const category = h.items?.categories?.name || "Uncategorised";
    const existing = byItem.get(itemId) || { code: h.items?.code, name: h.items?.name, category, quantity: 0, customers: new Set() };
    existing.quantity += h.quantity;
    existing.customers.add(h.customer_name);
    byItem.set(itemId, existing);

    byCategory[category] = (byCategory[category] || 0) + h.quantity;
    grandTotal += h.quantity;
  }

  const itemRows = [...byItem.values()].sort((a, b) => b.quantity - a.quantity);
  const rows = itemRows.map((r) => ({
    Item: r.code,
    Description: r.name,
    Category: r.category,
    "Held quantity": r.quantity,
    Customers: [...r.customers].join(", "),
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-mono text-[11px] tracking-wider text-faint uppercase">Stock on hold</h1>
        <ExportButtons rows={rows} filename="stock-on-hold" />
      </div>

      <div className="mb-4">
        <Link href="/reports" className="text-xs text-muted underline">
          Back to Reports
        </Link>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink bg-ink p-4">
          <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">Total units held</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-white">{grandTotal}</p>
        </div>
        {Object.entries(byCategory).map(([category, qty]) => (
          <div key={category} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs text-muted">{category}</p>
            <p className="mt-1 font-mono text-2xl font-semibold">{qty}</p>
          </div>
        ))}
      </div>

      <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">By item</p>
      <div className="flex flex-col gap-1.5">
        {itemRows.map((r) => (
          <div key={r.code} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="truncate font-mono font-semibold">{r.code}</p>
              <p className="truncate text-xs text-faint">{[...r.customers].join(", ")}</p>
            </div>
            <p className="shrink-0 font-mono font-semibold">{r.quantity}</p>
          </div>
        ))}
        {itemRows.length === 0 ? <p className="py-8 text-center text-sm text-faint">Nothing on hold right now.</p> : null}
      </div>
    </div>
  );
}
