import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/lib/types";

export interface SessionInfo {
  configured: boolean;
  userId: string | null;
  profile: Profile | null;
}

export async function getSession(): Promise<SessionInfo> {
  if (!isSupabaseConfigured) return { configured: false, userId: null, profile: null };
  const supabase = await createClient();
  if (!supabase) return { configured: false, userId: null, profile: null };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { configured: true, userId: null, profile: null };
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  return { configured: true, userId: user.id, profile: (data as Profile) ?? null };
}

/**
 * Guard for protected pages. Returns the session, or redirects to /login.
 * When Supabase is unconfigured the page renders a setup notice instead,
 * so callers check session.configured first.
 */
export async function requireRole(roles?: UserRole[]): Promise<SessionInfo> {
  const session = await getSession();
  if (!session.configured) return session;
  if (!session.userId || !session.profile) redirect("/login");
  if (roles && !roles.includes(session.profile.role)) redirect("/dashboard");
  return session;
}

/**
 * Resolve a stored media value to a playable URL. Values uploaded through
 * the app are storage paths in a private bucket, so they need a signed URL.
 * Full http(s) URLs (teacher-linked media) pass through unchanged.
 */
export async function resolveMediaUrl(
  value: string | null,
  bucket: "lesson-media" | "sign-media",
): Promise<string | null> {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const supabase = await createClient();
  if (!supabase) return null;
  const path = value.replace(new RegExp(`^${bucket}/`), "");
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}
