import Link from "next/link";
import { Flashcards } from "@/components/Flashcards";
import { Reveal } from "@/components/Reveal";
import { SetupNotice } from "@/components/ui";
import { isSupabaseConfigured } from "@/lib/env";

const features = [
  { icon: "🤟", title: "Sign language library", body: "Searchable ISL terms by category — alphabet, numbers, classroom words, greetings and phrases — with real, licensed media or clearly labelled placeholders. Never generated gestures." },
  { icon: "💬", title: "Live captions", body: "The teacher's speech becomes large, readable text in real time using your browser's speech recognition, with a typing fallback when a microphone is not available." },
  { icon: "🎬", title: "Visual lessons", body: "Video lessons with caption tracks, images and flashcards, so every idea can be seen, not only heard." },
  { icon: "🔔", title: "Visual announcements", body: "Class starting, break time, assignment reminders and emergencies appear on screen. No information is sound-only." },
  { icon: "📈", title: "Progress you can see", body: "Students track completed lessons and recent learning; teachers see class progress at a glance." },
  { icon: "🛡️", title: "Safe roles", body: "Student, teacher and administrator accounts with database-level security rules and an IST login history for administrators." },
];

const sampleCards = [
  { front: "What does SDG 4 stand for?", back: "Quality Education — inclusive, equitable learning for everyone." },
  { front: "Sample: Which sense does SIGNOVA design for first?", back: "Sight — captions, signs, pictures and visual alerts." },
  { front: "Sample: What appears when class is about to start?", back: "A visual announcement on screen, not only a bell." },
];

export default function LandingPage() {
  return (
    <main id="main">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
        <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-600/40 via-blue-500/30 to-cyan-400/40 blur-3xl" />
        <div className="relative mx-auto max-w-4xl text-center">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-300">SIGNOVA · Smart Inclusive Classroom</p>
            <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-tight text-white sm:text-7xl">
              Education Without <span className="grad-text">Communication Barriers.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
              An inclusive learning platform that connects students and teachers through sign
              language, real-time subtitles and visual learning experiences.
            </p>
            <p className="mt-4 text-base font-medium text-violet-300">Learn Without Barriers.</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link href="/signs" className="btn-primary">Explore Learning</Link>
              <Link href="/register" className="btn-ghost">Get Started</Link>
              <Link href="/login" className="btn-ghost">Sign In</Link>
            </div>
          </Reveal>
          {!isSupabaseConfigured ? <div className="mt-12 text-left"><SetupNotice /></div> : null}
        </div>
      </section>

      {/* About */}
      <section id="about" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <h2 className="text-3xl font-bold text-white sm:text-4xl">A classroom everyone can follow</h2>
          <p className="mt-4 max-w-3xl text-lg text-slate-300">
            SIGNOVA is built for students with hearing disabilities and the teachers who teach
            them. Lessons, announcements and spoken words are turned into signs, captions,
            pictures and clear visual signals, so nobody has to guess what was said.
          </p>
        </Reveal>
      </section>

      {/* Mission / SDG 4 */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="mission-h">
        <Reveal>
          <div className="glass rounded-[2rem] p-8 sm:p-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-cyan-300">Our mission</p>
            <h2 id="mission-h" className="mt-3 text-3xl font-bold text-white">SDG 4 — Quality Education</h2>
            <p className="mt-4 max-w-3xl text-slate-300">
              The United Nations Sustainable Development Goal 4 asks for inclusive, equitable
              quality education for all. SIGNOVA works toward that goal in one concrete place:
              the everyday classroom, where communication access decides who gets to learn.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="features-h">
        <Reveal><h2 id="features-h" className="text-3xl font-bold text-white sm:text-4xl">Key features</h2></Reveal>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <article className="glass h-full rounded-3xl p-6 transition hover:border-cyan-300/40">
                <p aria-hidden className="text-3xl">{f.icon}</p>
                <h3 className="mt-4 text-lg font-semibold text-white">{f.title}</h3>
                <p className="mt-2 text-slate-300">{f.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="how-h">
        <Reveal><h2 id="how-h" className="text-3xl font-bold text-white sm:text-4xl">How it works</h2></Reveal>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ["1. Teacher teaches visually", "Lessons are published with captioned video, images and flashcards. Announcements appear on screen."],
            ["2. Speech becomes text", "During class, live captions turn the teacher's voice into large readable text students can follow."],
            ["3. Students learn and track", "Students open lessons, practise signs, flip flashcards and watch their progress grow."],
          ].map(([t, b], i) => (
            <Reveal key={t} delay={i * 0.08}>
              <li className="glass h-full rounded-3xl p-6">
                <h3 className="font-semibold text-white">{t}</h3>
                <p className="mt-2 text-slate-300">{b}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Interactive preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="preview-h">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <h2 id="preview-h" className="text-3xl font-bold text-white sm:text-4xl">Try a flashcard</h2>
            <p className="mt-4 text-slate-300">
              Visual flashcards are part of every lesson. Flip this sample set, then sign in to
              learn from your teacher's real lessons and the sign library.
            </p>
            <Link href="/register" className="btn-primary mt-6">Create your account</Link>
          </Reveal>
          <Reveal delay={0.1}><Flashcards cards={sampleCards} sample /></Reveal>
        </div>
      </section>

      {/* Benefits */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="benefits-h">
        <Reveal><h2 id="benefits-h" className="text-3xl font-bold text-white sm:text-4xl">Benefits</h2></Reveal>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <Reveal>
            <article className="glass h-full rounded-3xl p-8">
              <h3 className="text-xl font-semibold text-cyan-200">For students</h3>
              <ul className="mt-4 space-y-2 text-slate-200">
                <li>Follow every lesson through captions, signs and pictures.</li>
                <li>Never miss an announcement — alerts are visual.</li>
                <li>Practise signs anytime with search and categories.</li>
                <li>See your own progress and recent lessons.</li>
              </ul>
            </article>
          </Reveal>
          <Reveal delay={0.08}>
            <article className="glass h-full rounded-3xl p-8">
              <h3 className="text-xl font-semibold text-violet-200">For teachers</h3>
              <ul className="mt-4 space-y-2 text-slate-200">
                <li>Publish visual lessons with captions in minutes.</li>
                <li>Speak naturally — live captions support your class.</li>
                <li>Send visual announcements, including emergencies.</li>
                <li>Check student progress without extra paperwork.</li>
              </ul>
            </article>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <Reveal>
          <div className="rounded-[2rem] bg-gradient-to-r from-violet-600/50 via-blue-600/40 to-cyan-500/40 p-10 text-center backdrop-blur-xl">
            <h2 className="text-3xl font-bold text-white">Learn Without Barriers.</h2>
            <p className="mx-auto mt-3 max-w-xl text-slate-100">Create a free student account and open your first visual lesson.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn-primary bg-white !bg-none font-bold text-slate-900">Get Started</Link>
              <Link href="/login" className="btn-ghost">Sign In</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
