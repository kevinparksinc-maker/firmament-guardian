import { Link } from "wouter";
import { ShieldCheck } from "lucide-react";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 text-slate-200">
      <header className="space-y-3 border-b border-white/10 pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Privacy Notice</span>
        </div>
        <h1 className="font-serif text-3xl text-white sm:text-4xl">
          How The Absolute Handles Your Data
        </h1>
        <p className="text-sm leading-6 text-slate-400">
          Last updated: December 6, 2026
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">1. Birth Profiles &amp; Device Storage</h2>
        <p className="text-sm leading-7 text-slate-300">
          When you enter a birth date, time, or location to calculate a chart, that profile is stored in your
          browser&apos;s local storage for your current session so your observatory reloads smoothly without
          requiring an account. You can edit, switch, or clear your local birth profiles at any time on the{" "}
          <Link href="/profiles" className="text-cyan-300 underline hover:text-cyan-200">Saved Profiles</Link> page.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">2. Accounts &amp; Saved Archive</h2>
        <p className="text-sm leading-7 text-slate-300">
          If you create an account or sign in, your account credentials and any charts or readings you explicitly save
          are stored so you can revisit them across visits in your{" "}
          <Link href="/history" className="text-cyan-300 underline hover:text-cyan-200">Saved Archive</Link>.
          Passwords are hashed on the server and session cookies are marked HttpOnly and SameSite to protect against unauthorized access.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">3. AI Interpretation &amp; Location Requests</h2>
        <p className="text-sm leading-7 text-slate-300">
          When you request an AI interpretation, Horary response, or Master Interpreter chat reply, the calculated
          astrological evidence and your question are sent to our server and processed by the configured AI provider
          solely to generate your reading. City search queries are resolved via our geocoding endpoint to obtain
          coordinates and timezone identifiers.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">4. No Third-Party Ad Tracking</h2>
        <p className="text-sm leading-7 text-slate-300">
          The Absolute does not sell your birth data, readings, or questions to advertisers, and does not embed
          third-party advertising trackers or fake telemetry dashboards.
        </p>
      </section>

      <footer className="flex flex-wrap items-center gap-4 border-t border-white/10 pt-6 text-sm">
        <Link href="/" className="text-cyan-300 underline hover:text-cyan-200">
          Return to observatory
        </Link>
        <Link href="/terms" className="text-slate-300 underline hover:text-white">
          Read Terms of Use
        </Link>
      </footer>
    </main>
  );
}
