import { createClient } from "@/lib/supabaseServer";
import ItemForm from "@/components/ItemForm";
import { updateItem, archiveItem } from "@/lib/actions";
import StockAdjustForm from "@/components/StockAdjustForm";

export default async function EditItemPage({ params }) {
  const { slug, itemId } = await params;
  const supabase = await createClient();

  const { data: item } = await supabase.from("items").select("*").eq("id", itemId).single();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");
  const { data: balances } = await supabase
    .from("item_location_balance")
    .select("warehouse_id, bay, quantity, warehouses(name)")
    .eq("item_id", itemId);

  const boundUpdate = updateItem.bind(null, slug, itemId);
  const boundArchive = archiveItem.bind(null, slug, itemId);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-3 text-sm font-medium">Edit item</h1>
      <ItemForm mode="edit" categorySlug={slug} item={item} warehouses={warehouses || []} onSubmit={boundUpdate} onArchive={boundArchive} />

      <div className="mt-6 rounded-2xl border border-line bg-white p-4">
        <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">Current stock by location</p>
        <div className="flex flex-col gap-1.5 text-sm">
          {(balances || []).map((b, i) => (
            <div key={i} className="flex justify-between text-muted">
              <span>{b.warehouses?.name}{b.bay ? ` – ${b.bay}` : ""}</span>
              <span className="font-mono font-semibold text-ink">{b.quantity}</span>
            </div>
          ))}
          {balances && balances.length === 0 ? (
            <p className="text-faint">No stock recorded yet.</p>
          ) : null}
        </div>

        <p className="mt-4 mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">Adjust stock</p>
        <StockAdjustForm itemId={itemId} warehouses={warehouses || []} />
      </div>
    </div>
  );
}
