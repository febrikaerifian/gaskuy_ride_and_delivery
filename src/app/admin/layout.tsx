import BottomNav from "@/components/BottomNav";
import { getCurrentProfile } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin") redirect("/");
  return (
    <div className="pb-20 min-h-screen bg-slate-50">
      {children}
      <BottomNav role="admin" />
    </div>
  );
}
