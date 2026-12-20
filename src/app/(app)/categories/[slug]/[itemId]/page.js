import { createClient } from "@/lib/supabaseServer";
import ItemForm from "@/components/ItemForm";
import { updateItem, archiveItem } from "@/lib/actions";
import StockAdjustForm from "@/components/StockAdjustForm";
import ActivityRow from "@/components/ActivityRow";

const LEDGER_BADGES = {
  opening_balance: "Opening balance",
  sale: "Sale",
  transfer_in: "Transfer in",
  transfer_out: "Transfer out",
  adjustment_in: "Stock in",
  adjustment_out: "Stock out",
  return_in: "Return",
  stock_check: "Stock check",
};

export default async function EditItemPage({ params }) {
  const { slug, itemId } = await params;
  const supabase = await createClient();

  const { data: item } = await supabase.from("items").select("*").eq("id", itemId).single();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");
  const { data: balances } = await supabase
    .from("item_location_balance")
    .select("warehouse_id, bay, quantity, warehouses(name)")
    .eq("item_id", itemId);

  const [{ data: ledgerRows }, { data: itemReservations }] = await Promise.all([
    supabase
      .from("stock_ledger")
      .select("id, created_at, reason, qty_delta, bay, note, warehouses(name), profiles(id, display_name)")
      .eq("item_id", itemId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("reservations")
      .select("id, reserved_at, released_at, status, quantity, customer_name, hold_until, profiles(id, display_name)")
      .eq("item_id", itemId)
      .order("reserved_at", { ascending: false })
      .limit(50),
  ]);

  const history = [];

  for (const r of ledgerRows || []) {
    history.push({
      at: r.created_at,
      type: r.reason,
      badge: LEDGER_BADGES[r.reason] || r.reason,
      qty: r.qty_delta > 0 ? `+${r.qty_delta}` : `${r.qty_delta}`,
      actorId: r.profiles?.id,
      actor: r.profiles?.display_name,
      detail: `${r.warehouses?.name || ""}${r.bay ? ` – ${r.bay}` : ""}${r.note ? ` · ${r.note}` : ""}`,
    });
  }

  for (const r of itemReservations || []) {
    history.push({
      at: r.reserved_at,
      type: "reservation_created",
      badge: "Hold created",
      qty: `${r.quantity}`,
      actorId: r.profiles?.id,
      actor: r.profiles?.display_name,
      detail: `For ${r.customer_name}, until ${r.hold_until}`,
    });
    if (r.released_at) {
      history.push({
        at: r.released_at,
        type: r.status === "fulfilled" ? "reservation_fulfilled" : "reservation_released",
        badge: r.status === "fulfilled" ? "Hold fulfilled" : "Hold released",
        qty: `${r.quantity}`,
        actorId: r.profiles?.id,
        actor: r.profiles?.display_name,
        detail: `For ${r.customer_name}`,
      });
    }
  }

  history.sort((a, b) => new Date(b.at) - new Date(a.at));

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

      <div className="mt-6">
        <p className="mb-2 font-mono text-[10px] tracking-wider text-faint uppercase">History</p>
        <div className="flex flex-col gap-1.5">
          {history.slice(0, 50).map((entry, i) => (
            <ActivityRow key={i} entry={entry} />
          ))}
          {history.length === 0 ? (
            <p className="py-6 text-center text-sm text-faint">Nothing recorded for this item yet.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
