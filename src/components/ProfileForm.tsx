"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Badge, inputCls, labelCls } from "@/components/ui";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name ?? "");
  const [username, setUsername] = useState(profile.username);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setMsg(""); setError("");
    const name = username.trim();
    if (name.length < 3 || name.length > 40) {
      setError("Username must be between 3 and 40 characters."); setBusy(false); return;
    }
    if (name.toLowerCase() !== profile.username.toLowerCase()) {
      const { data: available } = await supabase.rpc("username_available", { candidate: name });
      if (available === false) {
        setError("That username is already taken."); setBusy(false); return;
      }
    }
    // Role is deliberately not sent: only an administrator can change roles,
    // and the database guard trigger enforces that.
    const { error } = await supabase.from("profiles")
      .update({ full_name: fullName.trim() || null, username: name }).eq("id", profile.id);
    setBusy(false);
    if (error) setError(error.message);
    else { setMsg("Profile saved."); router.refresh(); }
  }

  return (
    <div className="glass max-w-xl rounded-3xl p-8">
      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone="cyan">{profile.role}</Badge>
        <Badge>{profile.email}</Badge>
        <Badge>Joined {formatIST(profile.created_at)}</Badge>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div><label className={labelCls} htmlFor="fullName">Full name</label>
          <input id="fullName" className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="username">Username</label>
          <input id="username" required className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} /></div>
        {error ? <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">{error}</p> : null}
        {msg ? <p role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">{msg}</p> : null}
        <button className="btn-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        <p className="text-sm text-slate-400">Your role can only be changed by an administrator.</p>
      </form>
    </div>
  );
}
