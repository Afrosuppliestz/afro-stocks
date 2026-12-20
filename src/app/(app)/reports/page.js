import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function SalesTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 2.5h10v15l-2.5-1.6-2.5 1.6-2.5-1.6L5 17.5z" />
      <path d="M8 7h4M8 10.5h4" />
    </svg>
  );
}
function LowStockTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#8A5A00" strokeWidth="1.6" strokeLinecap="round">
      <path d="M10 2.5L18 17H2z" />
      <path d="M10 8v4" />
      <circle cx="10" cy="14.2" r="0.6" fill="#8A5A00" stroke="none" />
    </svg>
  );
}
function HoldTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5.5 2.8h9v14.4l-4.5-3.6-4.5 3.6z" />
    </svg>
  );
}
function WarehouseTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8l7-5.5L17 8v8.5H3z" />
      <path d="M8 16.5v-5h4v5" />
    </svg>
  );
}
function ReturnsTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#8A5A00" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 6.5h9a3.5 3.5 0 010 7H6" />
      <path d="M8.5 10.5L6 13.5l2.5 3" />
    </svg>
  );
}
function TransferTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 6.5h11M11.5 3.5l3 3-3 3" />
      <path d="M16.5 13.5h-11M8.5 10.5l-3 3 3 3" />
    </svg>
  );
}
function StockInTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7l7-4.5L17 7v8.5L10 20 3 15.5z" />
      <path d="M10 10.5v6M10 10.5L3 7M10 10.5l7-3.5" />
    </svg>
  );
}
function ActivityTileIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#14161A" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 3.5h12v13l-3-2-3 2-3-2-3 2z" />
      <path d="M7 7.5h6M7 10.5h6" />
    </svg>
  );
}

function Tile({ href, Icon, label, stat, wide }) {
  return (
    <Link
      href={href}
      className={`rounded-2xl border border-line bg-white p-3.5 hover:border-line-strong ${wide ? "col-span-2" : ""}`}
    >
      <Icon />
      <p className="mt-2.5 text-sm font-semibold">{label}</p>
      <p className="mt-0.5 font-mono text-[11px] text-faint">{stat}</p>
    </Link>
  );
}

export default async function ReportsPage() {
  const supabase = await createClient();
  const profile = await getSessionProfile();
  // eslint-disable-next-line react-hooks/purity -- server-side "now" cutoff for a data query, not render output
  const since30 = new Date(Date.now() - THIRTY_DAYS_MS).toISOString();

  const [
    { data: sales },
    { data: returns },
    { data: lowStockItems },
    { data: holds },
    { data: warehouseBalances },
    { data: transfers },
    { data: stockIn },
  ] = await Promise.all([
    supabase.from("sales").select("quantity").gte("sold_at", since30),
    supabase.from("returns").select("quantity").gte("returned_at", since30),
    supabase.from("item_catalog").select("total_stock, low_stock_threshold").eq("active", true).not("low_stock_threshold", "is", null),
    supabase.from("reservations_effective").select("quantity").eq("effective_status", "active"),
    supabase.from("item_location_balance").select("quantity").gt("quantity", 0),
    supabase.from("transfers").select("quantity").gte("transferred_at", since30),
    supabase.from("stock_ledger").select("qty_delta").eq("reason", "adjustment_in").gte("created_at", since30),
  ]);

  const netSales30d =
    (sales || []).reduce((sum, s) => sum + s.quantity, 0) - (returns || []).reduce((sum, r) => sum + r.quantity, 0);

  const lowStockCount = (lowStockItems || []).filter((i) => Number(i.total_stock) <= Number(i.low_stock_threshold)).length;
  const totalHeld = (holds || []).reduce((sum, h) => sum + h.quantity, 0);
  const totalStored = (warehouseBalances || []).reduce((sum, b) => sum + b.quantity, 0);
  const returns30d = (returns || []).reduce((sum, r) => sum + r.quantity, 0);
  const transfers30d = (transfers || []).reduce((sum, t) => sum + t.quantity, 0);
  const stockIn30d = (stockIn || []).reduce((sum, e) => sum + e.qty_delta, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-3 font-mono text-[11px] tracking-wider text-faint uppercase">Reports</h1>

      <div className="grid grid-cols-2 gap-2">
        <Tile href="/reports/sales" Icon={SalesTileIcon} label="Sales" stat={`${netSales30d} net units, 30d`} />
        <Tile
          href="/reports/low-stock"
          Icon={LowStockTileIcon}
          label="Low stock"
          stat={lowStockCount > 0 ? `${lowStockCount} item${lowStockCount === 1 ? "" : "s"} flagged` : "Nothing flagged"}
        />
        <Tile href="/reports/stock-on-hold" Icon={HoldTileIcon} label="Stock on hold" stat={`${totalHeld} units held`} />
        <Tile href="/reports/warehouse-stock" Icon={WarehouseTileIcon} label="Per-warehouse stock" stat={`${totalStored} units stored`} />
        <Tile href="/reports/transfers" Icon={TransferTileIcon} label="Transfers" stat={`${transfers30d} units, 30d`} />
        <Tile href="/reports/stock-in" Icon={StockInTileIcon} label="Stock in" stat={`${stockIn30d} units, 30d`} />
        <Tile href="/reports/returns" Icon={ReturnsTileIcon} label="Returns" stat={`${returns30d} units, 30d`} />
        {canEdit(profile) ? (
          <Tile
            href="/account/activity"
            Icon={ActivityTileIcon}
            label="Activity log"
            stat={isAdminLabel(profile)}
          />
        ) : null}
      </div>
    </div>
  );
}

function isAdminLabel(profile) {
  return profile.role === "admin" ? "Everyone's activity" : "Your activity";
}
