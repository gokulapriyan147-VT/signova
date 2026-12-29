"use client";
import { useMemo, useState } from "react";
import { Badge, EmptyState, inputCls } from "@/components/ui";
import { formatIST } from "@/lib/format";
import type { LoginActivity, SessionStatus } from "@/lib/types";

export function LoginHistory({ rows }: { rows: LoginActivity[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<SessionStatus | "all">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(() => rows.filter((r) => {
    if (status !== "all" && r.session_status !== status) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${r.username ?? ""} ${r.email} ${r.user_id ?? ""}`.toLowerCase().includes(q)) return false;
    const t = new Date(r.login_at).getTime();
    if (from && t < new Date(from).getTime()) return false;
    if (to && t > new Date(to).getTime() + 24 * 60 * 60 * 1000 - 1) return false;
    return true;
  }), [rows, query, status, from, to]);

  return (
    <div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="sr-only" htmlFor="lh-search">Search username, email or user ID</label>
          <input id="lh-search" type="search" placeholder="Search username, email, user ID…" className={inputCls}
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div>
          <label className="sr-only" htmlFor="lh-status">Filter by session status</label>
          <select id="lh-status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as SessionStatus | "all")}>
            <option value="all" className="bg-navy-800">All statuses</option>
            <option value="active" className="bg-navy-800">Active</option>
            <option value="logged_out" className="bg-navy-800">Logged out</option>
            <option value="failed" className="bg-navy-800">Failed attempts</option>
            <option value="expired" className="bg-navy-800">Expired</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-400" htmlFor="lh-from">From date</label>
          <input id="lh-from" type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-400" htmlFor="lh-to">To date</label>
          <input id="lh-to" type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <p className="mb-4 text-sm text-slate-400" aria-live="polite">
        {filtered.length} record{filtered.length === 1 ? "" : "s"} shown · all times IST (Asia/Kolkata)
      </p>
      {filtered.length === 0 ? (
        <EmptyState title="No matching records" body="Try widening the search or date range. Records are written when users sign in or out through the app." />
      ) : (
        <div className="glass overflow-x-auto rounded-3xl">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead><tr className="border-b border-white/10 text-slate-300">
              <th className="px-5 py-3 font-medium">User</th>
              <th className="px-5 py-3 font-medium">Login (IST)</th>
              <th className="px-5 py-3 font-medium">Logout (IST)</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Detail</th>
            </tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-b border-white/5 last:border-0">
                  <td className="px-5 py-3">
                    <span className="font-medium text-white">{r.username ?? "—"}</span>
                    <span className="block text-xs text-slate-400">{r.email}</span>
                    <span className="block text-xs text-slate-500">{r.user_id ? `ID ${r.user_id.slice(0, 8)}…` : "No user ID (unknown email)"}</span>
                  </td>
                  <td className="px-5 py-3 text-slate-200">{formatIST(r.login_at)}</td>
                  <td className="px-5 py-3 text-slate-200">{formatIST(r.logout_at)}</td>
                  <td className="px-5 py-3">
                    <Badge tone={r.session_status === "failed" ? "red" : r.session_status === "active" ? "green" : "slate"}>
                      {r.session_status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-5 py-3 text-slate-400">
                    {r.failure_reason ?? ""}
                    {r.ip_address ? <span className="block text-xs">{r.ip_address}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
