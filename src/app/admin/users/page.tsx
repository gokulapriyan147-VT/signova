import { AdminUsers } from "@/components/AdminUsers";
import { AppShell } from "@/components/Nav";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export default async function AdminUsersPage() {
  const session = await requireRole(["administrator"]);
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  const supabase = (await createClient())!;
  const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(500);
  return (
    <AppShell profile={session.profile}>
      <PageHeader
        title="Users & roles"
        sub="Promote teachers and administrators here. New sign-ups always start as students; role changes take effect on next sign-in."
      />
      <AdminUsers users={(data ?? []) as Profile[]} currentUserId={session.profile.id} />
    </AppShell>
  );
}
