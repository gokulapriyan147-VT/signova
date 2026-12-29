import { AppShell } from "@/components/Nav";
import { Badge, EmptyState, PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Lesson, LessonProgress, Profile } from "@/lib/types";

export default async function TeacherProgressPage() {
  const session = await requireRole(["teacher", "administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const [{ data: progress }, { data: lessons }, { data: students }] = await Promise.all([
    supabase.from("lesson_progress").select("*").order("last_accessed_at", { ascending: false }).limit(200),
    supabase.from("lessons").select("id, title"),
    supabase.from("profiles").select("id, username, full_name, email").eq("role", "student"),
  ]);
  const rows = (progress ?? []) as LessonProgress[];
  const lessonTitle = new Map(((lessons ?? []) as Pick<Lesson, "id" | "title">[]).map((l) => [l.id, l.title]));
  const studentName = new Map(
    ((students ?? []) as Pick<Profile, "id" | "username" | "full_name" | "email">[])
      .map((s) => [s.id, s.full_name || s.username]),
  );
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Student progress" sub="Latest lesson activity across your class. Times in IST." />
      {rows.length === 0 ? (
        <EmptyState title="No progress yet" body="When students open published lessons, their progress will appear here." />
      ) : (
        <div className="glass overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-white/10 text-slate-300">
              <th className="px-5 py-3 font-medium">Student</th>
              <th className="px-5 py-3 font-medium">Lesson</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Progress</th>
              <th className="px-5 py-3 font-medium">Last accessed (IST)</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-white/5 last:border-0">
                  <td className="px-5 py-3 text-white">{studentName.get(r.student_id) ?? r.student_id.slice(0, 8)}</td>
                  <td className="px-5 py-3 text-slate-200">{lessonTitle.get(r.lesson_id) ?? "Lesson"}</td>
                  <td className="px-5 py-3"><Badge tone={r.status === "completed" ? "green" : "cyan"}>{r.status.replace("_", " ")}</Badge></td>
                  <td className="px-5 py-3 text-slate-200">{r.progress_percent}%</td>
                  <td className="px-5 py-3 text-slate-300">{formatIST(r.last_accessed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
