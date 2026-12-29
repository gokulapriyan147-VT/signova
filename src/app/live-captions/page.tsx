import { LiveCaptions } from "@/components/LiveCaptions";
import { AppShell } from "@/components/Nav";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function LiveCaptionsPage() {
  const session = await requireRole();
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  return (
    <AppShell profile={session.profile}>
      <PageHeader
        title="Live captions"
        sub="Real speech-to-text from your device microphone, shown in large readable text. If recognition is unavailable, the page says so and offers typing instead."
      />
      <LiveCaptions />
    </AppShell>
  );
}
