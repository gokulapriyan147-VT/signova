import { notFound } from "next/navigation";
import { LessonForm } from "@/components/LessonForm";
import { AppShell } from "@/components/Nav";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Lesson } from "@/lib/types";

export default async function EditLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole(["teacher", "administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("lessons").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const lesson = data as Lesson;
  if (lesson.created_by !== session.profile.id && session.profile.role !== "administrator") notFound();
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Edit lesson" sub={lesson.title} />
      <LessonForm userId={session.profile.id} lesson={lesson} />
    </AppShell>
  );
}
