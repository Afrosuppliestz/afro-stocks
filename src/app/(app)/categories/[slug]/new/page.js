import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";
import ItemForm from "@/components/ItemForm";
import { createItem } from "@/lib/actions";

export default async function NewItemPage({ params }) {
  const { slug } = await params;

  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!canEdit(profile)) redirect(`/categories/${slug}`);

  const supabase = await createClient();
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");
  const { data: category } = await supabase.from("categories").select("name").eq("slug", slug).single();

  const boundCreate = createItem.bind(null, slug);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-3 text-sm font-medium">Add item — {category?.name}</h1>
      <ItemForm mode="new" categorySlug={slug} warehouses={warehouses || []} onSubmit={boundCreate} />
    </div>
  );
}
