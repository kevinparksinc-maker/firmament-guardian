import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, BookOpen, Diamond, MessageCircleQuestion, UserRound, Zap } from "lucide-react";
import type { UserProfileData } from "./NatalProfileBuilder";
import type { ChartResult } from "../../../server/astronomy";

const READING_VISITED_KEY = "fg:reading-visited";

type Props = {
  profile: UserProfileData | null;
  chart: ChartResult | null;
  calculating: boolean;
  onEditProfile: () => void;
  onCreateProfile?: () => void;
  onSwitchProfile?: () => void;
  onRefreshTransits?: () => void;
  savedProfiles?: UserProfileData[];
  onLoadProfile?: (profile: UserProfileData) => void;
};

export function ProfileHomeScreen({
  profile,
  calculating,
  onEditProfile,
  onCreateProfile,
}: Props) {
  const [hasVisitedReading, setHasVisitedReading] = useState(false);

  useEffect(() => {
    try {
      setHasVisitedReading(window.localStorage.getItem(READING_VISITED_KEY) === "1");
    } catch {
      setHasVisitedReading(false);
    }
  }, []);

  const cards = [
    {
      title: "Birth Chart",
      description: "Your planets, houses, and wheel in both sky frames.",
      href: "/chart",
      cta: "Open Chart",
      Icon: Diamond,
      requiresProfile: true,
    },
    {
      title: "Current Energy",
      description: "Today's sky meeting your natal chart in real time.",
      href: "/energy",
      cta: "Open Energy",
      Icon: Zap,
      requiresProfile: true,
    },
    {
      title: "Reading",
      description: "Summary, full explanation, story mode, life story, and evidence.",
      href: "/reading",
      cta: "Open Reading",
      Icon: BookOpen,
      requiresProfile: true,
    },
    {
      title: "Horary",
      description: "Ask a specific question and cast a chart for this moment.",
      href: "/horary",
      cta: "Open Horary",
      Icon: MessageCircleQuestion,
      requiresProfile: false,
    },
  ] as const;

  return (
    <section className="mx-auto max-w-4xl space-y-6 pb-10 text-slate-100">
      <header className="space-y-5 rounded-2xl border border-fuchsia-300/25 bg-[linear-gradient(135deg,#25133A_0%,#160D28_55%,#230E21_100%)] p-6 shadow-xl shadow-fuchsia-950/25 sm:p-8">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">
            The Absolute Observatory
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {profile ? `Welcome back, ${profile.name}` : "Your personal astrology observatory"}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-slate-200/90">
            {profile
              ? "Your chart is ready. Start with your reading, or jump straight into your chart, current energy, or a horary question."
              : "Enter your birth details once to unlock your birth chart, live cosmic weather, and complete reading."}
          </p>
          {profile && (
            <p className="pt-0.5 font-mono text-xs text-fuchsia-200/80 tabular-nums">
              {profile.date} · {profile.birthTimeUnknown ? "Time unknown" : profile.time} · {profile.location}
              {calculating ? " · Updating chart…" : ""}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {profile ? (
            <>
              <Link
                href="/reading"
                className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] px-5 py-2.5 text-sm font-semibold text-slate-950 transition-all hover:brightness-105"
              >
                <span>{hasVisitedReading ? "Continue your reading" : "View your reading"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-fuchsia-300/25 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:border-rose-300/50 hover:bg-white/[0.08]"
              >
                <UserRound className="h-4 w-4 text-rose-300" aria-hidden="true" />
                <span>Edit profile</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onCreateProfile}
              className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] px-5 py-2.5 text-sm font-semibold text-slate-950 transition-all hover:brightness-105"
            >
              <span>Create your birth profile</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ title, description, href, cta, Icon, requiresProfile }) => {
          const needsProfile = requiresProfile && !profile;
          return (
            <article
              key={title}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-fuchsia-300/20 bg-[linear-gradient(155deg,rgba(26,16,45,0.92),rgba(18,10,30,0.94))] p-5 transition-colors hover:border-rose-300/45"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-rose-300">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h2 className="font-serif text-xl font-semibold text-white">{title}</h2>
                </div>
                <p className="text-sm leading-6 text-slate-200/85">{description}</p>
              </div>
              <div>
                {needsProfile ? (
                  <button
                    type="button"
                    onClick={onCreateProfile}
                    className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-fuchsia-300/25 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-rose-300/50 hover:text-white"
                  >
                    <span>Create profile first</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={href}
                    className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-300/35 bg-gradient-to-r from-fuchsia-500/15 to-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-100 transition-colors hover:border-rose-300/60 hover:brightness-110"
                  >
                    <span>{cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-fuchsia-300/15 pt-4 text-sm text-slate-300">
        <span>Looking for saved profiles, synastry, or extra observatory tools?</span>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 font-semibold text-rose-300 hover:text-rose-200"
        >
          <span>More in Explore</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}
