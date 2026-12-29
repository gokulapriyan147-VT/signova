"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SetupNotice, inputCls, labelCls } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";

function record(event: "login" | "failed", email?: string) {
  // Fire-and-forget audit write; never blocks or breaks auth.
  fetch("/api/auth/login-activity", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event, email }),
  }).catch(() => {});
}

function Shell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto max-w-md px-4 py-14">
      <div className="glass rounded-[2rem] p-8">
        <h1 className="text-3xl font-bold text-white">{title}</h1>
        <p className="mt-2 text-slate-300">{sub}</p>
        <div className="mt-7">{isSupabaseConfigured ? children : <SetupNotice />}</div>
      </div>
    </main>
  );
}

function ErrorText({ msg }: { msg: string }) {
  return msg ? <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">{msg}</p> : null;
}
function OkText({ msg }: { msg: string }) {
  return msg ? <p role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-100">{msg}</p> : null;
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setError("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      record("failed", email.trim());
      setError("Sign-in failed. Check your email and password and try again.");
      setBusy(false);
      return;
    }
    record("login");
    const next = params.get("next");
    router.push(next && next.startsWith("/") ? next : "/dashboard");
    router.refresh();
  }
  return (
    <Shell title="Sign In" sub="Welcome back to SIGNOVA.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className={labelCls} htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="password">Password</label>
          <input id="password" type="password" required autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <ErrorText msg={error} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
        <p className="text-center text-sm text-slate-300">
          <Link className="text-cyan-300 hover:underline" href="/forgot-password">Forgot password?</Link>
          {" · "}New here? <Link className="text-cyan-300 hover:underline" href="/register">Get Started</Link>
        </p>
      </form>
    </Shell>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setError(""); setOk("");
    const name = username.trim();
    if (name.length < 3 || name.length > 40) {
      setError("Username must be between 3 and 40 characters."); setBusy(false); return;
    }
    const { data: available } = await supabase.rpc("username_available", { candidate: name });
    if (available === false) {
      setError("That username is already taken. Please choose another."); setBusy(false); return;
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: {
        data: { username: name, full_name: fullName.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    if (error) { setError(error.message); setBusy(false); return; }
    if (data.session) {
      record("login");
      router.push("/dashboard"); router.refresh();
    } else {
      setOk("Account created. Please check your email to confirm, then sign in.");
      setBusy(false);
    }
  }
  return (
    <Shell title="Get Started" sub="Create your SIGNOVA student account.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className={labelCls} htmlFor="fullName">Full name</label>
          <input id="fullName" autoComplete="name" className={inputCls} value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="username">Username</label>
          <input id="username" required autoComplete="username" className={inputCls} value={username} onChange={(e) => setUsername(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div><label className={labelCls} htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={6} autoComplete="new-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <ErrorText msg={error} /><OkText msg={ok} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        <p className="text-sm text-slate-300">
          Every new account starts as a <strong className="text-white">student</strong>. Teachers:
          register here, then ask your administrator to promote your account to teacher.
        </p>
        <p className="text-center text-sm text-slate-300">Already registered? <Link className="text-cyan-300 hover:underline" href="/login">Sign In</Link></p>
      </form>
    </Shell>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setError(""); setOk("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setBusy(false);
    if (error) setError(error.message);
    else setOk("If an account exists for that email, a password reset link is on its way. Check your inbox.");
  }
  return (
    <Shell title="Forgot password" sub="We will email you a secure reset link.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className={labelCls} htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <ErrorText msg={error} /><OkText msg={ok} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        <p className="text-center text-sm text-slate-300"><Link className="text-cyan-300 hover:underline" href="/login">Back to Sign In</Link></p>
      </form>
    </Shell>
  );
}

export function ResetForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true); setError("");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setError(error.message + " Open the reset link from your email again if it has expired."); setBusy(false); return; }
    router.push("/dashboard"); router.refresh();
  }
  return (
    <Shell title="Set a new password" sub="Choose a password you have not used here before.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className={labelCls} htmlFor="password">New password</label>
          <input id="password" type="password" required minLength={6} autoComplete="new-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <ErrorText msg={error} />
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button>
      </form>
    </Shell>
  );
}
