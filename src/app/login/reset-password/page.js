import Link from "next/link";
import { getSessionProfile } from "@/lib/auth";
import ResetPasswordForm from "./ResetPasswordForm";

export default async function ResetPasswordPage() {
  const profile = await getSessionProfile();

  return (
    <div className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-paper px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
        {profile ? (
          <>
            <h1 className="mb-1 text-center text-lg font-medium">Set a new password</h1>
            <p className="mb-5 text-center text-sm text-muted">Choose a new password for your account.</p>
            <ResetPasswordForm />
          </>
        ) : (
          <>
            <p className="mb-2 text-center text-sm font-medium">This link is invalid or has expired.</p>
            <p className="text-center text-sm">
              <Link href="/login/forgot" className="hover:underline">
                Request a new reset link
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
