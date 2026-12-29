import Link from "next/link";
import { AppShell } from "@/components/Nav";
import { Badge, EmptyState, PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Lesson } from "@/lib/types";

export default async function TeacherPage() {
  const session = await requireRole(["teacher", "administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const query = supabase.from("lessons").select("*").order("created_at", { ascending: false });
  const { data } = session.profile.role === "administrator"
    ? await query
    : await query.eq("created_by", session.profile.id);
  const lessons = (data ?? []) as Lesson[];
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Teacher studio" sub="Create visual lessons and announcements for your class." />
      <div className="mb-8 flex flex-wrap gap-3">
        <Link href="/teacher/lessons/new" className="btn-primary">+ New lesson</Link>
        <Link href="/teacher/announcements/new" className="btn-ghost">+ New announcement</Link>
        <Link href="/teacher/progress" className="btn-ghost">Student progress</Link>
        <Link href="/live-captions" className="btn-ghost">🎙 Live captions</Link>
      </div>
      <h2 className="mb-4 text-xl font-semibold text-white">Your lessons</h2>
      {lessons.length === 0 ? (
        <EmptyState title="No lessons yet" body="Create your first visual lesson — draft it, add captions and flashcards, then publish for students." href="/teacher/lessons/new" cta="Create a lesson" />
      ) : (
        <ul className="glass divide-y divide-white/10 rounded-3xl">
          {lessons.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-white">{l.title}</p>
                <p className="text-sm text-slate-400">{l.subject ?? "No subject"} · updated {formatIST(l.updated_at)}</p>
              </div>
              <Badge tone={l.status === "published" ? "green" : l.status === "draft" ? "amber" : "slate"}>{l.status}</Badge>
              <Link href={`/student/lessons/${l.id}`} className="btn-ghost !px-4 !py-2 text-sm">Preview</Link>
              <Link href={`/teacher/lessons/${l.id}/edit`} className="btn-ghost !px-4 !py-2 text-sm">Edit</Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
