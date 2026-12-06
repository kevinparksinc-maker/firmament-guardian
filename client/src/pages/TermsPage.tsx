import { Link } from "wouter";
import { Scale } from "lucide-react";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 text-slate-200">
      <header className="space-y-3 border-b border-white/10 pb-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">
          <Scale className="h-4 w-4" aria-hidden="true" />
          <span>Terms of Use &amp; Symbolic Disclaimer</span>
        </div>
        <h1 className="font-serif text-3xl text-white sm:text-4xl">
          Terms of Use
        </h1>
        <p className="text-sm leading-6 text-slate-400">
          Last updated: December 6, 2026
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">1. Reflective &amp; Symbolic Purpose</h2>
        <p className="text-sm leading-7 text-slate-300">
          The Absolute provides astronomical calculations, traditional astrological frameworks, numerology, and
          AI-assisted reflective commentary for personal insight, cultural exploration, and educational interest.
          Readings are symbolic interpretations and are never guarantees or factual predictions of future outcomes.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">2. Not Professional Advice</h2>
        <p className="text-sm leading-7 text-slate-300">
          Nothing in The Absolute constitutes medical, mental-health, legal, financial, or investment advice. Always
          consult qualified licensed professionals before making healthcare, financial, legal, or life-safety decisions.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">3. Service Availability &amp; AI Outputs</h2>
        <p className="text-sm leading-7 text-slate-300">
          Deterministic chart calculations remain anchored to the documented calculation engine even if external AI
          synthesis is temporarily unavailable. AI-generated prose can be regenerated or reviewed alongside the raw
          calculated evidence ledger at any time.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl text-white">4. Responsible Use</h2>
        <p className="text-sm leading-7 text-slate-300">
          You agree not to abuse, automate excessive requests against, or attempt unauthorized access to private
          accounts or administrative routes.
        </p>
      </section>

      <footer className="flex flex-wrap items-center gap-4 border-t border-white/10 pt-6 text-sm">
        <Link href="/" className="text-cyan-300 underline hover:text-cyan-200">
          Return to observatory
        </Link>
        <Link href="/privacy" className="text-slate-300 underline hover:text-white">
          Read Privacy Notice
        </Link>
      </footer>
    </main>
  );
}
