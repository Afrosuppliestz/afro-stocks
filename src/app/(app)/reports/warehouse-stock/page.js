import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import ExportButtons from "@/components/ExportButtons";
import WarehouseSelect from "./WarehouseSelect";

export default async function WarehouseStockPage({ searchParams }) {
  const supabase = await createClient();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");

  const { warehouse } = await searchParams;
  const warehouseId = warehouse || warehouses?.[0]?.id;

  const { data: balances } = await supabase
    .from("item_location_balance")
    .select("bay, quantity, items(code, name, categories(name))")
    .eq("warehouse_id", warehouseId)
    .gt("quantity", 0);

  const sorted = (balances || []).sort((a, b) => (a.items?.code || "").localeCompare(b.items?.code || ""));
  const grandTotal = sorted.reduce((sum, b) => sum + b.quantity, 0);

  const rows = sorted.map((b) => ({
    Item: b.items?.code,
    Description: b.items?.name,
    Category: b.items?.categories?.name,
    Bay: b.bay,
    Quantity: b.quantity,
  }));

  const activeWarehouse = warehouses?.find((w) => w.id === warehouseId);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-mono text-[11px] tracking-wider text-faint uppercase">Per-warehouse stock</h1>
        <ExportButtons rows={rows} filename={`stock-${activeWarehouse?.code || "warehouse"}`} />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <WarehouseSelect warehouses={warehouses || []} value={warehouseId} />
        <Link href="/reports" className="text-xs text-muted underline">
          Back to Reports
        </Link>
      </div>

      <div className="mb-4 rounded-2xl border border-ink bg-ink p-4">
        <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">
          Total units in {activeWarehouse?.name}
        </p>
        <p className="mt-1 font-mono text-2xl font-semibold text-white">{grandTotal}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        {sorted.map((b, i) => (
          <div key={i} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="truncate font-mono font-semibold">{b.items?.code}</p>
              <p className="truncate text-xs text-faint">
                {b.items?.categories?.name}{b.bay ? ` · ${b.bay}` : ""}
              </p>
            </div>
            <p className="shrink-0 font-mono font-semibold">{b.quantity}</p>
          </div>
        ))}
        {sorted.length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">Nothing stored in {activeWarehouse?.name} right now.</p>
        ) : null}
      </div>
    </div>
  );
}
