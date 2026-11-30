import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { MasterSynthesizerPanel } from "./MasterSynthesizerPanel";
import { CompensationTrailView } from "./CompensationTrailView";
import { calculateEnergyRead } from "@/lib/energyScoring";
import type { UserProfileData } from "./NatalProfileBuilder";
import type { ChartResult } from "../../../server/astronomy";
import { trpc } from "@/lib/trpc";

function reduceNumber(n: number): number {
  while (n > 9 && ![11, 22, 33].includes(n)) n = String(n).split("").reduce((a, d) => a + Number(d), 0);
  return n;
}
function nameNumber(name: string, filter: (letter: string) => boolean): number | null {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "").split("").filter(filter);
  return letters.length ? reduceNumber(letters.reduce((sum, letter) => sum + ((letter.charCodeAt(0) - 65) % 9) + 1, 0)) : null;
}
function numerology(name: string, date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const vowels = (s: string) => "AEIOU".includes(s);
  return [
    { label: "Life Path", value: match ? reduceNumber((match[1] + match[2] + match[3]).split("").reduce((sum, d) => sum + Number(d), 0)) : null },
    { label: "Destiny", value: nameNumber(name, () => true) },
    { label: "Soul Urge", value: nameNumber(name, vowels) },
    { label: "Personality", value: nameNumber(name, s => !vowels(s)) },
    { label: "Birthday", value: match ? reduceNumber(Number(match[3])) : null },
  ];
}
const themes: Record<string, { heading: string; meaning: string; question: string; group: "core" | "major" | "minor" }> = {
  Sun: { heading: "Core identity", meaning: "Your will, creative expression, and the qualities you consciously develop.", question: "Where do you feel most fully yourself?", group: "core" },
  Moon: { heading: "Emotional nature", meaning: "Your instincts, inner security, and emotional needs.", question: "What helps you feel at home within yourself?", group: "core" },
  Ascendant: { heading: "The self", meaning: "How you approach life, new experiences, and your own becoming.", question: "How do you meet the world on your own terms?", group: "core" },
  Descendant: { heading: "The other", meaning: "Partnerships, projections, and the qualities you encounter through others.", question: "How can you honor others without losing yourself?", group: "core" },
  "North Node": { heading: "The developing path", meaning: "In karmic astrology, the unfamiliar qualities you are learning to embody.", question: "What new strengths are you willing to cultivate?", group: "core" },
  "South Node": { heading: "The familiar path", meaning: "In karmic astrology, established gifts and patterns that may need balancing.", question: "Which familiar habits are ready to evolve?", group: "core" },
  Mercury: { heading: "Mind & voice", meaning: "How you process information, reason, communicate, and translate insight into words.", question: "How does your mind naturally organize truth?", group: "major" },
  Venus: { heading: "Desire & value", meaning: "What draws you in, how you give and receive affection, and what you find worthy.", question: "What brings genuine ease and beauty into your life?", group: "major" },
  Mars: { heading: "Drive & boundary", meaning: "Your initiative, physical momentum, courage under pressure, and how you act on desire.", question: "Where does your energy need clear, decisive direction?", group: "major" },
  Jupiter: { heading: "Expansion & faith", meaning: "How you seek meaning, grow beyond limits, and recognize opportunity and wisdom.", question: "Where are you invited to trust a wider horizon?", group: "major" },
  Saturn: { heading: "Structure & mastery", meaning: "Where life asks for patience, craft, accountability, and durable foundations.", question: "What becomes stronger when you commit to it steadily?", group: "major" },
  Uranus: { heading: "Awakening & freedom", meaning: "Where you break outgrown patterns, innovate, and insist on authentic independence.", question: "Where do you need room to think and live differently?", group: "major" },
  Neptune: { heading: "Vision & surrender", meaning: "Your imagination, spiritual sensitivity, empathy, and where boundaries dissolve.", question: "How do you tell clear intuition from escapism?", group: "major" },
  Pluto: { heading: "Depth & rebirth", meaning: "Psychological intensity, power dynamics, resilience, and deep personal transformation.", question: "What old skin is ready to be shed for real strength?", group: "major" },
  Chiron: { heading: "Wound & medicine", meaning: "The tender sensitivity that, once faced honestly, becomes your deepest gift of mentorship and healing.", question: "What vulnerability has quietly taught you wisdom?", group: "minor" },
  Ceres: { heading: "Nurture & rhythm", meaning: "How you care for yourself and others, tend daily sustenance, and move through cycles of loss and renewal.", question: "What truly nourishes you without draining you?", group: "minor" },
  Pallas: { heading: "Strategy & craft", meaning: "Pattern recognition, creative intelligence, tactical insight, and principled problem-solving.", question: "Where do you see the hidden architecture of a situation?", group: "minor" },
  Juno: { heading: "Devotion & pact", meaning: "Mutual commitment, fairness, loyalty, and the agreements you require in close bonds.", question: "What does true equality look like in your commitments?", group: "minor" },
  Vesta: { heading: "Focus & sacred hearth", meaning: "Undivided devotion, inner sanctuary, and the quiet fire you protect for meaningful work.", question: "What deserves your cleanest, undistracted attention?", group: "minor" },
};

