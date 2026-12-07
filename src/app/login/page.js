import LoginForm from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-lg font-medium">Project Shida</h1>
        <p className="mb-5 text-sm text-muted">Sign in to manage stock.</p>
        <LoginForm />
      </div>
    </div>
  );
}
