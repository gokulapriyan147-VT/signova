import { AppShell } from "@/components/Nav";
import { SignLibrary, type SignEntryView } from "@/components/SignLibrary";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole, resolveMediaUrl } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { SignEntry } from "@/lib/types";

export default async function SignsPage() {
  const session = await requireRole();
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("sign_entries").select("*")
    .order("category").order("sort_order").order("term");
  const entries: SignEntryView[] = await Promise.all(
    ((data ?? []) as SignEntry[]).map(async (e) => ({
      ...e,
      resolvedMediaUrl: e.is_placeholder ? null : await resolveMediaUrl(e.media_url, "sign-media"),
    })),
  );
  return (
    <AppShell profile={session.profile}>
      <PageHeader
        title="Sign language library"
        sub="Indian Sign Language (ISL) terms with real demonstrations where available. Cards marked placeholder are waiting for verified media — we never generate sign gestures."
      />
      <p className="mb-6 text-slate-300">
        Official resource:{" "}
        <a className="text-cyan-300 hover:underline" href="https://islrtc.nic.in/" target="_blank" rel="noreferrer">
          ISLRTC — Indian Sign Language Research and Training Centre
        </a>{" "}
        (ISL Dictionary). Check reuse terms before copying any video into lessons.
      </p>
      <SignLibrary entries={entries} />
    </AppShell>
  );
}
