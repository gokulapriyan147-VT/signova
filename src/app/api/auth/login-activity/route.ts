import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Writes login_activity rows with the service-role key (server only).
 * Clients can never write this table directly (no RLS write policies),
 * so audit history cannot be forged or erased from the browser.
 * Passwords and tokens are never accepted or stored here.
 */

// Basic in-memory rate limit (per instance). For multi-instance production,
// move this to a shared store or your host's rate limiting.
const hits = new Map<string, { count: number; resetAt: number }>();
function rateLimited(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

function clientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  return ip && /^[0-9a-fA-F:.]+$/.test(ip) ? ip : null;
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (rateLimited(ip ?? "unknown")) {
    return NextResponse.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }
  const admin = createAdminClient();
  if (!admin) {
    // Unconfigured (no keys yet): report honestly, never pretend it recorded.
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  let body: { event?: string; email?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null;

  if (body.event === "failed") {
    const email = String(body.email ?? "").trim().toLowerCase().slice(0, 254);
    if (!email || !email.includes("@")) {
      return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
    }
    const { data: profile } = await admin
      .from("profiles").select("id, username").ilike("email", email).maybeSingle();
    const { error } = await admin.from("login_activity").insert({
      user_id: profile?.id ?? null,
      username: profile?.username ?? null,
      email,
      session_status: "failed",
      failure_reason: "invalid_credentials",
      ip_address: ip,
      user_agent: userAgent,
    });
    if (error) return NextResponse.json({ ok: false }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (body.event === "login" || body.event === "logout") {
    // Identity comes from the verified session cookie, never from the body.
    const supabase = await createClient();
    if (!supabase) return NextResponse.json({ ok: false }, { status: 503 });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ ok: false, error: "no_session" }, { status: 401 });

    if (body.event === "login") {
      const { data: profile } = await admin
        .from("profiles").select("username, email").eq("id", user.id).maybeSingle();
      const { error } = await admin.from("login_activity").insert({
        user_id: user.id,
        username: profile?.username ?? null,
        email: profile?.email ?? user.email ?? "",
        session_status: "active",
        ip_address: ip,
        user_agent: userAgent,
      });
      if (error) return NextResponse.json({ ok: false }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    const { data: latest } = await admin
      .from("login_activity").select("id")
      .eq("user_id", user.id).eq("session_status", "active")
      .order("login_at", { ascending: false }).limit(1).maybeSingle();
    if (latest) {
      await admin.from("login_activity")
        .update({ logout_at: new Date().toISOString(), session_status: "logged_out" })
        .eq("id", latest.id);
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });
}
