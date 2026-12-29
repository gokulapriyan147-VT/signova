"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton({ className = "btn-ghost" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    // Record logout in login_activity before the session disappears.
    try {
      await fetch("/api/auth/login-activity", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "logout" }),
      });
    } catch { /* audit write must never block sign-out */ }
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }
  return (
    <button type="button" onClick={signOut} disabled={busy} className={className}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