const SYNTHESIS_GROUPS: Array<{ label: string; bodies: string[] }> = [
  { label: "Core & Nodes", bodies: ["Sun", "Moon", "Ascendant", "Descendant", "North Node", "South Node"] },
  { label: "Major Planets", bodies: ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"] },
  { label: "Minor Bodies", bodies: ["Chiron", "Ceres", "Pallas", "Juno", "Vesta"] },
];

type Props = {
  profile: UserProfileData;
  chart: ChartResult | null;
  calculating: boolean;
  onEditProfile: () => void;
  onSwitchProfile: () => void;
  onRefreshTransits?: () => void;
  savedProfiles?: UserProfileData[];
  onLoadProfile?: (profile: UserProfileData) => void;
};
function HomepagePlacementSynthesis({
  chart,
  selectedBody,
  onSelectBody,
}: {
  chart: ChartResult;
  selectedBody: string;
  onSelectBody: (body: string) => void;
}) {
  const [result, setResult] = useState<Awaited<ReturnType<typeof import("../../../server/placement-synthesis").synthesizePlacement>> | null>(null);
  const synthesis = trpc.astrologyKnowledge.placementSynthesis.useMutation();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const selectedRow = useMemo(() => {
    return [
      ...chart.movingBodies,
      ...(chart.minorBodies ?? []),
      chart.ascendant,
      chart.descendant,
      chart.midheaven,
      chart.northNode,
      chart.southNode,
    ].find(row => row?.name === selectedBody);
  }, [chart, selectedBody]);
  useEffect(() => {
    let cancelled = false;
    setResult(null);
    setError("");
    synthesis.mutateAsync({ chart, body: selectedBody }).then(value => { if (!cancelled) setResult(value); }).catch((error: unknown) => { if (!cancelled) setError(error instanceof Error ? error.message : "The reading could not be completed."); });
    return () => { cancelled = true; };
    // chart UTC and selected body define this request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart.utc, chart.transitDate, chart.worldview, chart.readingScope, selectedBody, retry]);
  return <section id="precision-placement-synthesis" aria-label="Precision placement synthesis" className="space-y-4 rounded-2xl border border-amber-200/20 bg-slate-950/60 p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="font-serif text-2xl text-amber-100">Precision placement synthesis</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Each placement—including major planets, angles, nodes, and minor bodies—is sent through every configured method adapter. The result records included, unavailable, and unresolved methods instead of silently dropping them.</p>
      </div>
      {selectedRow && (
        <div className="rounded-xl border border-amber-200/20 bg-black/30 px-3.5 py-2 text-right">
          <p className="text-xs font-semibold text-amber-200">
            {selectedRow.name}{selectedRow.retrograde ? " ℞" : ""}
          </p>
          <p className="font-serif text-base text-slate-100">{selectedRow.display}</p>
          {selectedRow.agentHouse != null && (
            <p className="text-[11px] text-slate-400">Agent House {selectedRow.agentHouse}</p>
          )}
        </div>
      )}
    </div>
    <div className="space-y-2.5">
      {SYNTHESIS_GROUPS.map(group => (
        <div key={group.label} className="flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 text-[11px] uppercase tracking-wider text-slate-400">{group.label}</span>
          <div className="flex flex-wrap gap-1.5">
            {group.bodies.map(choice => (
              <button
                key={choice}
                type="button"
                onClick={() => onSelectBody(choice)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${selectedBody === choice ? "border-amber-200 bg-amber-200/15 text-amber-100 font-semibold" : "border-white/15 text-slate-300 hover:border-white/30 hover:text-white"}`}
              >
                {choice}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
    {synthesis.isPending && <p role="status" className="text-sm text-amber-200">Running all placement methods for {selectedBody}…</p>}
    {error && <div role="alert" className="space-y-2 text-sm text-rose-200"><p>{error}</p><button type="button" className="underline" onClick={() => setRetry(value => value + 1)}>Retry placement reading</button></div>}
    {result && (() => {
      const witnessLookup = new Map<string, { label: string; text: string }>();
      for (const item of result.packet.contributions) {
        (item.evidenceIds ?? []).forEach((id, idx) => {
          const text = item.result[idx];
          if (id && text && !witnessLookup.has(id)) {
            witnessLookup.set(id, { label: item.label, text });
          }
        });
      }
      const citedIds = Array.from(
        new Set((result.claimTrace ?? []).flatMap(claim => claim.evidenceIds))
      );
      const tracedWitnesses = citedIds
        .map(id => witnessLookup.get(id))
        .filter((entry): entry is { label: string; text: string } => Boolean(entry));
      return (
        <div className="space-y-3">
          <p className="whitespace-pre-line text-sm leading-7 text-slate-100">{result.synthesis}</p>
          <details className="rounded-lg border border-white/10 bg-black/20 p-3">
            <summary className="cursor-pointer text-xs uppercase tracking-wider text-slate-300">
              Stacked witnesses &amp; method execution audit ({tracedWitnesses.length} cited)
            </summary>
            {result.audit?.controllingThesis && (
              <div className="mt-3 space-y-1 border-b border-white/10 pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">
                  Controlling thesis
                </p>
                <p className="text-xs leading-5 text-slate-100">
                  {result.audit.controllingThesis}
                </p>
              </div>
            )}
            {result.audit?.stackedWitnesses && result.audit.stackedWitnesses.length > 0 && (
              <div className="mt-3 space-y-1.5 border-b border-white/10 pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-200/90">
                  Pre-prose stacked witness collision
                </p>
                <ul className="space-y-1 pl-4 text-xs text-slate-200 list-disc">
                  {result.audit.stackedWitnesses.map((witness, idx) => (
                    <li key={idx}>{witness}</li>
                  ))}
                </ul>
              </div>
            )}
            {tracedWitnesses.length > 0 && (
              <div className="mt-3 space-y-1.5 border-b border-white/10 pb-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200/90">
                  Traced chart witnesses behind these claims
                </p>
                <ul className="space-y-1.5 pl-4 text-xs text-slate-200 list-disc">
                  {tracedWitnesses.map((w, idx) => (
                    <li key={idx}>
                      <span className="font-medium text-amber-200">{w.label}:</span> {w.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ul className="mt-3 space-y-1 text-xs text-slate-300">
              {result.packet.contributions.map(item => (
                <li key={item.method}>
                  <span className={item.status === "included" ? "text-emerald-300" : "text-amber-200"}>{item.status}</span> · {item.label}{item.reason ? ` — ${item.reason}` : ""}
                </li>
              ))}
            </ul>
          </details>
        </div>
      );
    })()}
  </section>;
}

export function ProfileHomeScreen({
  profile,
  chart,
  calculating,
  onEditProfile,
  onRefreshTransits,
}: Props) {
  const energy = useMemo(() => calculateEnergyRead(chart), [chart]);
  const numbers = useMemo(() => numerology(profile.name, profile.date), [profile.name, profile.date]);
  const [signalGroup, setSignalGroup] = useState<"all" | "core" | "major" | "minor">("all");
  const [selectedSynthesisBody, setSelectedSynthesisBody] = useState("Sun");
  const [showPlacementMinis, setShowPlacementMinis] = useState(false);

  const coreBodies = [
    { label: "Sun", body: chart?.movingBodies.find(body => body.name === "Sun") },
    { label: "Moon", body: chart?.movingBodies.find(body => body.name === "Moon") },
    { label: "Ascendant", body: chart?.ascendant },
    { label: "Descendant", body: chart?.descendant },
    { label: "North Node", body: chart?.northNode },
    { label: "South Node", body: chart?.southNode },
  ];
  const majorBodies = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].map(label => ({
    label,
    body: chart?.movingBodies.find(body => body.name === label),
  }));
  const minorBodies = ["Chiron", "Ceres", "Pallas", "Juno", "Vesta"].map(label => ({
    label,
    body: chart?.minorBodies?.find(body => body.name === label),
  }));

  const handleSynthesizeBody = (label: string) => {
    setSelectedSynthesisBody(label);
    setShowPlacementMinis(true);
    window.setTimeout(() => {
      const el = document.getElementById("precision-placement-synthesis");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const renderSignalCard = ({ label, body }: { label: string; body?: ChartResult["movingBodies"][number] | null }) => (
    <div key={label} className="flex flex-col justify-between space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-5 transition-colors hover:border-amber-200/30">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm text-amber-200">{label} · {themes[label].heading}</p>
          {body?.retrograde && (
            <span className="shrink-0 rounded-md border border-rose-400/40 bg-rose-950/60 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
              ℞ Retrograde
            </span>
          )}
        </div>
        <p className="font-serif text-xl">{body?.display || (calculating ? "Calculating…" : "Unavailable")}</p>
        {body && (
          <p className="text-xs text-slate-400">
            {body.agentHouse != null ? `Agent House ${body.agentHouse}` : `House ${body.house}`}
            {body.overlay?.nakshatra ? ` · ${body.overlay.nakshatra}` : ""}
          </p>
        )}
        <p className="text-sm leading-6 text-slate-300">{themes[label].meaning}</p>
        <p className="text-sm leading-6 text-slate-200"><strong>Explore:</strong> {themes[label].question}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        {chart && body ? (
          <button
            type="button"
            onClick={() => handleSynthesizeBody(label)}
            className="text-sm font-medium text-amber-200 hover:text-amber-100"
          >
            Run precision synthesis →
          </button>
        ) : <span />}
        <Link href="/chart" className="text-xs text-slate-400 hover:text-slate-200">
          Inspect in chart →
        </Link>
      </div>
    </div>
  );

  return (
    <section className="mx-auto max-w-4xl space-y-9 pb-20 text-slate-100">
      <header className="space-y-4 rounded-3xl border border-amber-200/20 bg-[linear-gradient(135deg,#14213b,#080f1f)] p-6 sm:p-8">
        <p className="text-xs uppercase tracking-widest text-amber-200">
          The Absolute · Your observatory
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl">
          Welcome, {profile.name}
        </h1>
        <p className="max-w-xl text-sm leading-6 text-slate-300">
          Your birth chart is the starting point. Read its main message, then
          follow the evidence or explore today's sky.
        </p>
        <p className="text-xs leading-6 text-slate-400">
          {profile.date} ·{" "}
          {profile.birthTimeUnknown ? "Time unknown" : profile.time} ·{" "}
          {profile.location}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/chart"
            className="rounded-xl border border-amber-300/60 bg-amber-300/20 font-semibold px-4 py-2 text-sm text-amber-100 hover:bg-amber-300/30 shadow-sm"
          >
            View Birth Chart & Wheel →
          </Link>
          <button
            type="button"
            onClick={onEditProfile}
            className="rounded-xl border border-white/15 px-4 py-2 text-sm hover:border-white/30"
          >
            Edit profile
          </button>
          <Link
            href="/profiles"
            className="rounded-xl border border-white/15 px-4 py-2 text-sm hover:border-white/30"
          >
            Saved profiles
          </Link>
        </div>
      </header>
      {chart ? (
        <section aria-label="Who Are You?" className="space-y-4">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl text-amber-100">Who Are You?</h2>
            <p className="text-sm leading-6 text-slate-300">
              Your whole natal chart, brought together into one personal portrait.
            </p>
          </div>
          <MasterSynthesizerPanel
            chart={chart}
            presentation="summary"
            mode="natal"
            birthName={profile.name}
            endOfLifeDate={profile.endOfLifeDate}
            initialQuestion="WHO ARE YOU? Give me a whole-chart core identity synthesis. Investigate the strongest interconnected configurations across every available natal method, not just individual placements. Explore my formative temperament, private nature, intelligence, gifts, ambition, response to pressure, emotional needs and contradictions only where the chart supports them. Follow the strongest signals, not a fixed checklist. Deliver the finished human portrait in direct second-person prose, not the ingredients. Keep calculations and evidence in the separate evidence view."
          />
          <Link href="/reading/depth" className="block text-sm text-amber-200">
            Explore your full integrated interpretation →
          </Link>
        </section>
      ) : calculating ? (
        <p role="status" className="text-sm text-amber-200">
          Preparing your whole-chart identity reading…
        </p>
      ) : null}
      <section aria-label="Your core numerology" className="space-y-4">
        <h2 className="font-serif text-xl text-amber-100">Your core numbers</h2>
        <p className="text-sm leading-6 text-slate-300">Know thyself. Love thyself. Master thyself. Be thyself. Explore your own path without measuring your worth against somebody else's.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {numbers.map(({ label, value }) => (
            <div key={label} className="rounded-2xl border border-amber-200/15 bg-slate-950/60 p-4">
              <p className="text-sm text-amber-200">{label}</p>
              <p className="font-serif text-3xl">{value ?? "Unavailable"}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400">Pythagorean numerology: letters repeat 1–9, vowels A/E/I/O/U, and master numbers 11/22/33 are retained. Name-based values use the name entered in your profile.</p>
        <div className="rounded-2xl border border-amber-200/15 bg-slate-950/60 p-4 sm:p-5">
          <CompensationTrailView
            birthDate={profile.date}
            birthName={profile.name}
            compact
          />
        </div>
      </section>
      <details className="space-y-5 rounded-2xl border border-white/10 bg-slate-950/30 p-4 sm:p-5">
        <summary className="cursor-pointer text-sm font-medium text-amber-200">
          Explore individual chart placements &amp; precision synthesis
        </summary>
        <section aria-label="Your main chart signals" className="mt-4 space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-serif text-xl text-amber-100">Your planetary signals</h2>
              <p className="mt-1 text-sm leading-6 text-slate-300">
                Individual placement references across core luminaries, angles, lunar nodes, major planets, and minor bodies (Chiron, Ceres, Pallas, Juno, Vesta). Your whole-chart portrait above is the primary reading.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1 text-xs">
              {[
                { id: "all", label: `All (${coreBodies.length + majorBodies.length + minorBodies.length})` },
                { id: "core", label: "Core & Nodes (6)" },
                { id: "major", label: "Major Planets (8)" },
                { id: "minor", label: "Minor Bodies (5)" },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSignalGroup(tab.id as "all" | "core" | "major" | "minor")}
                  className={`rounded-lg px-2.5 py-1 font-medium transition-colors ${signalGroup === tab.id ? "bg-amber-200/20 text-amber-100 border border-amber-200/40" : "text-slate-400 hover:text-white"}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          {(signalGroup === "all" || signalGroup === "core") && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Luminaries, Angles & Lunar Nodes</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {coreBodies.map(renderSignalCard)}
              </div>
            </div>
          )}
          {(signalGroup === "all" || signalGroup === "major") && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Major Planetary Bodies</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {majorBodies.map(renderSignalCard)}
              </div>
            </div>
          )}
          {(signalGroup === "all" || signalGroup === "minor") && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">Minor Bodies & Asteroids</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                {minorBodies.map(renderSignalCard)}
              </div>
            </div>
          )}
        </section>
        {chart && (
          <div className="pt-2">
            <button
              type="button"
              className="text-sm font-medium text-amber-200 underline hover:text-amber-100"
              onClick={() => setShowPlacementMinis(value => !value)}
            >
              {showPlacementMinis ? "Hide precision placement mini readings" : "Open precision placement mini readings"}
            </button>
          </div>
        )}
        {chart && showPlacementMinis && (
          <HomepagePlacementSynthesis
            chart={chart}
            selectedBody={selectedSynthesisBody}
            onSelectBody={setSelectedSynthesisBody}
          />
        )}
      </details>
      <section
        aria-label="Your next step"
        className="grid gap-5 md:grid-cols-3"
      >
        <Link
          href="/chart"
          className="space-y-3 rounded-2xl border border-cyan-400/30 bg-cyan-950/20 p-6 transition-all hover:border-cyan-400/60 hover:bg-cyan-950/30"
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-300">
              Visual Celestial Map
            </span>
          </div>
          <h2 className="font-serif text-2xl text-cyan-100">
            Birth Chart & Wheel
          </h2>
          <p className="text-sm leading-6 text-slate-300">
            View your full 360° circular natal wheel and the complete table of planetary placements directly underneath.
          </p>
          <span className="block text-sm font-semibold text-cyan-200">
            Open chart & placements →
          </span>
        </Link>
        <Link
          href="/reading"
          className="space-y-3 rounded-2xl border border-amber-200/25 bg-amber-200/5 p-6 transition-all hover:border-amber-200/40"
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-amber-200">
              Personal Synthesis
            </span>
          </div>
          <h2 className="font-serif text-2xl text-amber-100">
            Read your chart
          </h2>
          <p className="text-sm leading-6 text-slate-300">
            Start with the main interpretation. Open the full explanation and
            calculation evidence at your own pace.
          </p>
          <span className="block text-sm font-semibold text-amber-200">
            Open reading summary →
          </span>
        </Link>
        <div className="space-y-3 rounded-2xl border border-emerald-400/25 bg-emerald-950/20 p-6">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300">
              Live Transit Barometer
            </span>
          </div>
          <h2 className="font-serif text-2xl text-emerald-100">
            Your current energy
          </h2>
          {energy ? (
            <>
              <p className="text-sm">{energy.signal}</p>
              <p className="text-sm text-slate-300">
                Harmony {energy.flowPct}% · Friction {energy.frictionPct}%
              </p>
              <p className="text-xs text-slate-400">
                {energy.contactsCount} contacts · Calculated{" "}
                {new Date(chart!.transitDate).toLocaleString([], {
                  timeZone:
                    chart!.input.transitTimezone || chart!.input.timezone,
                })}
              </p>
            </>
          ) : (
            <p role="status" className="text-sm text-slate-300">
              {calculating
                ? "Calculating current energy…"
                : "Current energy is ready to calculate."}
            </p>
          )}
          <div className="flex flex-wrap gap-4 pt-1">
            <Link href="/energy" className="text-sm font-semibold text-emerald-300">
              Open Energy Read →
            </Link>
            <button
              type="button"
              disabled={calculating}
              onClick={onRefreshTransits}
              className="text-xs text-slate-400 underline disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>
      </section>
      <Link
        href="/explore"
        className="block rounded-2xl border border-white/10 bg-slate-950/50 p-6"
      >
        <h2 className="font-serif text-xl">Explore the page index →</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">
          Find the forecast, transit chart, Horary, Synastry, patterns and saved
          records.
        </p>
      </Link>
    </section>
  );
}
