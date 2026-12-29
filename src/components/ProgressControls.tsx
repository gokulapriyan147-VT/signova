"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { LessonProgress } from "@/lib/types";

/** Marks the lesson as accessed on open, and lets the student set progress. */
export function ProgressControls({ lessonId, studentId, initial }: {
  lessonId: string; studentId: string; initial: LessonProgress | null;
}) {
  const router = useRouter();
  const [percent, setPercent] = useState(initial?.progress_percent ?? 0);
  const [msg, setMsg] = useState("");
  const touched = useRef(false);

  useEffect(() => {
    if (touched.current) return;
    touched.current = true;
    const supabase = createClient();
    if (!supabase) return;
    supabase.from("lesson_progress").upsert(
      {
        student_id: studentId, lesson_id: lessonId,
        status: initial?.status === "completed" ? "completed" : "in_progress",
        progress_percent: initial?.progress_percent ?? 10,
        last_accessed_at: new Date().toISOString(),
      },
      { onConflict: "student_id,lesson_id" },
    ).then(() => router.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(value: number) {
    const supabase = createClient();
    if (!supabase) return;
    setPercent(value);
    const { error } = await supabase.from("lesson_progress").upsert(
      {
        student_id: studentId, lesson_id: lessonId,
        status: value >= 100 ? "completed" : value > 0 ? "in_progress" : "not_started",
        progress_percent: value,
        last_accessed_at: new Date().toISOString(),
        completed_at: value >= 100 ? new Date().toISOString() : null,
      },
      { onConflict: "student_id,lesson_id" },
    );
    setMsg(error ? "Could not save progress. Try again." : value >= 100 ? "Lesson marked complete. Well done!" : "Progress saved.");
    router.refresh();
  }

  return (
    <section className="glass rounded-3xl p-6" aria-labelledby="progress-h">
      <h2 id="progress-h" className="font-semibold text-white">Your progress</h2>
      <label className="mt-4 block text-sm text-slate-300" htmlFor="percent">
        How much of this lesson have you finished? <span className="font-semibold text-white">{percent}%</span>
      </label>
      <input id="percent" type="range" min={0} max={100} step={10} value={percent}
        onChange={(e) => setPercent(Number(e.target.value))} className="mt-2 w-full accent-cyan-400" />
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="btn-ghost" onClick={() => save(percent)}>Save progress</button>
        <button type="button" className="btn-primary !px-5 !py-2.5" onClick={() => save(100)}>Mark complete</button>
      </div>
      {msg ? <p role="status" className="mt-3 text-sm text-cyan-200">{msg}</p> : null}
    </section>
  );
}
