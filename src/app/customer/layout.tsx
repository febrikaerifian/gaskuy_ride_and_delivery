import BottomNav from "@/components/BottomNav";
import OrderNotifications from "@/components/OrderNotifications";
import { getCurrentProfile } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "customer") redirect("/");
  return (
    <div className="pb-20 min-h-screen bg-slate-50">
      <OrderNotifications userId={profile.id} />
      {children}
      <BottomNav role="customer" />
    </div>
  );
}
