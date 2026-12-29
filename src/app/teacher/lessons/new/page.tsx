import { LessonForm } from "@/components/LessonForm";
import { AppShell } from "@/components/Nav";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function NewLessonPage() {
  const session = await requireRole(["teacher", "administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="New lesson" sub="Draft it first, add captions and flashcards, then publish when ready." />
      <LessonForm userId={session.profile.id} />
    </AppShell>
  );
}
