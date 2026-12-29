import Link from "next/link";
import type { ReactNode } from "react";
import { announcementLabels, type Announcement } from "@/lib/types";
import { formatIST } from "@/lib/format";

export function SetupNotice() {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-amber-300/40 bg-amber-400/10 p-8 text-left" role="status">
      <h2 className="text-xl font-semibold text-amber-200">Supabase is not connected yet</h2>
      <p className="mt-3 text-slate-200">
        This page needs your Supabase project keys before it can load real data.
        Nothing is being faked in the meantime.
      </p>
      <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-200">
        <li>Copy <code className="rounded bg-white/10 px-1">.env.example</code> to <code className="rounded bg-white/10 px-1">.env.local</code>.</li>
        <li>Fill in the project URL, publishable (anon) key and secret (service-role) key from Supabase Dashboard → Project Settings → API Keys.</li>
        <li>Restart <code className="rounded bg-white/10 px-1">npm run dev</code>.</li>
      </ol>
      <p className="mt-4 text-sm text-slate-300">Full steps are in the project README. Never paste the secret key into chat or commit <code>.env.local</code>.</p>
    </div>
  );
}

export function PageHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
      {sub ? <p className="mt-2 max-w-2xl text-slate-300">{sub}</p> : null}
    </header>
  );
}

export function EmptyState({ title, body, href, cta }: { title: string; body: string; href?: string; cta?: string }) {
  return (
    <div className="glass rounded-3xl p-8 text-center">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-slate-300">{body}</p>
      {href && cta ? (
        <Link href={href} className="btn-primary mt-5 inline-flex">{cta}</Link>
      ) : null}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "cyan" | "violet" | "red" | "amber" | "green" }) {
  const tones: Record<string, string> = {
    slate: "bg-white/10 text-slate-200 border-white/15",
    cyan: "bg-cyan-400/15 text-cyan-200 border-cyan-300/30",
    violet: "bg-violet-400/15 text-violet-200 border-violet-300/30",
    red: "bg-red-500/20 text-red-100 border-red-400/40",
    amber: "bg-amber-400/15 text-amber-200 border-amber-300/30",
    green: "bg-emerald-400/15 text-emerald-200 border-emerald-300/30",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function AnnouncementCard({ a }: { a: Announcement }) {
  const emergency = a.type === "emergency";
  return (
    <article className={`rounded-3xl border p-5 ${emergency ? "border-red-400/60 bg-red-500/15" : "glass"}`} aria-label={`${announcementLabels[a.type]} announcement`}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={emergency ? "red" : "cyan"}>{emergency ? "⚠ " : ""}{announcementLabels[a.type]}</Badge>
        <span className="text-xs text-slate-400">{formatIST(a.starts_at)}{a.expires_at ? ` → ${formatIST(a.expires_at)}` : ""}</span>
        {!a.is_active ? <Badge tone="amber">Inactive</Badge> : null}
      </div>
      <h3 className="mt-3 text-lg font-semibold text-white">{a.title}</h3>
      {a.body ? <p className="mt-1 whitespace-pre-wrap text-slate-200">{a.body}</p> : null}
    </article>
  );
}

export const inputCls =
  "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder:text-slate-400 outline-none focus:border-cyan-300 focus:ring-2 focus:ring-cyan-400/40";
export const labelCls = "mb-1.5 block text-sm font-medium text-slate-200";
