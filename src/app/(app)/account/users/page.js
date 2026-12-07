import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionProfile, isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabaseServer";
import UserRow from "./UserRow";

export default async function UsersPage() {
  const profile = await getSessionProfile();
  if (!profile) redirect("/login");
  if (!isAdmin(profile)) redirect("/account");

  const supabase = await createClient();
  const { data: users } = await supabase
    .from("profiles")
    .select("*")
    .order("display_name");

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="text-sm font-medium">Manage users</h1>
        <Link href="/account/users/new" className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white">
          + Add user
        </Link>
      </div>

      <div className="flex flex-col gap-3">
        {(users || []).map((u) => (
          <UserRow key={u.id} user={u} isSelf={u.id === profile.id} />
        ))}
      </div>
    </div>
  );
}
