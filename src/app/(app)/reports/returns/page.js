import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import ExportButtons from "@/components/ExportButtons";
import ReturnsRangeSelect from "./ReturnsRangeSelect";

const RANGE_DAYS = { "7": 7, "30": 30, "90": 90, "365": 365 };

const REASON_LABELS = {
  damaged: "Damaged",
  wrong_item: "Wrong item",
  changed_mind: "Changed mind",
  other: "Other",
};

export default async function ReturnsReportPage({ searchParams }) {
  const { range } = await searchParams;
  const days = RANGE_DAYS[range] || 30;
  // eslint-disable-next-line react-hooks/purity -- server-side "now" cutoff for a data query, not render output
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const supabase = await createClient();
  const { data: returns } = await supabase
    .from("returns")
    .select("quantity, reason, returned_at, sales(items(categories(name)))")
    .gte("returned_at", since);

  const byReason = {};
  const byCategory = {};
  let grandTotal = 0;

  for (const r of returns || []) {
    const reasonLabel = REASON_LABELS[r.reason] || r.reason;
    const category = r.sales?.items?.categories?.name || "Uncategorised";
    byReason[reasonLabel] = (byReason[reasonLabel] || 0) + r.quantity;
    byCategory[category] = (byCategory[category] || 0) + r.quantity;
    grandTotal += r.quantity;
  }

  const rows = (returns || []).map((r) => ({
    Date: new Date(r.returned_at).toLocaleDateString(),
    Category: r.sales?.items?.categories?.name,
    Reason: REASON_LABELS[r.reason] || r.reason,
    Quantity: r.quantity,
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-mono text-[11px] tracking-wider text-faint uppercase">Returns</h1>
        <ExportButtons rows={rows} filename="returns" />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <ReturnsRangeSelect value={range} />
        <Link href="/reports" className="text-xs text-muted underline">
          Back to Reports
        </Link>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink bg-ink p-4">
          <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">Total units returned</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-white">{grandTotal}</p>
        </div>
      </div>

      <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">By reason</p>
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(byReason).map(([reason, qty]) => (
          <div key={reason} className="rounded-xl border border-line bg-white p-3">
            <p className="text-xs text-muted">{reason}</p>
            <p className="mt-1 font-mono text-lg font-semibold">{qty}</p>
          </div>
        ))}
        {Object.keys(byReason).length === 0 ? <p className="col-span-full text-sm text-faint">No returns in this period.</p> : null}
      </div>

      <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">By category</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {Object.entries(byCategory).map(([category, qty]) => (
          <div key={category} className="rounded-xl border border-line bg-white p-3">
            <p className="text-xs text-muted">{category}</p>
            <p className="mt-1 font-mono text-lg font-semibold">{qty}</p>
          </div>
        ))}
        {Object.keys(byCategory).length === 0 ? <p className="col-span-full text-sm text-faint">No returns in this period.</p> : null}
      </div>
    </div>
  );
}
