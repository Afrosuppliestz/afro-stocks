import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabaseServer";
import { getSessionProfile, canEdit } from "@/lib/auth";
import NewItemForm from "./NewItemForm";

export default async function QuickAddItemPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!canEdit(profile)) redirect("/");

  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("sort_order");
  const { data: warehouses } = await supabase.from("warehouses").select("*").order("sort_order");

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-3 text-sm font-medium">Add item</h1>
      <NewItemForm categories={categories || []} warehouses={warehouses || []} />
    </div>
  );
}