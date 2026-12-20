import { redirect } from "next/navigation";
import { getSessionProfile, canEdit, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabaseServer";
import ActivityFilters from "./ActivityFilters";
import ActivityRow from "@/components/ActivityRow";

const RANGE_DAYS = { "7": 7, "30": 30, "90": 90, "365": 365 };

const RETURN_REASON_LABELS = {
  damaged: "damaged",
  wrong_item: "wrong item",
  changed_mind: "customer changed mind",
  other: "other reason",
};

export default async function ActivityPage({ searchParams }) {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!canEdit(profile)) redirect("/account");

  const { range, person, item } = await searchParams;
  const days = RANGE_DAYS[range] || 30;
  // eslint-disable-next-line react-hooks/purity -- server-side "now" cutoff for a data query, not render output
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const sinceDate = since.slice(0, 10);

  const supabase = await createClient();
  const admin = isAdmin(profile);

  // Non-admins only ever see their own activity - there's no point
  // offering a "person" filter they can't use to see anyone else's, and
  // the people list itself isn't fetched for them.
  const { data: people } = admin
    ? await supabase.from("profiles").select("id, display_name").order("display_name")
    : { data: [] };

  const AUDIT_BADGES = {
    user_created: "User created",
    role_changed: "Role changed",
    approval_required_enabled: "Approval setting",
    approval_required_disabled: "Approval setting",
    user_activated: "User reactivated",
    user_deactivated: "User deactivated",
    category_created: "Category created",
    items_archived: "Items archived",
  };

  const [{ data: sales }, { data: transfers }, { data: returns }, { data: adjustments }, { data: reservations }, { data: auditEntries }] =
    await Promise.all([
      supabase
        .from("sales")
        .select("id, sold_at, quantity, customer_name, items(code), warehouses(name), profiles(id, display_name)")
        .gte("sold_at", since)
        .order("sold_at", { ascending: false })
        .limit(300),
      supabase
        .from("transfers")
        .select(
          "id, transferred_at, quantity, note, items(code), from:warehouses!from_warehouse_id(name), to:warehouses!to_warehouse_id(name), profiles(id, display_name)"
        )
        .gte("transferred_at", since)
        .order("transferred_at", { ascending: false })
        .limit(300),
      supabase
        .from("returns")
        .select(
          "id, returned_at, quantity, reason, note, sales(items(code)), warehouses(name), profiles(id, display_name)"
        )
        .gte("returned_at", since)
        .order("returned_at", { ascending: false })
        .limit(300),
      supabase
        .from("stock_ledger")
        .select("id, created_at, qty_delta, reason, bay, note, items(code), warehouses(name), profiles(id, display_name)")
        .in("reason", ["adjustment_in", "adjustment_out", "opening_balance", "stock_check"])
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(300),
      supabase
        .from("reservations")
        .select("id, reserved_at, released_at, status, quantity, customer_name, hold_until, items(code), profiles(id, display_name)")
        .or(`reserved_at.gte.${since},released_at.gte.${since}`)
        .order("reserved_at", { ascending: false })
        .limit(300),
      supabase
        .from("audit_log")
        .select("id, created_at, action, detail, actor_id, profiles(id, display_name)")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(300),
    ]);

  const entries = [];

  for (const s of sales || []) {
    entries.push({
      at: s.sold_at,
      type: "sale",
      badge: "Sale",
      itemCode: s.items?.code,
      qty: `−${s.quantity}`,
      actorId: s.profiles?.id,
      actor: s.profiles?.display_name,
      detail: `Sold to ${s.customer_name} from ${s.warehouses?.name}`,
    });
  }

  for (const t of transfers || []) {
    entries.push({
      at: t.transferred_at,
      type: "transfer",
      badge: "Transfer",
      itemCode: t.items?.code,
      qty: `${t.quantity}`,
      actorId: t.profiles?.id,
      actor: t.profiles?.display_name,
      detail: `${t.from?.name} → ${t.to?.name}${t.note ? ` · ${t.note}` : ""}`,
    });
  }

  for (const r of returns || []) {
    entries.push({
      at: r.returned_at,
      type: "return",
      badge: "Return",
      itemCode: r.sales?.items?.code,
      qty: `+${r.quantity}`,
      actorId: r.profiles?.id,
      actor: r.profiles?.display_name,
      detail: `Back into ${r.warehouses?.name} · ${RETURN_REASON_LABELS[r.reason] || r.reason}${r.note ? ` - ${r.note}` : ""}`,
    });
  }

  for (const a of adjustments || []) {
    const isIn = a.qty_delta > 0;
    let badge = isIn ? "Stock in" : "Stock out";
    if (a.reason === "opening_balance") badge = "Opening balance";
    if (a.reason === "stock_check") badge = "Stock check";
    entries.push({
      at: a.created_at,
      type: a.reason,
      badge,
      itemCode: a.items?.code,
      qty: `${isIn ? "+" : ""}${a.qty_delta}`,
      actorId: a.profiles?.id,
      actor: a.profiles?.display_name,
      detail: `${a.warehouses?.name}${a.bay ? ` – ${a.bay}` : ""}${a.note ? ` · ${a.note}` : ""}`,
    });
  }

  for (const r of reservations || []) {
    if (r.reserved_at >= sinceDate) {
      entries.push({
        at: r.reserved_at,
        type: "reservation_created",
        badge: "Hold created",
        itemCode: r.items?.code,
        qty: `${r.quantity}`,
        actorId: r.profiles?.id,
        actor: r.profiles?.display_name,
        detail: `For ${r.customer_name}, until ${r.hold_until}`,
      });
    }
    if (r.released_at && r.released_at >= since) {
      entries.push({
        at: r.released_at,
        type: r.status === "fulfilled" ? "reservation_fulfilled" : "reservation_released",
        badge: r.status === "fulfilled" ? "Hold fulfilled" : "Hold released",
        itemCode: r.items?.code,
        qty: `${r.quantity}`,
        actorId: r.profiles?.id,
        actor: r.profiles?.display_name,
        detail: `For ${r.customer_name}`,
      });
    }
  }

  for (const a of auditEntries || []) {
    entries.push({
      at: a.created_at,
      type: a.action,
      badge: AUDIT_BADGES[a.action] || a.action,
      actorId: a.profiles?.id,
      actor: a.profiles?.display_name,
      detail: a.detail,
    });
  }

  entries.sort((a, b) => new Date(b.at) - new Date(a.at));

  const filtered = entries.filter((e) => {
    if (!admin && e.actorId !== profile.id) return false;
    if (admin && person && e.actorId !== person) return false;
    if (item && !(e.itemCode || "").toLowerCase().includes(item.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-3 font-mono text-[11px] tracking-wider text-faint uppercase">
        {admin ? "Activity log" : "Your activity"}
      </h1>

      <ActivityFilters people={people || []} range={range} person={admin ? person : undefined} item={item} />

      <div className="mt-3 flex flex-col gap-1.5">
        {filtered.slice(0, 150).map((e, i) => (
          <ActivityRow key={i} entry={e} />
        ))}
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">Nothing matches these filters in this period.</p>
        ) : null}
      </div>
    </div>
  );
}
