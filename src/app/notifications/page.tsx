import { AppShell } from "@/components/Nav";
import { NotificationList } from "@/components/NotificationList";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AppNotification } from "@/lib/types";

export default async function NotificationsPage() {
  const session = await requireRole();
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("notifications").select("*")
    .eq("user_id", session.profile.id).order("created_at", { ascending: false }).limit(50);
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Notifications" sub="Visual updates for you. Nothing here depends on sound." />
      <NotificationList items={(data ?? []) as AppNotification[]} />
    </AppShell>
  );
}
