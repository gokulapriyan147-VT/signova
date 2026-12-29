import { AnnouncementForm } from "@/components/AnnouncementForm";
import { AppShell } from "@/components/Nav";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function NewAnnouncementPage() {
  const session = await requireRole(["teacher", "administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="New announcement" sub="A visual message for every student — never sound-only." />
      <AnnouncementForm userId={session.profile.id} />
    </AppShell>
  );
}
