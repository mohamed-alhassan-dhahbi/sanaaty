"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { espaceRequest } from "@/lib/espace-client";

export function MarkAllNotificationsReadButton({
  unreadCount,
}: {
  unreadCount: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (unreadCount <= 0) {
    return null;
  }

  async function handleMarkAll() {
    setBusy(true);
    await espaceRequest("notifications/read-all", { method: "POST" });
    setBusy(false);
    window.dispatchEvent(new Event("sanaaty:notifications-updated"));
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={busy}
      onClick={handleMarkAll}
    >
      {busy ? "Mise à jour…" : "Tout marquer comme lu"}
    </Button>
  );
}

export function MarkNotificationReadButton({
  id,
  read,
}: {
  id: string;
  read: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (read) {
    return null;
  }

  async function handleMarkOne() {
    setBusy(true);
    await espaceRequest(`notifications/${id}/read`, { method: "PATCH" });
    setBusy(false);
    window.dispatchEvent(new Event("sanaaty:notifications-updated"));
    router.refresh();
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleMarkOne}
      className="cursor-pointer text-xs font-medium text-brand-primary hover:underline disabled:opacity-50"
    >
      {busy ? "…" : "Marquer comme lu"}
    </button>
  );
}
