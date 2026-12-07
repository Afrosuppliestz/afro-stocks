import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";
import SalesForm from "./SalesForm";
import SaleBatchCard from "./SaleBatchCard";
import ExportButtons from "@/components/ExportButtons";

export default async function SalesPage() {
  const profile = await getSessionProfile();
  const editable = canEdit(profile);

  const supabase = await createClient();

  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");

  const { data: sales } = await supabase
    .from("sales")
    .select("id, batch_id, sold_at, quantity, customer_name, items(code, name), warehouses(name), profiles(display_name), returns(quantity)")
    .order("sold_at", { ascending: false })
    .limit(100);

  const rows = (sales || []).map((s) => ({
    Date: new Date(s.sold_at).toLocaleDateString(),
    Item: s.items?.code,
    Description: s.items?.name,
    Quantity: s.quantity,
    Customer: s.customer_name,
    Warehouse: s.warehouses?.name,
    "Sold by": s.profiles?.display_name,
    Returned: (s.returns || []).reduce((sum, r) => sum + r.quantity, 0),
  }));

  // Group consecutive sales sharing a batch_id (submitted together in one
  // multi-item sale) into a single card. Sales with no batch_id (or an
  // orphaned single line) just form a group of one.
  const batches = [];
  const seenBatchIds = new Map();
  for (const s of sales || []) {
    if (s.batch_id && seenBatchIds.has(s.batch_id)) {
      batches[seenBatchIds.get(s.batch_id)].push(s);
    } else {
      if (s.batch_id) seenBatchIds.set(s.batch_id, batches.length);
      batches.push([s]);
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2">
      {editable ? (
        <div>
          <h1 className="mb-3 text-sm font-medium">Record a sale</h1>
          <SalesForm warehouses={warehouses || []} />
        </div>
      ) : null}

      <div className={editable ? undefined : "md:col-span-2"}>
        <div className="mb-3 flex items-center justify-between">
          <h1 className="text-sm font-medium">Sales log</h1>
          <ExportButtons rows={rows} filename="sales-log" />
        </div>
        <div className="flex flex-col gap-2">
          {batches.map((batch) => (
            <SaleBatchCard key={batch[0].id} sales={batch} warehouses={warehouses || []} canEdit={editable} />
          ))}
          {sales && sales.length === 0 ? (
            <p className="py-8 text-center text-sm text-faint">No sales recorded yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
