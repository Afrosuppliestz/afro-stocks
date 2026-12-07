import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";
import ItemCard from "@/components/ItemCard";

export default async function LowStockPage() {
  const supabase = await createClient();
  const profile = await getSessionProfile();

  const { data: items } = await supabase
    .from("item_catalog")
    .select("*")
    .eq("active", true)
    .not("low_stock_threshold", "is", null)
    .order("total_stock", { ascending: true });

  // Filtered in code, not the query, since Postgrest can't compare two
  // columns (total_stock <= low_stock_threshold) directly in a .filter().
  const lowItems = (items || []).filter((i) => Number(i.total_stock) <= Number(i.low_stock_threshold));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-mono text-[11px] tracking-wider text-faint uppercase">Low stock</h1>
        <Link href="/reports" className="text-xs text-muted underline">
          Back to Reports
        </Link>
      </div>

      <p className="mb-3 text-xs text-faint">
        Showing every item with a low-stock threshold set that&apos;s at or below it, most urgent first.
      </p>

      <div className="flex flex-col gap-2">
        {lowItems.map((item) => (
          <Link
            key={item.id}
            href={canEdit(profile) ? `/categories/${item.category_slug}/${item.id}` : "#"}
          >
            <ItemCard item={item} />
          </Link>
        ))}
        {lowItems.length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">
            Nothing is low right now. Set a threshold on an item&apos;s edit screen to have it show up here.
          </p>
        ) : null}
      </div>
    </div>
  );
}
