import { LoginHistory } from "@/components/LoginHistory";
import { AppShell } from "@/components/Nav";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { LoginActivity } from "@/lib/types";

export default async function LoginHistoryPage() {
  const session = await requireRole(["administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("login_activity").select("*")
    .order("login_at", { ascending: false }).limit(500);
  return (
    <AppShell profile={session.profile}>
      <PageHeader
        title="Login history"
        sub="Successful logins, logouts and failed attempts. Written by server code only, so it cannot be forged from a browser. All times IST."
      />
      <LoginHistory rows={(data ?? []) as LoginActivity[]} />
    </AppShell>
  );
}
