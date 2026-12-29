import { redirect } from "next/navigation";
import { SetupNotice } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { roleHome } from "@/lib/types";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session.configured) {
    return <main id="main" className="mx-auto max-w-3xl px-4 py-14"><SetupNotice /></main>;
  }
  if (!session.profile) redirect("/login");
  redirect(roleHome[session.profile.role]);
}
