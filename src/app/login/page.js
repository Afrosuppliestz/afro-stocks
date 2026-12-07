import Image from "next/image";
import LoginForm from "./LoginForm";
import CurrentYear from "./CurrentYear";

export default function LoginPage() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-paper px-4">
      <div className="flex flex-1 items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
          <div className="mb-1 flex flex-col items-center">
            <Image src="/logo-lockup.png" alt="Afro Supplies" width={123} height={78} className="h-14 w-auto" priority />
            <h1 className="mt-2 text-lg font-medium">Stocks</h1>
          </div>
          <p className="mb-5 text-center text-sm text-muted">Sign in to manage stock.</p>
          <LoginForm />
        </div>
      </div>
      <footer className="pb-4 text-center text-xs text-faint" suppressHydrationWarning>
        <a href="https://afro.co.tz/" target="_blank" rel="noopener noreferrer" className="hover:underline">
          Afro Supplies (T) LTD
        </a>{" "}
        © <CurrentYear />. All Rights Reserved.
      </footer>
    </div>
  );
}
