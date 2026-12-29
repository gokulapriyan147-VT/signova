"use client";
import { useMemo, useState } from "react";
import { Badge, inputCls } from "@/components/ui";
import { formatIST } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Profile, UserRole } from "@/lib/types";

export function AdminUsers({ users, currentUserId }: { users: Profile[]; currentUserId: string }) {
  const [rows, setRows] = useState(users);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const filtered = useMemo(() => rows.filter((u) =>
    (roleFilter === "all" || u.role === roleFilter) &&
    (`${u.username} ${u.full_name ?? ""} ${u.email}`.toLowerCase().includes(query.trim().toLowerCase())),
  ), [rows, query, roleFilter]);

  async function changeRole(user: Profile, role: UserRole) {
    if (user.id === currentUserId && role !== "administrator") {
      setError("You cannot demote your own administrator account here. Ask another administrator.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setError(""); setMsg("");
    const { error } = await supabase.from("profiles").update({ role }).eq("id", user.id);
    if (error) { setError(error.message); return; }
    setRows((prev) => prev.map((u) => (u.id === user.id ? { ...u, role } : u)));
    setMsg(`${user.username} is now ${role}. It takes effect on their next sign-in.`);
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <div className="flex-1">
          <label className="sr-only" htmlFor="user-search">Search users</label>
          <input id="user-search" type="search" placeholder="Search username, name or email…" className={inputCls}
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div>
          <label className="sr-only" htmlFor="role-filter">Filter by role</label>
          <select id="role-filter" className={inputCls} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as UserRole | "all")}>
            <option value="all" className="bg-navy-800">All roles</option>
            <option value="student" className="bg-navy-800">Students</option>
            <option value="teacher" className="bg-navy-800">Teachers</option>
            <option value="administrator" className="bg-navy-800">Administrators</option>
          </select>
        </div>
      </div>
      {msg ? <p role="status" className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">{msg}</p> : null}
      {error ? <p role="alert" className="mb-4 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">{error}</p> : null}
      <p className="mb-4 text-sm text-slate-400" aria-live="polite">{filtered.length} user{filtered.length === 1 ? "" : "s"} shown</p>
      <div className="glass overflow-x-auto rounded-3xl">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead><tr className="border-b border-white/10 text-slate-300">
            <th className="px-5 py-3 font-medium">User</th>
            <th className="px-5 py-3 font-medium">Email</th>
            <th className="px-5 py-3 font-medium">Joined (IST)</th>
            <th className="px-5 py-3 font-medium">Role</th>
          </tr></thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-b border-white/5 last:border-0">
                <td className="px-5 py-3">
                  <span className="font-medium text-white">{u.full_name || u.username}</span>
                  <span className="block text-xs text-slate-400">@{u.username} · {u.id.slice(0, 8)}…</span>
                </td>
                <td className="px-5 py-3 text-slate-200">{u.email}</td>
                <td className="px-5 py-3 text-slate-300">{formatIST(u.created_at)}</td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Badge tone={u.role === "administrator" ? "violet" : u.role === "teacher" ? "cyan" : "slate"}>{u.role}</Badge>
                    <label className="sr-only" htmlFor={`role-${u.id}`}>Change role for {u.username}</label>
                    <select id={`role-${u.id}`} className="rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-white"
                      value={u.role} onChange={(e) => changeRole(u, e.target.value as UserRole)}>
                      <option value="student" className="bg-navy-800">student</option>
                      <option value="teacher" className="bg-navy-800">teacher</option>
                      <option value="administrator" className="bg-navy-800">administrator</option>
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
