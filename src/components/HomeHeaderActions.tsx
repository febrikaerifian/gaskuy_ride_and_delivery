"use client";
import { NotificationBell } from "./OrderNotifications";

export default function HomeHeaderActions() {
  return <NotificationBell onClick={() => window.dispatchEvent(new Event("gaskuy:open-notices"))} />;
}
