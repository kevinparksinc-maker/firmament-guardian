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
    <section className="mx-auto max-w-3xl space-y-6 pb-8 text-slate-100">
      <header className="space-y-4 rounded-2xl border border-amber-200/20 bg-[linear-gradient(135deg,#14213b,#080f1f)] p-5 sm:p-7">
        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-widest text-amber-200">
            The Absolute
          </p>
          <h1 className="font-serif text-2xl text-white sm:text-4xl">
            {profile ? `Welcome back, ${profile.name}` : "Your personal astrology observatory"}
          </h1>
          <p className="max-w-lg text-sm leading-6 text-slate-300">
            {profile
              ? "Your chart is ready. Start with your reading, or jump straight into your chart, current energy, or a horary question."
              : "Enter your birth details once to unlock your chart, current energy, and complete reading."}
          </p>
          {profile && (
            <p className="text-xs text-slate-400">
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
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-300/20 px-5 py-2.5 text-sm font-semibold text-amber-100 shadow-sm transition hover:bg-amber-300/30"
              >
                <span>{hasVisitedReading ? "Continue your reading" : "View your reading"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onEditProfile}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm text-slate-200 transition hover:border-white/30 hover:text-white"
              >
                <UserRound className="h-4 w-4" aria-hidden="true" />
                <span>Edit profile</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onCreateProfile}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-300/20 px-5 py-2.5 text-sm font-semibold text-amber-100 shadow-sm transition hover:bg-amber-300/30"
            >
              <span>Create your birth profile</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {cards.map(({ title, description, href, cta, Icon, requiresProfile }) => {
          const needsProfile = requiresProfile && !profile;
          return (
            <article
              key={title}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-slate-950/65 p-4 sm:p-5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-amber-200">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h2 className="font-serif text-xl text-white">{title}</h2>
                </div>
                <p className="text-sm leading-6 text-slate-300">{description}</p>
              </div>
              <div>
                {needsProfile ? (
                  <button
                    type="button"
                    onClick={onCreateProfile}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-200/40 hover:text-amber-100"
                  >
                    <span>Create profile first</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <Link
                    href={href}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-amber-100 transition hover:border-amber-200/45 hover:bg-amber-200/10"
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

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm text-slate-300">
        <span>Looking for saved profiles, synastry, or extra tools?</span>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 font-semibold text-amber-200 hover:text-amber-100"
        >
          <span>More in Explore</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}
