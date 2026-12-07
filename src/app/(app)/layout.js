import { requireProfile } from "@/lib/auth";
import NavShell from "@/components/NavShell";

export default async function AppLayout({ children }) {
  const profile = await requireProfile();
  return <NavShell profile={profile}>{children}</NavShell>;
}
