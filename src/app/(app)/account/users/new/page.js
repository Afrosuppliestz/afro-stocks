import { redirect } from "next/navigation";
import { getSessionProfile, isAdmin } from "@/lib/auth";
import NewUserForm from "./NewUserForm";

export default async function NewUserPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!isAdmin(profile)) redirect("/account");

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-3 text-sm font-medium">Add user</h1>
      <NewUserForm />
    </div>
  );
}
