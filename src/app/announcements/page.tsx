import { AppShell } from "@/components/Nav";
import { AnnouncementCard, EmptyState, PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Announcement } from "@/lib/types";

export default async function AnnouncementsPage() {
  const session = await requireRole();
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("announcements").select("*")
    .order("starts_at", { ascending: false }).limit(50);
  const rows = (data ?? []) as Announcement[];
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Visual announcements" sub="Class updates you can see. Times are shown in IST." />
      {rows.length === 0 ? (
        <EmptyState title="No announcements right now" body="When your teacher posts a visual announcement, it will appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((a) => <AnnouncementCard key={a.id} a={a} />)}
        </div>
      )}
    </AppShell>
  );
}
