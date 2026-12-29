import Link from "next/link";
import { Badge } from "@/components/ui";
import type { Lesson, LessonProgress } from "@/lib/types";

export function LessonCard({ lesson, progress }: { lesson: Lesson; progress?: LessonProgress }) {
  return (
    <article className="glass flex h-full flex-col rounded-3xl p-6 transition hover:border-cyan-300/40">
      <div className="flex flex-wrap gap-2">
        {lesson.subject ? <Badge tone="violet">{lesson.subject}</Badge> : null}
        <Badge tone={lesson.status === "published" ? "green" : "amber"}>{lesson.status}</Badge>
        {progress ? (
          <Badge tone={progress.status === "completed" ? "green" : "cyan"}>
            {progress.status.replace("_", " ")} · {progress.progress_percent}%
          </Badge>
        ) : null}
      </div>
      <h3 className="mt-3 text-lg font-semibold text-white">{lesson.title}</h3>
      {lesson.description ? <p className="mt-1 line-clamp-3 text-slate-300">{lesson.description}</p> : null}
      <div className="mt-auto pt-5">
        <Link href={`/student/lessons/${lesson.id}`} className="btn-ghost !px-4 !py-2 text-sm">Open lesson</Link>
      </div>
    </article>
  );
}
