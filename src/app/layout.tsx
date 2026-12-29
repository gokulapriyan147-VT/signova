import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { TopNav } from "@/components/Nav";
import { getSession } from "@/lib/auth";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "SIGNOVA — Learn Without Barriers",
  description:
    "Smart Inclusive Classroom for students with hearing disabilities: sign language, real-time subtitles and visual learning. SDG 4 – Quality Education.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await getSession();
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cyan-400 focus:px-4 focus:py-2 focus:font-semibold focus:text-slate-900">
          Skip to content
        </a>
        <TopNav profile={profile} />
        {children}
        <footer className="mt-20 border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-8 text-sm text-slate-400 sm:px-6">
            <p><span className="font-semibold text-white">SIGNOVA</span> · Learn Without Barriers.</p>
            <p>SDG 4 – Quality Education · Smart Inclusive Classroom</p>
            <nav className="ml-auto flex gap-4" aria-label="Footer">
              <Link className="navlink" href="/signs">Sign library</Link>
              <Link className="navlink" href="/live-captions">Live captions</Link>
              <Link className="navlink" href="/login">Sign In</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
