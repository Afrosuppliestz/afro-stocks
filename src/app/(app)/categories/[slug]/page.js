import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";
import { buildIlikeTerm } from "@/lib/search";
import SearchBar from "@/components/SearchBar";
import ItemCard from "@/components/ItemCard";

export default async function CategoryPage({ params, searchParams }) {
  const { slug } = await params;
  const { q } = await searchParams;
  const supabase = await createClient();
  const profile = await getSessionProfile();

  const { data: category } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .single();

  let query = supabase
    .from("item_catalog")
    .select("*")
    .eq("category_slug", slug)
    .eq("active", true)
    .order("code");

  if (q) {
    const term = buildIlikeTerm(q);
    query = query.or(
      `code.ilike.${term},name.ilike.${term},description.ilike.${term},size_cm.ilike.${term}`
    );
  }

  const { data: items } = await query;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-sm font-medium">{category?.name}</h1>
        {canEdit(profile) ? (
          <Link
            href={`/categories/${slug}/new`}
            className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white"
          >
            + Add item
          </Link>
        ) : null}
      </div>

      <SearchBar defaultValue={q} action={`/categories/${slug}`} placeholder={`Search ${category?.name || ""}…`} />

      <div className="mt-3 flex flex-col gap-2">
        {(items || []).map((item) => (
          <Link key={item.id} href={canEdit(profile) ? `/categories/${slug}/${item.id}` : "#"}>
            <ItemCard item={item} />
          </Link>
        ))}
        {items && items.length === 0 ? (
          <p className="py-8 text-center text-sm text-faint">No items in this category yet.</p>
        ) : null}
      </div>
    </div>
  );
}
