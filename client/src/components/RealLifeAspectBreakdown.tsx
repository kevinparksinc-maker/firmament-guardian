import React, { useState, useMemo } from "react";
import type { ChartResult } from "../../../server/astronomy";
import { FocusedPlacementReading } from "@/components/FocusedPlacementReading";
import { ENERGY_ASPECT_FLOW } from "@/lib/energyScoring";
import {
  Briefcase,
  ChevronDown,
  ChevronUp,
  Compass,
  Heart,
  MessageSquare,
  Sparkles,
  Zap,
} from "lucide-react";
import { Link } from "wouter";

const MAJOR_ASPECTS = new Set(["conjunction", "trine", "sextile", "square", "opposition"]);

const ASPECT_GLYPHS: Record<string, string> = {
  conjunction: "☌",
  semisextile: "⚺",
  semisquare: "∠",
  quincunx: "⚻",
  sextile: "⚹",
  square: "□",
  trine: "△",
  opposition: "☍",
};

const AREA_HOUSES: Record<"work" | "love" | "mind", Set<number>> = {
  work: new Set([2, 6, 10]),
  love: new Set([3, 7, 11]),
  mind: new Set([1, 4, 8, 12]),
};

const AREA_BODIES: Record<"work" | "love" | "mind", Set<string>> = {
  work: new Set(["Sun", "Mercury", "Jupiter", "Saturn", "Midheaven"]),
  love: new Set(["Moon", "Venus", "Mercury", "Mars", "Descendant"]),
  mind: new Set(["Moon", "Sun", "Mercury", "Mars", "Neptune", "Pluto", "Ascendant", "Imum Coeli"]),
};

interface RealLifeAspectBreakdownProps {
  chart: ChartResult;
  contacts: any[];
  onAskQuestion?: (question: string) => void;
  compact?: boolean;
  totalContactsCount?: number;
  selectedContactId?: string | null;
}

const DEFAULT_VISIBLE_LIMIT = 6;
const COMPACT_VISIBLE_LIMIT = 4;

