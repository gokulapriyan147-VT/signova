"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inputCls, labelCls } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { announcementLabels, type AnnouncementType } from "@/lib/types";

export function AnnouncementForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [type, setType] = useState<AnnouncementType>("info");
  const [startsAt, setStartsAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setError(""); setMsg("");
    const starts = startsAt ? new Date(startsAt) : new Date();
    const expires = expiresAt ? new Date(expiresAt) : null;
    if (expires && expires <= starts) {
      setError("Expiry must be after the start time."); setBusy(false); return;
    }
    const { data, error } = await supabase.from("announcements").insert({
      title: title.trim(), body: body.trim() || null, type, is_active: true,
      starts_at: starts.toISOString(), expires_at: expires?.toISOString() ?? null,
      created_by: userId,
    }).select("id").single();
    if (error) { setError(error.message); setBusy(false); return; }
    // Visual notification for every student.
    const { data: students } = await supabase.from("profiles").select("id").eq("role", "student").limit(500);
    if (students && students.length > 0) {
      await supabase.from("notifications").insert(
        students.map((s) => ({
          user_id: s.id, title: title.trim(), body: body.trim() || null,
          type: "announcement", related_announcement_id: data.id,
        })),
      );
    }
    setBusy(false);
    setMsg("Announcement posted. Students can see it on their dashboard and notifications.");
    setTitle(""); setBody("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="glass max-w-2xl space-y-5 rounded-3xl p-8">
      <div><label className={labelCls} htmlFor="title">Title *</label>
        <input id="title" required className={inputCls} placeholder="e.g. Class starting in 5 minutes" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div><label className={labelCls} htmlFor="body">Message</label>
        <textarea id="body" rows={3} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)} /></div>
      <div><label className={labelCls} htmlFor="type">Type</label>
        <select id="type" className={inputCls} value={type} onChange={(e) => setType(e.target.value as AnnouncementType)}>
          {(Object.keys(announcementLabels) as AnnouncementType[]).map((t) => (
            <option key={t} value={t} className="bg-navy-800">{announcementLabels[t]}</option>
          ))}
        </select>
        {type === "emergency" ? (
          <p className="mt-2 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">
            Emergency announcements are shown in red with a warning label. Use only for real emergencies.
          </p>
        ) : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className={labelCls} htmlFor="startsAt">Show from (blank = now)</label>
          <input id="startsAt" type="datetime-local" className={inputCls} value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="expiresAt">Hide after (optional)</label>
          <input id="expiresAt" type="datetime-local" className={inputCls} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></div>
      </div>
      {error ? <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">{error}</p> : null}
      {msg ? <p role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">{msg}</p> : null}
      <button className="btn-primary" disabled={busy}>{busy ? "Posting…" : "Post announcement"}</button>
    </form>
  );
}
