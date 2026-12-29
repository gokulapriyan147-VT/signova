import { AppShell } from "@/components/Nav";
import { ProfileForm } from "@/components/ProfileForm";
import { PageHeader, SetupNotice } from "@/components/ui";
import { requireRole } from "@/lib/auth";

export default async function ProfilePage() {
  const session = await requireRole();
  if (!session.configured || !session.profile) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  return (
    <AppShell profile={session.profile}>
      <PageHeader title="Profile" sub="Your SIGNOVA account details." />
      <ProfileForm profile={session.profile} />
    </AppShell>
  );
}
