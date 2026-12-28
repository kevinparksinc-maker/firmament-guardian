import { readingCacheIdentity } from "@shared/readingIdentity";
import { trpc } from "@/lib/trpc";
import { formatReadingError } from "@/lib/utils";
import React, { useState, useMemo, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { MessageSquare, Orbit, RefreshCw } from "lucide-react";
import { useProfileSession } from "@/contexts/ProfileSessionContext";
import { EnergyScoringKey } from "@/components/EnergyScoringKey";
import { TransitLocationBar } from "@/components/TransitLocationBar";
import { TransitWeatherTimeline } from "@/components/TransitWeatherTimeline";
import { InterpretationPanel } from "@/components/InterpretationPanel";
import { EnergyChartMap } from "@/components/EnergyChartMap";
import { AlignEnergyBarometer } from "@/components/AlignEnergyBarometer";
import { RealLifeAspectBreakdown } from "@/components/RealLifeAspectBreakdown";
import { EnergyFixedStarsAndLots } from "@/components/EnergyFixedStarsAndLots";
import { D3DailyEnergyChart } from "@/components/D3DailyEnergyChart";
import type { ChartResult } from "../../../server/astronomy";
import { calculateEnergyRead } from "@/lib/energyScoring";

const ENERGY_READING_CACHE_KEY = "fg:energy-reading-cache:v5";
const ENERGY_BUCKET_TTL_MS = 30 * 60 * 1000;

function energyBucketKey(chart: ChartResult): string {
  const parsed = Date.parse(chart.transitDate);
  const bucket = Number.isFinite(parsed) ? Math.floor(parsed / ENERGY_BUCKET_TTL_MS) : 0;
  return JSON.stringify([
    chart.input.date,
    chart.input.time,
    chart.input.latitude,
    chart.input.longitude,
    chart.input.transitLocation || chart.input.location,
    chart.input.transitLatitude ?? chart.input.latitude,
    chart.input.transitLongitude ?? chart.input.longitude,
    chart.worldview,
    bucket,
  ]);
}

function readCachedEnergyReading<T>(readingKey: string, bucketKey: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ENERGY_READING_CACHE_KEY);
    if (!raw) return null;
    const entries = JSON.parse(raw) as Array<{
      readingKey: string;
      bucketKey: string;
      savedAt: number;
      reading: T;
    }>;
    if (!Array.isArray(entries)) return null;
    const now = Date.now();
    const match =
      entries.find((e) => e.readingKey === readingKey && now - e.savedAt < ENERGY_BUCKET_TTL_MS * 2) ??
      entries.find((e) => e.bucketKey === bucketKey && now - e.savedAt < ENERGY_BUCKET_TTL_MS);
    return match ? match.reading : null;
  } catch {
    return null;
  }
}

function writeCachedEnergyReading<T>(readingKey: string, bucketKey: string, reading: T) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(ENERGY_READING_CACHE_KEY);
    const prev = raw
      ? (JSON.parse(raw) as Array<{ readingKey: string; bucketKey: string; savedAt: number; reading: T }>)
      : [];
    const filtered = Array.isArray(prev)
      ? prev.filter((e) => e.readingKey !== readingKey && e.bucketKey !== bucketKey)
      : [];
    const next = [{ readingKey, bucketKey, savedAt: Date.now(), reading }, ...filtered].slice(0, 6);
    window.localStorage.setItem(ENERGY_READING_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota restrictions cleanly.
  }
}

function clearCachedEnergyBucket(bucketKey: string) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(ENERGY_READING_CACHE_KEY);
    if (!raw) return;
    const prev = JSON.parse(raw) as Array<{ bucketKey: string }>;
    if (!Array.isArray(prev)) return;
    window.localStorage.setItem(
      ENERGY_READING_CACHE_KEY,
      JSON.stringify(prev.filter((e) => e.bucketKey !== bucketKey))
    );
  } catch {
    // Ignore storage errors.
  }
}

