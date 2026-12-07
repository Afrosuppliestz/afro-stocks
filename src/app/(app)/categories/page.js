import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, isAdmin } from "@/lib/auth";

export default async function CategoriesIndexPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order");

  const profile = await getSessionProfile();

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-mono text-[11px] tracking-wider text-faint uppercase">Categories</h1>
        {isAdmin(profile) ? (
          <Link
            href="/categories/new"
            className="rounded-[10px] bg-ink px-3 py-1.5 text-xs font-medium text-white"
          >
            + Add category
          </Link>
        ) : null}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {(categories || []).map((c) => (
          <Link
            key={c.id}
            href={`/categories/${c.slug}`}
            className="rounded-2xl border border-line bg-white px-3 py-4 text-center text-sm hover:border-line-strong"
          >
            {c.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
