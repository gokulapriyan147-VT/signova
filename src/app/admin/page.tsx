import Link from "next/link";
import { AppShell } from "@/components/Nav";
import { Badge, PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { LoginActivity } from "@/lib/types";

export default async function AdminPage() {
  const session = await requireRole(["administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const counts = await Promise.all(
    ["profiles", "lessons", "announcements", "sign_entries"].map(async (table) => {
      const { count } = await supabase.from(table).select("id", { count: "exact", head: true });
      return count ?? 0;
    }),
  );
  const { data: recent } = await supabase.from("login_activity").select("*")
    .order("login_at", { ascending: false }).limit(8);
  const labels = ["Registered users", "Lessons", "Announcements", "Sign entries"];
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Admin overview" sub="Users, roles and login activity for SIGNOVA." />
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {labels.map((label, i) => (
          <div key={label} className="glass rounded-3xl p-5">
            <p className="text-3xl font-bold text-white">{counts[i]}</p>
            <p className="mt-1 text-sm text-slate-300">{label}</p>
          </div>
        ))}
      </div>
      <div className="mb-10 flex flex-wrap gap-3">
        <Link href="/admin/users" className="btn-primary">Manage users &amp; roles</Link>
        <Link href="/admin/login-history" className="btn-ghost">Login history (IST)</Link>
        <Link href="/teacher" className="btn-ghost">Teacher studio</Link>
      </div>
      <h2 className="mb-4 text-xl font-semibold text-white">Recent login activity</h2>
      {(recent?.length ?? 0) === 0 ? (
        <p className="glass rounded-3xl p-6 text-slate-300">No login activity recorded yet. Rows appear after users sign in through the app (the service-role key must be set in <code>.env.local</code>).</p>
      ) : (
        <ul className="glass divide-y divide-white/10 rounded-3xl">
          {(recent as LoginActivity[]).map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <span className="font-medium text-white">{r.username ?? r.email}</span>
              <Badge tone={r.session_status === "failed" ? "red" : r.session_status === "active" ? "green" : "slate"}>{r.session_status.replace("_", " ")}</Badge>
              <span className="text-sm text-slate-400">{formatIST(r.login_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