export function RealLifeAspectBreakdown({
  chart,
  contacts,
  onAskQuestion,
  compact = false,
  totalContactsCount,
  selectedContactId,
}: RealLifeAspectBreakdownProps) {
  const [lifeArea, setLifeArea] = useState<"all" | "work" | "love" | "mind">("all");
  const [impactFilter, setImpactFilter] = useState<"all" | "flow" | "friction">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const aspectItems = useMemo(() => {
    return (contacts || [])
      .map((c: any) => {
        const isMajor = c.majorFactor === 1 || MAJOR_ASPECTS.has(c.aspect);
        const isFlow = c.flow === 1 || (ENERGY_ASPECT_FLOW as Record<string, number>)[c.aspect] === 1;
        const isFriction = c.flow === -1 || (ENERGY_ASPECT_FLOW as Record<string, number>)[c.aspect] === -1;
        return {
          id: c.id,
          transit: c.transit,
          natal: c.natal,
          aspect: c.aspect,
          orb: c.orb,
          isMajor,
          isFlow,
          isFriction,
          strength: Number(c.strength ?? 0),
          natalHouse:
            chart.movingBodies.find(body => body.name === c.natal)?.house ??
            (c.natal === "Ascendant" ? chart.ascendant?.house : undefined),
          transitHouse: chart.transits.find(body => body.name === c.transit)?.house,
        };
      })
      .sort((a, b) => {
        if (b.isMajor !== a.isMajor) return b.isMajor ? 1 : -1;
        if (b.strength !== a.strength) return b.strength - a.strength;
        return a.orb - b.orb;
      });
  }, [chart, contacts]);

  const filteredItems = useMemo(() => {
    return aspectItems.filter(item => {
      if (!compact) {
        if (impactFilter === "flow" && !item.isFlow) return false;
        if (impactFilter === "friction" && !item.isFriction) return false;
      }

      if (lifeArea !== "all") {
        const houses = AREA_HOUSES[lifeArea];
        const bodies = AREA_BODIES[lifeArea];
        const matchesArea =
          (item.natalHouse !== undefined && houses.has(item.natalHouse)) ||
          (item.transitHouse !== undefined && houses.has(item.transitHouse)) ||
          bodies.has(item.transit) ||
          bodies.has(item.natal);
        if (!matchesArea) return false;
      }

      if (!compact && searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesMeta =
          item.transit.toLowerCase().includes(query) ||
          item.natal.toLowerCase().includes(query) ||
          item.aspect.toLowerCase().includes(query) ||
          `house ${item.natalHouse ?? ""} house ${item.transitHouse ?? ""}`.includes(query);
        if (!matchesMeta) return false;
      }

      return true;
    });
  }, [aspectItems, compact, impactFilter, lifeArea, searchQuery]);


  const visibleItems = useMemo(() => {
    if (compact) return filteredItems.slice(0, COMPACT_VISIBLE_LIMIT);
    if (showAll || searchQuery.trim()) return filteredItems;
    return filteredItems.slice(0, DEFAULT_VISIBLE_LIMIT);
  }, [compact, filteredItems, showAll, searchQuery]);

  const toggleCardDetail = (id: string) => {
    setExpandedCards(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-label={compact ? "Top Active Drivers" : "Contact Ledger"}
      className="space-y-5 rounded-3xl border border-white/10 bg-[#080B14]/90 p-5 sm:p-7"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs font-medium text-cyan-200">
            {compact ? "Strongest Influences Right Now" : "Transit-to-Natal Contact Ledger"}
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-bold tracking-tight text-white">
            {compact
              ? "Top Active Drivers"
              : `All Active Contacts (${filteredItems.length} of ${aspectItems.length})`}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1 text-xs">
          {[
            { id: "all", label: "All Areas", icon: Sparkles },
            { id: "mind", label: "Mood & Focus", icon: Zap },
            { id: "work", label: "Work & Money", icon: Briefcase },
            { id: "love", label: "People & Talk", icon: Heart },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setLifeArea(tab.id as any);
                setShowAll(false);
              }}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1.5 font-semibold transition-colors cursor-pointer ${
                lifeArea === tab.id
                  ? "bg-[#D9B66F] text-slate-950 font-bold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <tab.icon size={12} />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {!compact && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "all", label: `All (${aspectItems.length})` },
              { id: "flow", label: "Flow" },
              { id: "friction", label: "Friction" },
            ].map(btn => (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setImpactFilter(btn.id as any);
                  setShowAll(false);
                }}
                className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  impactFilter === btn.id
                    ? "border border-cyan-400/60 bg-cyan-950/60 text-cyan-100"
                    : "border border-white/10 bg-black/30 text-slate-400 hover:text-slate-200"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-60">
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filter by planet, house, or aspect…"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/40 p-6 text-center text-sm text-slate-400">
          <Compass className="mx-auto mb-2 h-6 w-6 text-cyan-400/60" />
          <p>
            {aspectItems.length === 0
              ? "No personal transit-to-natal contacts fall within the 5° orb at this calculated moment."
              : "No active aspects match your current lens or filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {visibleItems.map(item => {
              const aspectGlyph = ASPECT_GLYPHS[item.aspect] || "";
              const aspectName = item.aspect.charAt(0).toUpperCase() + item.aspect.slice(1);
              const showReading = Boolean(expandedCards[item.id]);
              const isHighlighted = selectedContactId === item.id;

              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 sm:p-5 transition-colors ${
                    isHighlighted
                      ? "border-[#D9B66F]/70 bg-[#101628]"
                      : "border-white/15 bg-[#0B1124]/90 hover:border-amber-400/40"
                  }`}
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => toggleCardDetail(item.id)}
                      aria-expanded={showReading}
                      className="flex w-full flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3 text-left cursor-pointer group"
                    >
                      <h3 className="text-sm font-semibold text-amber-200 transition-colors group-hover:text-amber-100">
                        {item.transit} {aspectGlyph} {aspectName} {item.natal}
                      </h3>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {item.transitHouse && item.natalHouse ? `H${item.transitHouse} → H${item.natalHouse} · ` : ""}
                        {item.orb.toFixed(2)}° orb
                      </span>
                    </button>

                    {showReading && (
                      <div className="mt-3 space-y-3">
                        <FocusedPlacementReading
                          chart={chart}
                          name={item.transit}
                          otherName={item.natal}
                          kind="contact"
                          layer="transit"
                          lens={lifeArea}
                        />
                        {onAskQuestion && (
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                onAskQuestion(
                                  `In plain everyday terms: how does transit ${item.transit} ${item.aspect} my natal ${item.natal} show up today, and what should I do?`
                                )
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-200 cursor-pointer"
                            >
                              <MessageSquare size={12} />
                              <span>Discuss in consultation chat →</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleCardDetail(item.id)}
                      aria-expanded={showReading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-950/40 px-3 py-1.5 font-semibold text-cyan-200 transition-colors hover:bg-cyan-900/50 cursor-pointer"
                    >
                      <Sparkles size={12} />
                      <span>{showReading ? "Hide interpretation" : "Key interpretation"}</span>
                      {showReading ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>

                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        item.isFlow ? "text-[#2DD4BF]" : item.isFriction ? "text-[#FB7185]" : "text-slate-400"
                      }`}
                    >
                      {item.isFlow ? "Flow" : item.isFriction ? "Friction" : "Dynamic"} · {item.strength.toFixed(1)} pts
                    </span>
                  </div>
                </article>
              );
            })}
          </div>

          {compact ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
              <span className="text-slate-400 font-mono tabular-nums">
                Showing {visibleItems.length} of {totalContactsCount ?? aspectItems.length} active contacts
              </span>
              <Link
                href="/energy/contacts"
                className="font-semibold text-cyan-300 hover:text-cyan-200 hover:underline"
              >
                Open full contact ledger, sky map &amp; stars →
              </Link>
            </div>
          ) : (
            !searchQuery.trim() &&
            filteredItems.length > DEFAULT_VISIBLE_LIMIT && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setShowAll(v => !v)}
                  className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-950/35 px-4 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-900/45 cursor-pointer"
                >
                  {showAll ? (
                    <>
                      <ChevronUp size={14} />
                      <span>Show Top {DEFAULT_VISIBLE_LIMIT} Contacts</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown size={14} />
                      <span>Show All {filteredItems.length} Matching Contacts</span>
                    </>
                  )}
                </button>
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}
