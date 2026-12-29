import Link from "next/link";
import { notFound } from "next/navigation";
import { Flashcards } from "@/components/Flashcards";
import { AppShell } from "@/components/Nav";
import { ProgressControls } from "@/components/ProgressControls";
import { Badge, SetupNotice } from "@/components/ui";
import { requireRole, resolveMediaUrl } from "@/lib/auth";
import { formatIST, lessonBody, parseFlashcards } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Lesson, LessonProgress } from "@/lib/types";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireRole();
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("lessons").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const lesson = data as Lesson;
  const { data: progress } = await supabase.from("lesson_progress").select("*")
    .eq("student_id", session.profile.id).eq("lesson_id", id).maybeSingle();

  const [videoUrl, imageUrl, subtitleUrl] = await Promise.all([
    resolveMediaUrl(lesson.video_url, "lesson-media"),
    resolveMediaUrl(lesson.image_url, "lesson-media"),
    resolveMediaUrl(lesson.subtitle_url, "lesson-media"),
  ]);
  const cards = parseFlashcards(lesson.content);
  const body = lessonBody(lesson.content);

  return (
    <AppShell profile={session.profile}>
      <Link href="/student" className="text-sm text-cyan-300 hover:underline">← Back to my learning</Link>
      <header className="mb-6 mt-3">
        <div className="flex flex-wrap gap-2">
          {lesson.subject ? <Badge tone="violet">{lesson.subject}</Badge> : null}
          <Badge tone={lesson.status === "published" ? "green" : "amber"}>{lesson.status}</Badge>
          {lesson.published_at ? <span className="text-xs text-slate-400">Published {formatIST(lesson.published_at)}</span> : null}
        </div>
        <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl">{lesson.title}</h1>
        {lesson.description ? <p className="mt-2 max-w-3xl text-slate-300">{lesson.description}</p> : null}
      </header>

      <div className="space-y-8">
        {videoUrl ? (
          <figure>
            <video controls playsInline className="aspect-video w-full rounded-3xl border border-white/10 bg-black" src={videoUrl} poster={imageUrl ?? undefined}>
              {subtitleUrl ? (
                <track kind="captions" src={subtitleUrl} srcLang={lesson.subtitle_language} label={lesson.subtitle_language} default />
              ) : null}
            </video>
            <figcaption className="mt-2 text-sm text-slate-400">
              {subtitleUrl ? "Captions are available — use the CC button in the player." : "No caption file has been added to this video yet."}
            </figcaption>
          </figure>
        ) : imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt={`Illustration for ${lesson.title}`} className="w-full rounded-3xl border border-white/10 object-cover" />
        ) : null}

        {body ? (
          <section className="glass rounded-3xl p-6" aria-labelledby="content-h">
            <h2 id="content-h" className="font-semibold text-white">Lesson notes</h2>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-200">{body}</p>
          </section>
        ) : null}

        {cards.length > 0 ? (
          <section aria-labelledby="cards-h">
            <h2 id="cards-h" className="mb-4 text-xl font-semibold text-white">Flashcards</h2>
            <Flashcards cards={cards} />
          </section>
        ) : null}

        <ProgressControls lessonId={lesson.id} studentId={session.profile.id} initial={(progress as LessonProgress) ?? null} />
      </div>
    </AppShell>
  );
}
