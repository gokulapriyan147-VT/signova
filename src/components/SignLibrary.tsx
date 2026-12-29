"use client";
import { useMemo, useState } from "react";
import { Badge, EmptyState, inputCls } from "@/components/ui";
import { signCategoryLabels, type SignCategory, type SignEntry } from "@/lib/types";

export interface SignEntryView extends SignEntry { resolvedMediaUrl: string | null }

const categories = Object.keys(signCategoryLabels) as SignCategory[];

export function SignLibrary({ entries }: { entries: SignEntryView[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SignCategory | "all">("all");
  const filtered = useMemo(() => entries.filter((e) =>
    (category === "all" || e.category === category) &&
    e.term.toLowerCase().includes(query.trim().toLowerCase()),
  ), [entries, query, category]);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <label className="sr-only" htmlFor="sign-search">Search signs</label>
          <input id="sign-search" type="search" placeholder="Search a word, letter or number…"
            className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button type="button" onClick={() => setCategory("all")}
            aria-pressed={category === "all"}
            className={`rounded-full border px-4 py-2 text-sm transition ${category === "all" ? "border-cyan-300 bg-cyan-400/20 text-white" : "border-white/15 bg-white/5 text-slate-200 hover:border-cyan-300/50"}`}>
            All
          </button>
          {categories.map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)} aria-pressed={category === c}
              className={`rounded-full border px-4 py-2 text-sm transition ${category === c ? "border-cyan-300 bg-cyan-400/20 text-white" : "border-white/15 bg-white/5 text-slate-200 hover:border-cyan-300/50"}`}>
              {signCategoryLabels[c]}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-4 text-sm text-slate-400" aria-live="polite">{filtered.length} sign{filtered.length === 1 ? "" : "s"} shown</p>

      {filtered.length === 0 ? (
        <EmptyState title="No signs match" body="Try a different spelling or category. If the library is empty, your teacher or administrator can seed it with the included SQL file." />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e) => (
            <article key={e.id} className="glass flex h-full flex-col rounded-3xl p-5">
              <div className="flex flex-wrap gap-2">
                <Badge tone="cyan">{e.sign_language}</Badge>
                <Badge>{signCategoryLabels[e.category]}</Badge>
                {e.is_placeholder ? <Badge tone="amber">Placeholder media</Badge> : null}
              </div>
              <h3 className="mt-3 text-xl font-semibold text-white">{e.term}</h3>
              {e.description ? <p className="mt-1 text-slate-300">{e.description}</p> : null}
              <div className="mt-4">
                {e.is_placeholder || !e.resolvedMediaUrl ? (
                  <div className="flex min-h-32 items-center justify-center rounded-2xl border border-dashed border-amber-300/40 bg-amber-400/5 p-4 text-center text-sm text-amber-200">
                    Sign video coming soon. We only show real, verified sign demonstrations — never generated gestures.
                  </div>
                ) : e.media_type === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={e.resolvedMediaUrl} alt={`${e.sign_language} sign for ${e.term}`} className="w-full rounded-2xl object-cover" />
                ) : (
                  <video controls playsInline className="aspect-video w-full rounded-2xl bg-black" src={e.resolvedMediaUrl} />
                )}
              </div>
              {(e.source_name || e.license) ? (
                <p className="mt-3 text-xs text-slate-400">
                  Source: {e.source_url ? <a className="text-cyan-300 hover:underline" href={e.source_url} target="_blank" rel="noreferrer">{e.source_name ?? e.source_url}</a> : e.source_name}
                  {e.license ? ` · ${e.license}` : ""}
                </p>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
