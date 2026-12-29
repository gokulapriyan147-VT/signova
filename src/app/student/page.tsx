import Link from "next/link";
import { AppShell } from "@/components/Nav";
import { LessonCard } from "@/components/LessonCards";
import { AnnouncementCard, EmptyState, PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Announcement, Lesson, LessonProgress } from "@/lib/types";

export default async function StudentPage() {
  const session = await requireRole(["student", "teacher", "administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const [{ data: lessons }, { data: progress }, { data: announcements }, { data: unread }] =
    await Promise.all([
      supabase.from("lessons").select("*").eq("status", "published")
        .order("sort_order").order("created_at", { ascending: false }),
      supabase.from("lesson_progress").select("*").eq("student_id", session.profile.id)
        .order("last_accessed_at", { ascending: false }),
      supabase.from("announcements").select("*").order("starts_at", { ascending: false }).limit(5),
      supabase.from("notifications").select("id").eq("user_id", session.profile.id).eq("is_read", false),
    ]);
  const lessonRows = (lessons ?? []) as Lesson[];
  const progressRows = (progress ?? []) as LessonProgress[];
  const byLesson = new Map(progressRows.map((p) => [p.lesson_id, p]));
  const recent = progressRows
    .map((p) => ({ p, lesson: lessonRows.find((l) => l.id === p.lesson_id) }))
    .filter((r) => r.lesson)
    .slice(0, 4);
  const completed = progressRows.filter((p) => p.status === "completed").length;

  return (
    <AppShell profile={session.profile}>
      <PageHeader
        title={`Hello, ${session.profile.full_name || session.profile.username}`}
        sub="Your visual lessons, announcements and progress — all in one place."
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          ["Published lessons", String(lessonRows.length)],
          ["Lessons completed", String(completed)],
          ["Unread notifications", String(unread?.length ?? 0)],
        ].map(([label, value]) => (
          <div key={label} className="glass rounded-3xl p-5">
            <p className="text-3xl font-bold text-white">{value}</p>
            <p className="mt-1 text-sm text-slate-300">{label}</p>
          </div>
        ))}
      </div>

      {(announcements?.length ?? 0) > 0 ? (
        <section aria-labelledby="ann-h" className="mb-10">
          <h2 id="ann-h" className="mb-4 text-xl font-semibold text-white">Latest announcements</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {(announcements as Announcement[]).map((a) => <AnnouncementCard key={a.id} a={a} />)}
          </div>
        </section>
      ) : null}

      {recent.length > 0 ? (
        <section aria-labelledby="recent-h" className="mb-10">
          <h2 id="recent-h" className="mb-4 text-xl font-semibold text-white">Recently accessed</h2>
          <ul className="glass divide-y divide-white/10 rounded-3xl">
            {recent.map(({ p, lesson }) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <Link href={`/student/lessons/${lesson!.id}`} className="font-medium text-white hover:text-cyan-300">{lesson!.title}</Link>
                <span className="text-sm text-slate-400">{p.progress_percent}% · {formatIST(p.last_accessed_at)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="lessons-h">
        <h2 id="lessons-h" className="mb-4 text-xl font-semibold text-white">Lessons</h2>
        {lessonRows.length === 0 ? (
          <EmptyState title="No published lessons yet" body="When your teacher publishes a lesson, it will appear here. Meanwhile, explore the sign library." href="/signs" cta="Open sign library" />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {lessonRows.map((l) => <LessonCard key={l.id} lesson={l} progress={byLesson.get(l.id)} />)}
          </div>
        )}
      </section>
    </AppShell>
  );
}
