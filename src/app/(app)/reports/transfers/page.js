import { createClient } from "@/lib/supabaseServer";
import Link from "next/link";
import ExportButtons from "@/components/ExportButtons";
import RangeSelect from "@/components/RangeSelect";

const RANGE_DAYS = { "7": 7, "30": 30, "90": 90, "365": 365 };

export default async function TransfersReportPage({ searchParams }) {
  const { range } = await searchParams;
  const days = RANGE_DAYS[range] || 30;
  // eslint-disable-next-line react-hooks/purity -- server-side "now" cutoff for a data query, not render output
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const supabase = await createClient();
  const { data: transfers } = await supabase
    .from("transfers")
    .select("quantity, transferred_at, items(category_id, categories(name))")
    .gte("transferred_at", since);

  const totals = {};
  let grandTotal = 0;
  for (const t of transfers || []) {
    const category = t.items?.categories?.name || "Uncategorised";
    totals[category] = (totals[category] || 0) + t.quantity;
    grandTotal += t.quantity;
  }

  const rows = Object.entries(totals).map(([Category, qty]) => ({ Category, "Units transferred": qty }));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-mono text-[11px] tracking-wider text-faint uppercase">Transfers</h1>
        <ExportButtons rows={rows} filename="transfers-summary" />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <RangeSelect value={range} basePath="/reports/transfers" />
        <Link href="/reports" className="text-xs text-muted underline">
          Back to Reports
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink bg-ink p-4">
          <p className="font-mono text-[10px] tracking-wider text-white/60 uppercase">Total units transferred</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-white">{grandTotal}</p>
        </div>
        {Object.entries(totals).map(([category, qty]) => (
          <div key={category} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs text-muted">{category}</p>
            <p className="mt-1 font-mono text-2xl font-semibold">{qty}</p>
          </div>
        ))}
        {Object.keys(totals).length === 0 ? (
          <p className="col-span-full py-8 text-center text-sm text-faint">No transfers in this period.</p>
        ) : null}
      </div>
    </div>
  );
}
