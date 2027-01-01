import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import AdminShellNav from "./AdminShellNav";


export const dynamic = "force-dynamic";

export default async function AdminWebLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/admin-web/login");
  if (profile.role !== "admin") redirect("/admin-web/login?error=not_admin");
  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      <AdminShellNav name={profile.full_name || "Admin"} />
      <main className="flex-1 min-w-0 overflow-x-hidden">
        <div className="p-6 lg:p-8 max-w-[1500px] mx-auto">{children}</div>
      </main>
    </div>
  );
}
