"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inputCls, labelCls } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Lesson, LessonStatus } from "@/lib/types";

async function uploadIfChosen(
  supabase: NonNullable<ReturnType<typeof createClient>>,
  userId: string,
  file: File | null,
): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${userId}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from("lesson-media").upload(path, file);
  if (error) throw new Error(`Upload failed for ${file.name}: ${error.message}. Have the storage policies been run? See supabase/storage-policies.sql.`);
  return path; // stored as a private-bucket path; the app signs it for playback
}

export function LessonForm({ userId, lesson }: { userId: string; lesson?: Lesson }) {
  const router = useRouter();
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [description, setDescription] = useState(lesson?.description ?? "");
  const [subject, setSubject] = useState(lesson?.subject ?? "");
  const [content, setContent] = useState(lesson?.content ?? "");
  const [videoUrl, setVideoUrl] = useState(lesson?.video_url ?? "");
  const [imageUrl, setImageUrl] = useState(lesson?.image_url ?? "");
  const [subtitleUrl, setSubtitleUrl] = useState(lesson?.subtitle_url ?? "");
  const [subtitleLanguage, setSubtitleLanguage] = useState(lesson?.subtitle_language ?? "en");
  const [status, setStatus] = useState<LessonStatus>(lesson?.status ?? "draft");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setError(""); setMsg("");
    try {
      const form = e.currentTarget as HTMLFormElement;
      const videoFile = (form.elements.namedItem("videoFile") as HTMLInputElement)?.files?.[0] ?? null;
      const imageFile = (form.elements.namedItem("imageFile") as HTMLInputElement)?.files?.[0] ?? null;
      const subtitleFile = (form.elements.namedItem("subtitleFile") as HTMLInputElement)?.files?.[0] ?? null;
      const [upVideo, upImage, upSubtitle] = await Promise.all([
        uploadIfChosen(supabase, userId, videoFile),
        uploadIfChosen(supabase, userId, imageFile),
        uploadIfChosen(supabase, userId, subtitleFile),
      ]);
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        subject: subject.trim() || null,
        content: content.trim() || null,
        video_url: upVideo ?? (videoUrl.trim() || null),
        image_url: upImage ?? (imageUrl.trim() || null),
        subtitle_url: upSubtitle ?? (subtitleUrl.trim() || null),
        subtitle_language: subtitleLanguage.trim() || "en",
        status,
        published_at: status === "published" ? (lesson?.published_at ?? new Date().toISOString()) : lesson?.published_at ?? null,
      };
      let lessonId = lesson?.id;
      if (lesson) {
        const { error } = await supabase.from("lessons").update(payload).eq("id", lesson.id);
        if (error) throw new Error(error.message);
      } else {
        const { data, error } = await supabase.from("lessons")
          .insert({ ...payload, created_by: userId }).select("id").single();
        if (error) throw new Error(error.message);
        lessonId = data.id;
      }
      // Notify students about a newly published lesson (visual notification).
      if (status === "published" && lesson?.status !== "published" && lessonId) {
        const { data: students } = await supabase.from("profiles").select("id").eq("role", "student").limit(500);
        if (students && students.length > 0) {
          await supabase.from("notifications").insert(
            students.map((s) => ({
              user_id: s.id, title: `New lesson: ${payload.title}`,
              body: payload.description, type: "lesson", related_lesson_id: lessonId,
            })),
          );
        }
      }
      setMsg(status === "published" ? "Lesson published. Students can see it now." : "Lesson saved as draft. Only you and administrators can see it.");
      router.refresh();
      if (!lesson) router.push("/teacher");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass max-w-3xl space-y-5 rounded-3xl p-8">
      <div><label className={labelCls} htmlFor="title">Lesson title *</label>
        <input id="title" required className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className={labelCls} htmlFor="subject">Subject / category</label>
          <input id="subject" className={inputCls} placeholder="e.g. Science" value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="status">Status</label>
          <select id="status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as LessonStatus)}>
            <option value="draft" className="bg-navy-800">Draft (only you)</option>
            <option value="published" className="bg-navy-800">Published (students)</option>
            <option value="archived" className="bg-navy-800">Archived</option>
          </select></div>
      </div>
      <div><label className={labelCls} htmlFor="description">Short description</label>
        <textarea id="description" rows={2} className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      <div>
        <label className={labelCls} htmlFor="content">Lesson notes &amp; flashcards</label>
        <textarea id="content" rows={8} className={inputCls} value={content} onChange={(e) => setContent(e.target.value)}
          placeholder={"Write the lesson in clear, visual language.\n\nAdd flashcards, one per line:\nFlashcard: What is photosynthesis? | Plants making food from sunlight"} />
        <p className="mt-1 text-sm text-slate-400">Lines starting with <code>Flashcard: Question | Answer</code> become interactive flashcards for students.</p>
      </div>

      <fieldset className="space-y-4 rounded-2xl border border-white/10 p-5">
        <legend className="px-2 font-medium text-white">Media — upload or link</legend>
        <p className="text-sm text-slate-400">Uploads go to the private <code>lesson-media</code> bucket. Or paste a link you control. Leave blank for a text-only lesson.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelCls} htmlFor="videoFile">Upload video</label>
            <input id="videoFile" name="videoFile" type="file" accept="video/*" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="videoUrl">…or video URL / stored path</label>
            <input id="videoUrl" className={inputCls} value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} /></div>
          <div><label className={labelCls} htmlFor="imageFile">Upload image</label>
            <input id="imageFile" name="imageFile" type="file" accept="image/*" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="imageUrl">…or image URL / stored path</label>
            <input id="imageUrl" className={inputCls} value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} /></div>
          <div><label className={labelCls} htmlFor="subtitleFile">Upload captions (.vtt)</label>
            <input id="subtitleFile" name="subtitleFile" type="file" accept=".vtt,text/vtt" className={inputCls} /></div>
          <div><label className={labelCls} htmlFor="subtitleUrl">…or caption URL / stored path</label>
            <input id="subtitleUrl" className={inputCls} value={subtitleUrl} onChange={(e) => setSubtitleUrl(e.target.value)} /></div>
        </div>
        <div className="max-w-xs"><label className={labelCls} htmlFor="subtitleLanguage">Caption language code</label>
          <input id="subtitleLanguage" className={inputCls} placeholder="en or ta" value={subtitleLanguage} onChange={(e) => setSubtitleLanguage(e.target.value)} /></div>
      </fieldset>

      {error ? <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">{error}</p> : null}
      {msg ? <p role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">{msg}</p> : null}
      <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : lesson ? "Save lesson" : "Create lesson"}</button>
    </form>
  );
}
