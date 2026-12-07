import { requireProfile, isAdmin, canEdit } from "@/lib/auth";
import Link from "next/link";
import AccountForm from "./AccountForm";
import NotificationEmailForm from "./NotificationEmailForm";
import VersionFooter from "@/components/VersionFooter";

export default async function AccountPage() {
  const profile = await requireProfile();

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-sm font-medium">Your account</h1>
        <div className="flex flex-wrap gap-2">
          {canEdit(profile) ? (
            <Link href="/account/activity" className="rounded-lg border border-line-strong px-3 py-1.5 text-xs">
              Activity log
            </Link>
          ) : null}
          {isAdmin(profile) ? (
            <>
              <Link href="/account/import" className="rounded-lg border border-line-strong px-3 py-1.5 text-xs">
                Import data
              </Link>
              <Link href="/account/users" className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white">
                Manage users
              </Link>
            </>
          ) : null}
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-line bg-white p-4 text-sm">
        <div className="flex justify-between py-1">
          <span className="text-muted">Name</span>
          <span>{profile.display_name}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-muted">Username</span>
          <span>{profile.username}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-muted">Role</span>
          <span className="capitalize">{profile.role.replace("_", " ")}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-muted">Notification email</span>
          <span>{profile.notification_email || "Not set"}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-muted">Phone</span>
          <span>{profile.phone || "Not set"}</span>
        </div>
      </div>

      <h2 className="mb-2 text-xs font-medium text-muted">Change notification email</h2>
      <NotificationEmailForm currentEmail={profile.notification_email} />

      <h2 className="mt-4 mb-2 text-xs font-medium text-muted">Change password</h2>
      <AccountForm />

      <VersionFooter />
    </div>
  );
}
