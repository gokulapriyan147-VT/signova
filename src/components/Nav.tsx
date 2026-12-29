import Link from "next/link";
import { SignOutButton } from "@/components/SignOutButton";
import type { Profile } from "@/lib/types";
import { roleHome } from "@/lib/types";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="SIGNOVA home">
      <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-blue-500 to-cyan-400 text-lg font-black text-white shadow-glow">S</span>
      <span className="text-lg font-bold tracking-wide text-white">SIGNOVA</span>
    </Link>
  );
}

export function TopNav({ profile }: { profile: Profile | null }) {
  return (
    <nav className="sticky top-0 z-40 border-b border-white/10 bg-ink/70 backdrop-blur-xl" aria-label="Main">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
        <Logo />
        <div className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link className="navlink" href="/#about">About</Link>
          <Link className="navlink" href="/#features">Features</Link>
          <Link className="navlink" href="/signs">Sign library</Link>
          <Link className="navlink" href="/live-captions">Live captions</Link>
          {profile ? (
            <>
              <Link className="navlink" href={roleHome[profile.role]}>Dashboard</Link>
              <span className="hidden text-slate-300 sm:inline">{profile.full_name || profile.username} · {profile.role}</span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link className="navlink" href="/login">Sign In</Link>
              <Link href="/register" className="btn-primary !px-4 !py-2">Get Started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

const linksByRole: Record<string, { href: string; label: string }[]> = {
  student: [
    { href: "/student", label: "My learning" },
    { href: "/signs", label: "Sign library" },
    { href: "/live-captions", label: "Live captions" },
    { href: "/announcements", label: "Announcements" },
    { href: "/notifications", label: "Notifications" },
    { href: "/profile", label: "Profile" },
  ],
  teacher: [
    { href: "/teacher", label: "Teacher studio" },
    { href: "/teacher/lessons/new", label: "New lesson" },
    { href: "/teacher/announcements/new", label: "New announcement" },
    { href: "/teacher/progress", label: "Student progress" },
    { href: "/signs", label: "Sign library" },
    { href: "/live-captions", label: "Live captions" },
    { href: "/announcements", label: "Announcements" },
    { href: "/notifications", label: "Notifications" },
    { href: "/profile", label: "Profile" },
  ],
  administrator: [
    { href: "/admin", label: "Admin overview" },
    { href: "/admin/users", label: "Users & roles" },
    { href: "/admin/login-history", label: "Login history" },
    { href: "/teacher", label: "Teacher studio" },
    { href: "/signs", label: "Sign library" },
    { href: "/live-captions", label: "Live captions" },
    { href: "/announcements", label: "Announcements" },
    { href: "/profile", label: "Profile" },
  ],
};

export function AppShell({ profile, children }: { profile: Profile; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
      <aside className="shrink-0 lg:w-56" aria-label="Section navigation">
        <div className="glass rounded-3xl p-4">
          <p className="px-2 text-sm font-semibold text-white">{profile.full_name || profile.username}</p>
          <p className="px-2 text-xs capitalize text-cyan-300">{profile.role}</p>
          <ul className="mt-4 flex flex-wrap gap-1 lg:flex-col">
            {linksByRole[profile.role].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="block rounded-xl px-3 py-2 text-sm text-slate-200 transition hover:bg-white/10 hover:text-white">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main id="main" className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
