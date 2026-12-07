import { createClient } from "@/lib/supabaseServer";
import SearchBar from "@/components/SearchBar";
import ItemCard from "@/components/ItemCard";
import Link from "next/link";
import { getSessionProfile, canEdit } from "@/lib/auth";

export default async function HomeSearchPage({ searchParams }) {
  const profile = await getSessionProfile();
  const params = await searchParams;
  const q = (params?.q || "").trim();

  let items = [];
  if (q) {
    const supabase = await createClient();
    const term = `%${q}%`;
    const { data } = await supabase
      .from("item_catalog")
      .select("*")
      .eq("active", true)
      .or(`code.ilike.${term},name.ilike.${term},description.ilike.${term},size_cm.ilike.${term}`)
      .order("category_name")
      .limit(100);
    items = data || [];
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 flex items-center justify-between">
        {canEdit(profile) ? (
          <Link
            href="/items/new"
            className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white"
          >
            + Add item
          </Link>
        ) : (
          <span />
        )}
        <Link href="/categories" className="text-xs text-muted underline">
          Browse by category
        </Link>
      </div>
      <SearchBar defaultValue={q} action="/" placeholder="Search across all 14 categories…" />

      {!q ? (
        <p className="mt-6 text-center text-sm text-faint">
          Type an item code, description, or size to search every category at once.
        </p>
      ) : (
        <>
          <p className="mt-3 mb-2 text-xs text-muted">
            {items.length} result{items.length === 1 ? "" : "s"} across all categories
          </p>
          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <Link key={item.id} href={canEdit(profile) ? `/categories/${item.category_slug}/${item.id}` : "#"}>
                <ItemCard item={item} />
              </Link>
            ))}
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-faint">No matching items.</p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}