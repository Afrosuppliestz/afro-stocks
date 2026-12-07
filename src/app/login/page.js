import Image from "next/image";
import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
        <div className="mb-1 flex flex-col items-center">
          <Image src="/logo-lockup.png" alt="Afro Supplies" width={123} height={78} className="h-14 w-auto" priority />
          <h1 className="mt-2 text-lg font-medium">Stocks</h1>
        </div>
        <p className="mb-5 text-center text-sm text-muted">Sign in to manage stock.</p>
        <LoginForm />
      </div>
    </div>
  );
}
