import Link from "next/link";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";
import HomeSearch from "./HomeSearch";

export default async function HomeSearchPage() {
  const profile = await getSessionProfile();
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("sort_order");

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-2 flex items-center justify-between">
        {canEdit(profile) ? (
          <Link href="/items/new" className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white">
            + Add item
          </Link>
        ) : (
          <span />
        )}
      </div>
      <HomeSearch categories={categories || []} canEdit={canEdit(profile)} />
    </div>
  );
}
