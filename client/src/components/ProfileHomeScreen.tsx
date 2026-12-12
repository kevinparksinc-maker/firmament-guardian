import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, UserRound, RefreshCw } from "lucide-react";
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

const experiences = [
  { title: "Birth Chart", label: "01 · Your blueprint", description: "Explore your planets, equal houses, fixed stars and celestial geometry.", href: "/chart", art: "chart", cta: "Open chart", requiresProfile: true },
  { title: "Current Energy", label: "02 · The present", description: "Understand the current sky in relation to your birth chart.", href: "/energy", art: "energy", cta: "Explore energy", requiresProfile: true },
  { title: "Life Story", label: "03 · Your evolution", description: "Follow life's chapters, planetary cycles and karmic development.", href: "/life-story", art: "story", cta: "Follow your journey", requiresProfile: true },
  { title: "Horary Chamber", label: "04 · The question", description: "Ask a specific question and examine the chart of the moment.", href: "/horary", art: "horary", cta: "Enter chamber", requiresProfile: false },
  { title: "Personal Reading", label: "05 · Interpretation", description: "Discover your chart's connected meaning, story and supporting evidence.", href: "/reading", art: "reading", cta: "Open reading", requiresProfile: true },
  { title: "Canon & Guide", label: "06 · Knowledge", description: "Explore the existing celestial guide and its interpretation methods.", href: "/guide", art: "library", cta: "Explore the guide", requiresProfile: true },
] as const;

export function ProfileHomeScreen({ profile, chart, calculating, onEditProfile, onCreateProfile, onRefreshTransits }: Props) {
  const [hasVisitedReading, setHasVisitedReading] = useState(false);
  useEffect(() => {
    try { setHasVisitedReading(window.localStorage.getItem(READING_VISITED_KEY) === "1"); }
    catch { setHasVisitedReading(false); }
  }, []);
  const createProfile = onCreateProfile ?? onEditProfile;
  return (
    <section className="absolute-home">
      <header className="absolute-hero absolute-art-hero">
        <span className="absolute-kicker">The Absolute · Personal observatory</span>
        <h1>{profile ? `Welcome back, ${profile.name}` : "Know thyself."}</h1>
        <p>{profile ? "Your birth chart, the present sky and the story of your life — connected in one observatory." : "Discover the patterns of your birth, your present and your life's journey."}</p>
        {profile && <p className="absolute-profile-meta">{profile.date} · {profile.birthTimeUnknown ? "Time unknown" : profile.time} · {profile.location}</p>}
        <div className="absolute-actions">
          {profile ? <>
            <Link href="/reading" className="absolute-btn absolute-btn-primary">{hasVisitedReading ? "Continue reading" : "View your reading"}<ArrowRight size={16} aria-hidden="true"/></Link>
            <button type="button" onClick={onEditProfile} className="absolute-btn"><UserRound size={16} aria-hidden="true"/> Edit profile</button>
          </> : <button type="button" onClick={createProfile} className="absolute-btn absolute-btn-primary">Create your birth profile<ArrowRight size={16} aria-hidden="true"/></button>}
        </div>
        {profile && <div className="absolute-actions">
          <span role="status" className="absolute-profile-meta self-center">{calculating ? "Updating chart…" : chart ? "Calculated chart available" : "Chart not yet available"}</span>
          {onRefreshTransits && <button type="button" onClick={onRefreshTransits} disabled={calculating} className="absolute-btn disabled:opacity-50"><RefreshCw size={14} aria-hidden="true"/>Refresh sky</button>}
        </div>}
      </header>
      <section aria-labelledby="absolute-experiences">
        <div className="absolute-section-heading mb-4">
          <div><span className="absolute-kicker">Your celestial journey</span><h2 id="absolute-experiences">Explore the observatory</h2></div>
          <Link href="/explore" className="absolute-btn">All tools <ArrowRight size={15} aria-hidden="true"/></Link>
        </div>
        <div className="absolute-grid">
          {experiences.map(item => {
            const needsProfile = item.requiresProfile && !profile;
            const body = <>
              <span className={`absolute-tile-art absolute-art-${item.art}`} aria-hidden="true"/>
              <span className="absolute-tile-body">
                <span className="absolute-kicker">{item.label}</span>
                <span className="absolute-tile-title">{item.title}</span>
                <span className="absolute-tile-description">{item.description}</span>
                <span className="absolute-tile-cta">{needsProfile ? "Create profile first" : item.cta}<ArrowRight size={16} aria-hidden="true"/></span>
              </span>
            </>;
            return needsProfile ? <button key={item.href} type="button" onClick={createProfile} className="absolute-tile">{body}</button> : <Link key={item.href} href={item.href} className="absolute-tile">{body}</Link>;
          })}
        </div>
      </section>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-sm text-slate-300">
        <span>Saved charts, synastry, sky maps and specialized tools.</span>
        <Link href="/explore" className="absolute-btn">Explore all instruments <ArrowRight size={15} aria-hidden="true"/></Link>
      </footer>
    </section>
  );
}
