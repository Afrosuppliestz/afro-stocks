import { redirect } from "next/navigation";
import { getSessionProfile, isAdmin } from "@/lib/auth";
import NewCategoryForm from "./NewCategoryForm";

export default async function NewCategoryPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!isAdmin(profile)) redirect("/categories");

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-3 text-sm font-medium">Add category</h1>
      <NewCategoryForm />
    </div>
  );
}