export default function EnergyPage({
  onRefresh,
  calculating = false,
  error = "",
}: {
  onRefresh?: () => void;
  calculating?: boolean;
  error?: string;
}) {
  const [path, navigate] = useLocation();
  const page =
    path === "/forecast"
      ? "forecast"
      : path.endsWith("/real-life")
        ? "reallife"
        : path.endsWith("/contacts")
          ? "contacts"
          : path.endsWith("/consultation")
            ? "consultation"
            : "summary";

  const { energyChart: chart, profile } = useProfileSession();
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [activeInterpreterQuestion, setActiveInterpreterQuestion] = useState<string | null>(null);

  const synthesisRequest = trpc.interpretation.energyReading.useMutation();
  type Reading = NonNullable<typeof synthesisRequest.data>;
  const readingKey = chart ? readingCacheIdentity(chart, "combined", "energy-overview-v4") : "";
  const bucketKey = chart ? energyBucketKey(chart) : "";
  const [resolved, setResolved] = useState<{ key: string; reading: Reading } | null>(() => {
    if (!readingKey) return null;
    const cached = readCachedEnergyReading<Reading>(readingKey, bucketKey);
    return cached ? { key: readingKey, reading: cached } : null;
  });
  const [failure, setFailure] = useState<{ key: string; message: string } | null>(null);
  const [retry, setRetry] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);

  const handleRefreshTransits = () => {
    if (bucketKey) clearCachedEnergyBucket(bucketKey);
    setResolved(null);
    onRefresh?.();
  };

  useEffect(() => {
    let active = true;
    setFailure(null);
    if (!chart || calculating) {
      return () => {
        active = false;
      };
    }
    const cached = readCachedEnergyReading<Reading>(readingKey, bucketKey);
    if (cached && retry === 0) {
      setResolved({ key: readingKey, reading: cached });
      return () => {
        active = false;
      };
    }
    setResolved(null);
    synthesisRequest
      .mutateAsync({ chart })
      .then(reading => {
        if (!active) return;
        writeCachedEnergyReading(readingKey, bucketKey, reading);
        setResolved({ key: readingKey, reading });
      })
      .catch(err => {
        if (active) {
          setFailure({
            key: readingKey,
            message: err instanceof Error ? err.message : "Energy synthesis failed.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [readingKey, retry, calculating]);

  const reading = !calculating && resolved?.key === readingKey ? resolved.reading : null;
  const synthesisError = failure?.key === readingKey ? failure.message : null;
  const localEnergyData = useMemo(() => calculateEnergyRead(chart), [chart]);
  const energyData = reading?.score ?? localEnergyData;

  const isServerStarting = Boolean(
    synthesisError &&
      (synthesisError.includes("Starting Server") ||
        synthesisError.includes("Non-JSON response") ||
        synthesisError.includes("Failed to fetch") ||
        synthesisError.includes("Server starting up"))
  );

  useEffect(() => {
    if (!isServerStarting) return;
    const timer = setTimeout(() => {
      setRetry(v => v + 1);
    }, 1800);
    return () => clearTimeout(timer);
  }, [isServerStarting]);

  const isRateLimit = Boolean(
    !isServerStarting &&
      synthesisError &&
      (synthesisError.includes("429") ||
        synthesisError.includes("RESOURCE_EXHAUSTED") ||
        synthesisError.includes("quota") ||
        synthesisError.includes("Quota exceeded") ||
        synthesisError.includes("rate-limits"))
  );

  useEffect(() => {
    if (!isRateLimit || retry >= 1) {
      setCountdown(null);
      return;
    }

    const match = synthesisError?.match(/retry in ([0-9.]+)s/i);
    const initialSeconds = match && match[1] ? Math.max(Math.ceil(parseFloat(match[1])), 30) : 45;
    setCountdown(initialSeconds);

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          setRetry(v => v + 1);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [synthesisError, isRateLimit, retry]);

  useEffect(() => {
    if (page !== "consultation") {
      setActiveInterpreterQuestion(null);
    }
  }, [page]);

  const handleAskQuestion = (q: string) => {
    if (!q.trim()) return;
    setActiveInterpreterQuestion(q);
    if (page !== "consultation") {
      navigate(`/energy/consultation?question=${encodeURIComponent(q)}`);
      return;
    }
    document.getElementById("energy-master-interpreter")?.scrollIntoView({ behavior: "smooth" });
  };

  const currentTimeStr = chart
    ? new Date(chart.transitDate).toLocaleString([], {
        timeZone: chart.input.transitTimezone || chart.input.timezone,
        hour: "2-digit",
        minute: "2-digit",
        month: "short",
        day: "numeric",
        timeZoneName: "short",
      })
    : "Awaiting calculation";

  const pageTitle =
    page === "summary"
      ? "Your Current Energy"
      : page === "contacts"
        ? "Contacts & Sky Map"
        : page === "reallife"
          ? "Real-Life Aspect Breakdown"
          : page === "forecast"
            ? "24-Hour & 30-Day Forecast"
            : "Transit Interpretation";

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16 pt-2 text-[#E8EDF7]">
      {/* Header & Chart Anchors */}
      <section
        aria-label="Current Sky and Birth Anchor"
        className="absolute-module absolute-art-energy rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-5 sm:p-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-fuchsia-300/15 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-rose-300">Current Energy</p>
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {pageTitle}
            </h1>
            <p className="text-xs text-slate-400 tabular-nums">
              Current sky compared against your birth chart · {currentTimeStr}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/chart"
              className="inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-fuchsia-300/20 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-rose-300/45 hover:text-rose-100"
            >
              <Orbit size={14} className="text-cyan-300" aria-hidden="true" />
              <span>Birth Chart</span>
            </Link>
            <button
              type="button"
              disabled={calculating || !onRefresh}
              onClick={handleRefreshTransits}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] px-3.5 text-xs font-semibold text-slate-950 transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              <RefreshCw size={14} className={calculating ? "animate-spin" : ""} aria-hidden="true" />
              <span>{calculating ? "Recalculating…" : "Refresh Sky"}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 text-xs">
          <div className="flex items-start justify-between gap-3 border-b border-fuchsia-300/15 pb-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-rose-300">Birth Anchor</p>
              <p className="mt-1 truncate font-semibold text-white">
                {profile?.location || "Birth Location"} · {profile?.date} {profile?.time}
              </p>
              <p className="text-[11px] text-slate-400">{profile?.timezone}</p>
            </div>
            <Link
              href="/profile"
              className="shrink-0 whitespace-nowrap text-xs font-medium text-cyan-200 hover:underline"
            >
              Edit →
            </Link>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-cyan-200">Current Sky Horizon</p>
              <p className="mt-1 text-[11px] text-slate-400">
                {chart?.input.transitTimezone || profile?.timezone || "Local horizon"}
              </p>
            </div>
            <TransitLocationBar variant="pill" />
          </div>
        </div>
      </section>

      {error && (
        <p role="alert" className="text-sm text-rose-300">
          {error}
        </p>
      )}
      {!chart && (
        <p role="status" className="text-sm text-slate-300">
          {calculating ? "Calculating current transit contacts…" : "Refresh Sky to calculate your current energy."}
        </p>
      )}

      {/* Sub-Navigation */}
      <nav
        aria-label="Energy sections"
        className="flex flex-wrap items-center justify-between gap-3 border-b border-fuchsia-300/15 pb-3 text-xs"
      >
        <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-fuchsia-300/20 bg-[#0D0819] p-1 scrollbar-none">
          {[
            { href: "/energy", label: "Overview" },
            { href: "/energy/contacts", label: "Contacts & Map" },
            { href: "/forecast", label: "Forecast" },
            { href: "/energy/consultation", label: "Interpretation" },
          ].map(item => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={path === item.href ? "page" : undefined}
              className={`min-h-9 inline-flex items-center whitespace-nowrap shrink-0 rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                path === item.href
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950"
                  : "text-slate-300 hover:bg-fuchsia-500/10 hover:text-white"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <Link
          href="/transit-sky"
          className="whitespace-nowrap shrink-0 text-xs font-medium text-cyan-300 hover:text-cyan-200 hover:underline"
        >
          Independent Sky Chart →
        </Link>
      </nav>

      {/* Synthesis Loading / Error Banner */}
      {page === "summary" && chart && !reading && !synthesisError && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-cyan-400/25 bg-cyan-950/20 p-4 text-cyan-200"
        >
          <div className="h-4 w-4 shrink-0 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin" />
          <p className="text-xs">
            Synthesizing current energy narrative… Your barometer and active contacts are ready below.
          </p>
        </div>
      )}

      {page === "summary" && synthesisError && (
        <div
          role="alert"
          className="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-950/20 p-6 text-amber-200"
        >
          {isServerStarting ? (
            <div className="space-y-2">
              <p className="font-semibold text-cyan-300">Server Restarting · Connecting…</p>
              <p className="text-xs text-slate-300">
                The server is completing its startup. Automatically resuming energy synthesis in a moment…
              </p>
              <button
                type="button"
                onClick={() => setRetry(value => value + 1)}
                className="mt-1 rounded-xl bg-cyan-500 px-4 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 cursor-pointer"
              >
                Reconnect now
              </button>
            </div>
          ) : isRateLimit ? (
            <div className="space-y-2">
              <p className="font-semibold text-amber-300">AI Reasoning Rate Limit Cooldown</p>
              <p className="text-xs text-slate-300">
                The provider requires a short pause before processing another synthesis. Your calculated contacts and charts remain preserved.
              </p>
              <div className="flex items-center gap-3 pt-1">
                {countdown !== null && (
                  <span className="rounded-lg border border-amber-700/60 bg-amber-950/80 px-3 py-1.5 font-mono text-xs text-amber-200 tabular-nums">
                    Auto-retrying in {countdown}s…
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCountdown(null);
                    setRetry(value => value + 1);
                  }}
                  className="rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 cursor-pointer"
                >
                  Retry synthesis now
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-rose-200">
                {formatReadingError(synthesisError)}
              </p>
              <button
                type="button"
                onClick={() => setRetry(value => value + 1)}
                className="mt-1 inline-block rounded-xl border border-rose-500/40 bg-rose-500/20 px-4 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/30 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW 1: OVERVIEW (/energy) */}
      {page === "summary" && (
        <div className="space-y-6">
          {reading && (
            <section
              aria-label="Synthesized Current Energy"
              className="space-y-4 rounded-2xl border border-fuchsia-300/25 bg-[#140E24]/92 p-6 sm:p-7"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-300">Current Energy Synthesis</p>
              <h2 className="font-serif text-2xl font-semibold text-white sm:text-3xl text-balance">
                {reading.headline}
              </h2>
              {reading.paragraphs.map((paragraph, index) => (
                <p key={index} className="text-sm leading-7 text-slate-200">
                  {paragraph.text}
                </p>
              ))}
              {!reading.score.contactsCount && (
                <p className="text-sm text-slate-300">
                  No personal contacts fall within the configured 5° orb at this calculated moment.
                </p>
              )}
              <details className="pt-2 text-xs text-slate-400">
                <summary className="cursor-pointer text-cyan-200">Synthesis evidence</summary>
                <p className="mt-3 break-all">Snapshot: {reading.snapshotId}</p>
                <p className="mt-2">Methods reviewed: {reading.methodsReviewed.join(", ")}</p>
                {reading.paragraphs.map((paragraph, index) => (
                  <p key={index} className="mt-2">
                    Paragraph {index + 1}: {paragraph.contactIds.join(", ")} · {paragraph.methodIds.join(", ")} · {paragraph.evidenceIds.join(", ")}
                  </p>
                ))}
              </details>
            </section>
          )}

          {chart && energyData && <AlignEnergyBarometer chart={chart} personalScore={energyData} />}

          {chart && energyData && (
            <RealLifeAspectBreakdown
              chart={chart}
              contacts={energyData.contacts}
              onAskQuestion={handleAskQuestion}
              compact
              totalContactsCount={energyData.contactsCount}
            />
          )}
        </div>
      )}

      {/* VIEW 2: CONTACTS & MAP (/energy/contacts) */}
      {page === "contacts" && (
        <div className="space-y-6">
          {energyData && (
            <section
              aria-label="Harmony Index"
              className="rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-6 sm:p-7"
            >
              <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                <div className="flex flex-col items-center justify-center">
                  <svg viewBox="0 0 240 140" className="w-64 sm:w-72 h-auto overflow-visible">
                    <defs>
                      <linearGradient id="gaugeFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#14B8A6" />
                        <stop offset="100%" stopColor="#2DD4BF" />
                      </linearGradient>
                    </defs>

                    <path
                      d="M 20 125 A 100 100 0 0 1 220 125"
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth="18"
                      strokeLinecap="round"
                    />

                    <path
                      d="M 20 125 A 100 100 0 0 1 220 125"
                      fill="none"
                      stroke="url(#gaugeFlowGrad)"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.PI * 100}`}
                      strokeDashoffset={`${Math.PI * 100 * (1 - energyData.flowPct / 100)}`}
                      className="transition-all duration-700"
                    />

                    <text x="120" y="95" textAnchor="middle" className="font-serif text-3xl font-bold fill-white tabular-nums">
                      {energyData.flowPct}%
                    </text>
                    <text x="120" y="115" textAnchor="middle" className="font-mono text-[9px] uppercase tracking-wider fill-cyan-300">
                      HARMONY INDEX
                    </text>
                  </svg>

                  <p
                    className={`mt-1 text-xs font-semibold ${
                      energyData.signal === "Harmonious Flow"
                        ? "text-[#2DD4BF]"
                        : energyData.signal === "Dynamic Friction"
                          ? "text-[#FB7185]"
                          : "text-cyan-200"
                    }`}
                  >
                    {energyData.signal}
                  </p>
                </div>

                <div className="w-full lg:max-w-md grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-teal-400/25 bg-teal-950/15 p-4">
                    <span className="text-xs font-semibold text-[#2DD4BF]">Harmonious Flow</span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-serif text-3xl font-bold text-white tabular-nums">
                        {energyData.flowPct}%
                      </span>
                      <span className="font-mono text-xs text-teal-300 tabular-nums">
                        {energyData.harmonious.length} aspects
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Conjunctions, trines, and sextiles.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-rose-400/25 bg-rose-950/15 p-4">
                    <span className="text-xs font-semibold text-[#FB7185]">Growth Friction</span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-serif text-3xl font-bold text-white tabular-nums">
                        {energyData.frictionPct}%
                      </span>
                      <span className="font-mono text-xs text-rose-300 tabular-nums">
                        {energyData.challenging.length} aspects
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Squares and oppositions.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {chart && energyData && (
            <EnergyChartMap
              chart={chart}
              contacts={energyData.contacts}
              selectedContactId={selectedContactId}
              onSelectContact={setSelectedContactId}
              onAskQuestion={handleAskQuestion}
            />
          )}

          {chart && energyData && (
            <RealLifeAspectBreakdown
              chart={chart}
              contacts={energyData.contacts}
              onAskQuestion={handleAskQuestion}
              selectedContactId={selectedContactId}
            />
          )}

          {chart && <EnergyFixedStarsAndLots chart={chart} onAskQuestion={handleAskQuestion} />}

          {energyData && <EnergyScoringKey />}
        </div>
      )}

      {/* VIEW 3: DIRECT /energy/real-life ROUTE */}
      {page === "reallife" && (
        <div className="space-y-6">
          {chart && energyData && (
            <RealLifeAspectBreakdown
              chart={chart}
              contacts={energyData.contacts}
              onAskQuestion={handleAskQuestion}
              selectedContactId={selectedContactId}
            />
          )}
          {chart && <EnergyFixedStarsAndLots chart={chart} onAskQuestion={handleAskQuestion} />}
          {energyData && <EnergyScoringKey />}
        </div>
      )}

      {/* VIEW 4: FORECAST (/forecast) */}
      {page === "forecast" && (
        <div className="space-y-6">
          {chart && <D3DailyEnergyChart chart={chart} />}
          {chart && (
            <section aria-label="Transit Weather Timeline" className="space-y-4">
              <div>
                <p className="text-xs font-medium text-cyan-200">Extended Projections</p>
                <h2 className="font-serif text-2xl font-bold text-white">
                  30-Day &amp; 90-Day Planetary Cycle Timeline
                </h2>
              </div>
              <TransitWeatherTimeline chart={chart} />
            </section>
          )}
        </div>
      )}

      {/* VIEW 5: INTERPRETATION (/energy/consultation) */}
      {page === "consultation" && (
        <section
          id="energy-master-interpreter"
          aria-label="Master Astrologer Consultation"
          className="scroll-mt-24 space-y-4 rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-6 sm:p-7"
        >
          <div className="flex items-center gap-2 border-b border-fuchsia-300/15 pb-4">
            <MessageSquare className="h-5 w-5 text-rose-300" />
            <div>
              <h2 className="font-serif text-2xl font-bold text-white">
                Consult the Master Interpreter on Current Transits
              </h2>
              <p className="text-xs text-slate-400">
                Direct synthesis of your natal blueprint against the current sky.
              </p>
            </div>
          </div>

          {chart && (
            <InterpretationPanel
              key={`energy-panel-${chart.input.location || "god"}`}
              chart={chart}
              initialMode="transit"
              initialQuestion={
                new URLSearchParams(window.location.search).get("question") ||
                activeInterpreterQuestion ||
                "What is the single most important planetary transit active for me right now, and how should I align my actions today?"
              }
            />
          )}
        </section>
      )}
    </div>
  );
}
