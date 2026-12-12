import { FloatingInterpreter } from "./FloatingInterpreter";
import type { ReactNode } from "react";
import { Link } from "wouter";
import { GuardianNavigation } from "./GuardianNavigation";
import { PrimaryProfileNavigation } from "./PrimaryProfileNavigation";
import "./CelestialCommandShell.css";
import "./PremiumObservatory.css";

export function CelestialCommandShell({ children }: { children: ReactNode }) {
  return (
    <div className="fg-command-shell flex flex-col">
      {/* Consistent luxury header across ALL pages */}
      <GuardianNavigation />

      {/* Main content viewport with room for mobile bottom dock */}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[100] focus:rounded-xl focus:bg-slate-900 focus:p-3 focus:text-cyan-100">Skip to content</a>
      <div id="main-content" tabIndex={-1} className="relative z-[1] flex min-w-0 flex-1 flex-col pb-32 md:pb-20">
        <div className="fg-command-main mx-auto w-full max-w-[1520px] flex-1 px-4 py-5 sm:px-6">
          {children}
        </div>
        <footer className="mx-auto mt-10 w-full max-w-[1520px] border-t border-white/10 px-4 py-6 text-xs text-slate-400 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl leading-relaxed">
              The Absolute provides astronomical calculations and symbolic interpretation for personal reflection. Readings are not medical, legal, mental-health, or financial advice.
            </p>
            <nav aria-label="Legal and observatory links" className="flex flex-wrap items-center gap-4 shrink-0">
              <Link href="/explore" className="hover:text-white underline-offset-4 hover:underline">Explore</Link>
              <Link href="/privacy" className="hover:text-white underline-offset-4 hover:underline">Privacy</Link>
              <Link href="/terms" className="hover:text-white underline-offset-4 hover:underline">Terms</Link>
            </nav>
          </div>
        </footer>
      </div>

      {/* Mobile-only thumb dock navigation */}
      <PrimaryProfileNavigation />
      <FloatingInterpreter />
    </div>
  );
}