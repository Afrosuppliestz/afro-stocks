import Link from "next/link";
import ForgotPasswordForm from "./ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-paper px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-center text-lg font-medium">Forgot your password?</h1>
        <p className="mb-5 text-center text-sm text-muted">
          Admin accounts only. Enter your admin email and we&apos;ll send a reset link if it matches one.
        </p>
        <ForgotPasswordForm />
        <p className="mt-5 text-center text-xs text-muted">
          <Link href="/login" className="hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
