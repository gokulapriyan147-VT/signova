"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, EmptyState } from "@/components/ui";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { AppNotification } from "@/lib/types";

export function NotificationList({ items }: { items: AppNotification[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function markRead(id: string) {
    const supabase = createClient();
    if (!supabase) return;
    setBusy(id);
    await supabase.from("notifications")
      .update({ is_read: true, read_at: new Date().toISOString() }).eq("id", id);
    setBusy(null);
    router.refresh();
  }
  if (items.length === 0) {
    return <EmptyState title="No notifications" body="New lessons and announcements from your teacher will appear here." />;
  }
  return (
    <ul className="space-y-4">
      {items.map((n) => (
        <li key={n.id} className={`glass rounded-3xl p-5 ${n.is_read ? "opacity-70" : "border-cyan-300/40"}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={n.is_read ? "slate" : "cyan"}>{n.is_read ? "Read" : "New"}</Badge>
            <span className="text-xs text-slate-400">{formatIST(n.created_at)}</span>
          </div>
          <h3 className="mt-2 font-semibold text-white">{n.title}</h3>
          {n.body ? <p className="mt-1 text-slate-300">{n.body}</p> : null}
          <div className="mt-4 flex flex-wrap gap-3">
            {n.related_lesson_id ? (
              <Link href={`/student/lessons/${n.related_lesson_id}`} className="btn-ghost !px-4 !py-2 text-sm">Open lesson</Link>
            ) : null}
            {n.related_announcement_id ? (
              <Link href="/announcements" className="btn-ghost !px-4 !py-2 text-sm">View announcements</Link>
            ) : null}
            {!n.is_read ? (
              <button type="button" className="btn-ghost !px-4 !py-2 text-sm" disabled={busy === n.id} onClick={() => markRead(n.id)}>
                Mark as read
              </button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
