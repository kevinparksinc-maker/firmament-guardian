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
      <header className="space-y-5 rounded-2xl border border-[#D9B66F]/25 bg-[linear-gradient(135deg,#0F172A,#080C17)] p-6 sm:p-8">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D9B66F]">
            The Absolute Observatory
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {profile ? `Welcome back, ${profile.name}` : "Your personal astrology observatory"}
          </h1>
          <p className="max-w-xl text-sm leading-6 text-slate-300">
            {profile
              ? "Your chart is ready. Start with your reading, or jump straight into your chart, current energy, or a horary question."
              : "Enter your birth details once to unlock your birth chart, live cosmic weather, and complete reading."}
          </p>
          {profile && (
            <p className="pt-0.5 font-mono text-xs text-slate-400 tabular-nums">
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
                className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-[#D9B66F] px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-[#e5c787]"
              >
                <span>{hasVisitedReading ? "Continue your reading" : "View your reading"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-white/[0.03] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-[#D9B66F]/45 hover:text-white"
              >
                <UserRound className="h-4 w-4" aria-hidden="true" />
                <span>Edit profile</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onCreateProfile}
              className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-[#D9B66F] px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-[#e5c787]"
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
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B1120]/90 p-5 transition-colors hover:border-[#D9B66F]/35"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[#D9B66F]">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h2 className="font-serif text-xl font-semibold text-white">{title}</h2>
                </div>
                <p className="text-sm leading-6 text-slate-300">{description}</p>
              </div>
              <div>
                {needsProfile ? (
                  <button
                    type="button"
                    onClick={onCreateProfile}
                    className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-[#D9B66F]/45 hover:text-white"
                  >
                    <span>Create profile first</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={href}
                    className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D9B66F]/30 bg-[#D9B66F]/10 px-3.5 py-2 text-xs font-semibold text-[#FDE68A] transition-colors hover:border-[#D9B66F]/55 hover:bg-[#D9B66F]/18"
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

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm text-slate-400">
        <span>Looking for saved profiles, synastry, or extra observatory tools?</span>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 font-semibold text-[#D9B66F] hover:text-[#FDE68A]"
        >
          <span>More in Explore</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}
