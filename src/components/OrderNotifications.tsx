"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, X, Bike, CheckCircle2, PackageCheck, Navigation } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Notice = { id: string; orderId: string; status: string; message: string; at: number; read?: boolean };
const KEY = "gaskuy_notices_v1";

function loadNotices(): Notice[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
function saveNotices(n: Notice[]) {
  localStorage.setItem(KEY, JSON.stringify(n.slice(0, 30)));
}
export function pushNotice(n: Notice) {
  const list = loadNotices();
  if (list.some((x) => x.id === n.id)) return;
  saveNotices([n, ...list]);
  window.dispatchEvent(new Event("gaskuy:notices"));
}

function messageFor(status: string, driverName?: string | null) {
  const who = driverName ? driverName : "Driver";
  switch (status) {
    case "accepted": return `Driver ditemukan! ${who} sedang menuju titik jemput/toko.`;
    case "driver_arrived":
    case "nearly_arrived": return `Bersiap! Drivermu (${who}) sudah hampir sampai / tiba di titik jemput.`;
    case "picking_up": return `${who} sudah tiba dan sedang menjemput pesananmu.`;
    case "picked_up":
    case "on_the_way":
    case "delivering": return "Pesananmu sedang dalam perjalanan menuju tujuan!";
    case "completed": return "Yeay! Pesanan selesai. Terima kasih telah menggunakan GasKuy.";
    case "cancelled": return "Pesanan dibatalkan. Silakan buat pesanan baru jika perlu.";
    default: return `Status pesanan diperbarui: ${status}.`;
  }
}

function iconFor(status: string) {
  if (status === "completed") return CheckCircle2;
  if (status === "delivering" || status === "on_the_way" || status === "picked_up") return Navigation;
  if (status === "picking_up" || status === "driver_arrived" || status === "nearly_arrived") return PackageCheck;
  return Bike;
}

export function NotificationBell({ onClick }: { onClick: () => void }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const sync = () => setCount(loadNotices().filter((n) => !n.read).length);
    sync();
    window.addEventListener("gaskuy:notices", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("gaskuy:notices", sync); window.removeEventListener("storage", sync); };
  }, []);
  return (
    <button onClick={onClick} className="relative w-10 h-10 rounded-2xl bg-white/20 flex items-center justify-center text-white" aria-label="Notifikasi">
      <Bell size={19} />
      {count > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[9px] font-extrabold flex items-center justify-center border-2 border-orange-500">{count}</span>}
    </button>
  );
}

export default function OrderNotifications({ userId }: { userId: string }) {
  const [toast, setToast] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notice[]>([]);
  const lastStatus = useRef<Record<string, string>>({});

  useEffect(() => {
    const sync = () => setItems(loadNotices());
    sync();
    window.addEventListener("gaskuy:notices", sync);
    return () => window.removeEventListener("gaskuy:notices", sync);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`cust-notif-${userId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "gaskuy", table: "orders", filter: `customer_id=eq.${userId}` }, async (payload) => {
        const row = payload.new as { id: string; status: string; driver_id?: string | null };
        if (!row?.id || !row?.status) return;
        if (lastStatus.current[row.id] === row.status) return;
        lastStatus.current[row.id] = row.status;
        let driverName: string | null = null;
        if (row.driver_id) {
          const { data } = await supabase.from("profiles").select("full_name").eq("id", row.driver_id).maybeSingle();
          driverName = (data as { full_name: string | null } | null)?.full_name ?? null;
        }
        const notice: Notice = { id: `${row.id}-${row.status}-${Date.now()}`, orderId: row.id, status: row.status, message: messageFor(row.status, driverName), at: Date.now(), read: false };
        pushNotice(notice);
        setToast(notice);
        try { navigator.vibrate?.([200, 100, 200]); } catch {}
        try {
          if (typeof Notification !== "undefined" && Notification.permission === "granted") {
            new Notification("GasKuy", { body: notice.message, icon: "/icons/icon-192.svg" });
          }
        } catch {}
        window.setTimeout(() => setToast((t) => (t?.id === notice.id ? null : t)), 6000);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const markRead = () => {
    const next = loadNotices().map((n) => ({ ...n, read: true }));
    saveNotices(next);
    setItems(next);
    window.dispatchEvent(new Event("gaskuy:notices"));
  };

  useEffect(() => {
    const handler = () => { setOpen(true); markRead(); };
    window.addEventListener("gaskuy:open-notices", handler);
    return () => window.removeEventListener("gaskuy:open-notices", handler);
  }, []);

  const Icon = toast ? iconFor(toast.status) : Bell;

  return (
    <>
      {toast && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[448px] z-[80] animate-slide-up">
          <div className="bg-white rounded-2xl shadow-xl border border-orange-100 p-4 flex gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0"><Icon size={20} /></div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold text-slate-900">Update Pesanan</p>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button onClick={() => setToast(null)} className="text-slate-400"><X size={16} /></button>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[70] bg-black/30" onClick={() => setOpen(false)}>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white rounded-b-3xl p-4 pt-5 shadow-xl max-h-[70vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2"><Bell size={18} className="text-orange-500" /><h3 className="text-sm font-extrabold text-slate-900">Notifikasi</h3></div>
              <button onClick={() => setOpen(false)} className="text-slate-400"><X size={18} /></button>
            </div>
            {items.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Belum ada notifikasi.</p>
            ) : items.map((n) => {
              const NIcon = iconFor(n.status);
              return (
                <div key={n.id} className="flex gap-3 py-3 border-b border-slate-50 last:border-0">
                  <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center shrink-0"><NIcon size={16} /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-700 leading-relaxed">{n.message}</p>
                    <p className="text-[9px] text-slate-400 mt-1">{new Date(n.at).toLocaleString("id-ID")} • #{n.orderId.slice(0, 8).toUpperCase()}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
