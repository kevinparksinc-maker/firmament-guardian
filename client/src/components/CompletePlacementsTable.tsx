import { useIsMobile } from "@/hooks/useMobile";
import React, { useState, useMemo } from "react";
import type { ChartResult, ChartRow } from "../../../server/astronomy";
import { FocusedPlacementReading } from "@/components/FocusedPlacementReading";
import { ChevronDown, ChevronUp } from "lucide-react";

const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
  Chiron: "⚷",
  Ceres: "⚳",
  Pallas: "⚴",
  Juno: "⚵",
  Vesta: "⚶",
  "North Node": "☊",
  "South Node": "☋",
  Ascendant: "AC",
  Descendant: "DC",
  Midheaven: "MC",
  "Imum Coeli": "IC",
};

const SIGN_GLYPHS: Record<string, string> = {
  Aries: "♈", Taurus: "♉", Gemini: "♊", Cancer: "♋",
  Leo: "♌", Virgo: "♍", Libra: "♎", Scorpio: "♏",
  Sagittarius: "♐", Capricorn: "♑", Aquarius: "♒", Pisces: "♓",
};

const ELEMENT_MAP: Record<string, { element: "Fire" | "Earth" | "Air" | "Water"; modality: "Cardinal" | "Fixed" | "Mutable"; color: string }> = {
  Aries: { element: "Fire", modality: "Cardinal", color: "text-amber-400 bg-amber-500/10 border-amber-400/30" },
  Taurus: { element: "Earth", modality: "Fixed", color: "text-emerald-400 bg-emerald-500/10 border-emerald-400/30" },
  Gemini: { element: "Air", modality: "Mutable", color: "text-cyan-400 bg-cyan-500/10 border-cyan-400/30" },
  Cancer: { element: "Water", modality: "Cardinal", color: "text-blue-400 bg-blue-500/10 border-blue-400/30" },
  Leo: { element: "Fire", modality: "Fixed", color: "text-amber-400 bg-amber-500/10 border-amber-400/30" },
  Virgo: { element: "Earth", modality: "Mutable", color: "text-emerald-400 bg-emerald-500/10 border-emerald-400/30" },
  Libra: { element: "Air", modality: "Cardinal", color: "text-cyan-400 bg-cyan-500/10 border-cyan-400/30" },
  Scorpio: { element: "Water", modality: "Fixed", color: "text-blue-400 bg-blue-500/10 border-blue-400/30" },
  Sagittarius: { element: "Fire", modality: "Mutable", color: "text-amber-400 bg-amber-500/10 border-amber-400/30" },
  Capricorn: { element: "Earth", modality: "Cardinal", color: "text-emerald-400 bg-emerald-500/10 border-emerald-400/30" },
  Aquarius: { element: "Air", modality: "Fixed", color: "text-cyan-400 bg-cyan-500/10 border-cyan-400/30" },
  Pisces: { element: "Water", modality: "Mutable", color: "text-blue-400 bg-blue-500/10 border-blue-400/30" },
};

const HOUSE_THEMES: Record<number, string> = {
  1: "Self, Identity, Vitality & Appearance",
  2: "Wealth, Values, Material Resources & Voice",
  3: "Communication, Siblings, Curiosity & Mind",
  4: "Home, Family, Roots, Mother & Inner Peace",
  5: "Creativity, Romance, Children & Joy",
  6: "Daily Work, Health, Service & Discipline",
  7: "Partnership, Marriage, Contracts & Others",
  8: "Transformation, Depth, Shared Assets & Rebirth",
  9: "Higher Philosophy, Wisdom, Long Journeys & Dharma",
  10: "Career, Public Reputation, Purpose & Mastery",
  11: "Community, Social Circles, Long-term Goals & Hopes",
  12: "Subconscious, Spirituality, Solitude & Surrender",
};

const DIGNITY_TABLE: Record<string, { domicile: string[]; exaltation: string; fall: string; detriment: string[] }> = {
  Sun: { domicile: ["Leo"], exaltation: "Aries", fall: "Libra", detriment: ["Aquarius"] },
  Moon: { domicile: ["Cancer"], exaltation: "Taurus", fall: "Scorpio", detriment: ["Capricorn"] },
  Mercury: { domicile: ["Gemini", "Virgo"], exaltation: "Virgo", fall: "Pisces", detriment: ["Sagittarius", "Pisces"] },
  Venus: { domicile: ["Taurus", "Libra"], exaltation: "Pisces", fall: "Virgo", detriment: ["Aries", "Scorpio"] },
  Mars: { domicile: ["Aries", "Scorpio"], exaltation: "Capricorn", fall: "Cancer", detriment: ["Taurus", "Libra"] },
  Jupiter: { domicile: ["Sagittarius", "Pisces"], exaltation: "Cancer", fall: "Capricorn", detriment: ["Gemini", "Virgo"] },
  Saturn: { domicile: ["Capricorn", "Aquarius"], exaltation: "Libra", fall: "Aries", detriment: ["Cancer", "Leo"] },
};

const PLANET_DESCRIPTIONS: Record<string, string> = {
  Sun: "Your core identity, vital purpose, and conscious light in this world.",
  Moon: "Your instinctual nature, emotional safety, intuition, and bodily memory.",
  Mercury: "How your intellect processes ideas, writes, speaks, and analyzes truth.",
  Venus: "What brings you pleasure, your relationship style, aesthetic taste, and values.",
  Mars: "Your ambition, physical drive, courage to assert boundaries, and passion.",
  Jupiter: "Where wisdom expands, where luck and optimism find you, and spiritual faith.",
  Saturn: "Where life demands patience, maturity, structure, and lasting mastery.",
  Uranus: "Your capacity for innovation, sudden breakthroughs, and authentic freedom.",
  Neptune: "Your spiritual connection, poetic imagination, dreams, and subtle empathy.",
  Pluto: "Your psychological depths, resilience through crisis, and power of rebirth.",
  Chiron: "The tender wound that awakens self-compassion, mentorship, and practical healing wisdom.",
  Ceres: "How you nurture, receive care, tend daily sustenance, and honor cycles of renewal.",
  Pallas: "Strategic intelligence, pattern recognition, creative problem-solving, and principled craft.",
  Juno: "Mutual commitment, partnership fairness, loyalty, and the covenants you value most.",
  Vesta: "Undivided devotion, sacred focus, inner sanctuary, and what keeps your flame steady.",
  "North Node": "Your evolutionary growth edge and the destiny you are growing into.",
  "South Node": "Your innate masteries from the past and comfort zones to balance.",
  Ascendant: "Your personal presence, rising outlook, and the lens through which you meet life.",
  Descendant: "The qualities you meet through partners, mirrors, and intimate relationships.",
  Midheaven: "Your visible public calling, reputation, vocation, and highest outward direction.",
  "Imum Coeli": "Your private foundations, ancestry, emotional roots, and inner sanctuary.",
};

function getSignFromLongitude(lon: number): string {
  const signs = [
    "Aries", "Taurus", "Gemini", "Cancer",
    "Leo", "Virgo", "Libra", "Scorpio",
    "Sagittarius", "Capricorn", "Aquarius", "Pisces",
  ];
  const norm = ((lon % 360) + 360) % 360;
  return signs[Math.floor(norm / 30)];
}

function getDignityBadge(planetName: string, sign: string): { label: string; color: string } | null {
  const dignity = DIGNITY_TABLE[planetName];
  if (!dignity) return null;

  if (dignity.domicile.includes(sign)) {
    return { label: "Domicile (Home)", color: "text-emerald-300 bg-emerald-950/80 border-emerald-400/40" };
  }
  if (dignity.exaltation === sign) {
    return { label: "Exalted (Peak)", color: "text-amber-300 bg-amber-950/80 border-amber-400/40" };
  }
  if (dignity.detriment.includes(sign)) {
    return { label: "Detriment", color: "text-rose-300 bg-rose-950/80 border-rose-400/40" };
  }
  if (dignity.fall === sign) {
    return { label: "Fall", color: "text-orange-300 bg-orange-950/80 border-orange-400/40" };
  }
  return null;
}

export function CompletePlacementsTable({ chart }: { chart: ChartResult }) {
  const isMobile = useIsMobile();
  const [filter, setFilter] = useState<"all" | "personal" | "outer" | "minor" | "angles">("all");
  const [expandedPlanet, setExpandedPlanet] = useState<string | null>(null);

  // Combine all moving bodies, minor bodies, and cardinal points into one list
  const allRows = useMemo<ChartRow[]>(() => {
    const list: ChartRow[] = [...chart.movingBodies, ...(chart.minorBodies ?? [])];
    if (chart.ascendant) list.push(chart.ascendant);
    if (chart.descendant) list.push(chart.descendant);
    if (chart.midheaven) list.push(chart.midheaven);
    if (chart.imumCoeli) list.push(chart.imumCoeli);
    if (chart.northNode) list.push(chart.northNode);
    if (chart.southNode) list.push(chart.southNode);
    return list;
  }, [chart]);

  const filteredRows = useMemo(() => {
    if (filter === "personal") {
      return allRows.filter(r => ["Sun", "Moon", "Mercury", "Venus", "Mars"].includes(r.name));
    }
    if (filter === "outer") {
      return allRows.filter(r => ["Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].includes(r.name));
    }
    if (filter === "minor") {
      return allRows.filter(r => ["Chiron", "Ceres", "Pallas", "Juno", "Vesta"].includes(r.name));
    }
    if (filter === "angles") {
      return allRows.filter(r => ["Ascendant", "Descendant", "Midheaven", "Imum Coeli", "North Node", "South Node"].includes(r.name));
    }
    return allRows;
  }, [allRows, filter]);

  return (
    <section
      aria-label="Complete Planetary Placements Table"
      className="space-y-5 rounded-2xl border border-fuchsia-300/20 bg-[#140E24]/92 p-5 sm:p-6"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-fuchsia-300/15 pb-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-300">
            Astronomical Inventory
          </p>
          <h2 className="font-serif text-2xl font-semibold tracking-tight text-white">
            Planetary Placements in Your Birth Chart
          </h2>
          <p className="text-xs text-slate-300">
            Every celestial body anchored to your birth moment. Select any row to inspect its synthesis.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-fuchsia-300/20 bg-[#0D0819] p-1 text-xs">
          {[
            { id: "all", label: `All (${allRows.length})` },
            { id: "personal", label: "Personal" },
            { id: "outer", label: "Social & Outer" },
            { id: "minor", label: "Minor Bodies" },
            { id: "angles", label: "Angles & Nodes" },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as "all" | "personal" | "outer" | "minor" | "angles")}
              className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 font-medium transition-colors ${
                filter === tab.id
                  ? "bg-gradient-to-r from-[#D9B66F] via-[#e4b97c] to-[#e9959e] text-slate-950 font-semibold"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop & Tablet Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-fuchsia-300/15 bg-[#0D0819]/90">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-fuchsia-500/[0.06] text-[11px] uppercase tracking-wider text-slate-300">
              <th className="py-3 pl-4 pr-3 font-semibold">Body</th>
              <th className="py-3 px-3 font-semibold">Sign &amp; Degree</th>
              <th className="py-3 px-3 font-semibold">House</th>
              <th className="py-3 px-3 font-semibold">Element &amp; Mode</th>
              <th className="py-3 px-3 font-semibold">Vedic Nakshatra</th>
              <th className="py-3 px-3 font-semibold">Dignity &amp; Motion</th>
              <th className="py-3 pr-4 pl-3 text-right font-semibold">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredRows.map(row => {
              const sign = getSignFromLongitude(row.longitude);
              const signGlyph = SIGN_GLYPHS[sign] || "";
              const planetGlyph = PLANET_GLYPHS[row.name] || row.name.slice(0, 2);
              const elInfo = ELEMENT_MAP[sign];
              const dignity = getDignityBadge(row.name, sign);
              const isExpanded = expandedPlanet === row.name;

              return (
                <React.Fragment key={row.name}>
                  <tr
                    onClick={() => setExpandedPlanet(isExpanded ? null : row.name)}
                    className={`cursor-pointer transition-colors ${
                      isExpanded ? "bg-white/[0.07]" : "hover:bg-white/[0.035]"
                    }`}
                  >
                    <td className="py-3 pl-4 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-base text-cyan-300 font-semibold w-5 text-center">
                          {planetGlyph}
                        </span>
                        <div>
                          <span className="font-semibold text-white text-sm block">{row.name}</span>
                          <span className="text-[11px] text-slate-400 block line-clamp-1">
                            {PLANET_DESCRIPTIONS[row.name] || ""}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-base text-[#D9B66F] font-semibold">{signGlyph}</span>
                        <div>
                          <span className="font-medium text-slate-100">{sign}</span>
                          <span className="block font-mono text-[11px] text-slate-400 tabular-nums">{row.display}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div>
                        <span className="font-medium text-white tabular-nums">House {row.agentHouse ?? row.house}</span>
                        <span className="block text-[11px] text-slate-400 line-clamp-1">
                          {HOUSE_THEMES[row.agentHouse ?? row.house] || ""}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      {elInfo && (
                        <span className={`text-xs font-medium ${elInfo.color.split(" ")[0]}`}>
                          {elInfo.element} · {elInfo.modality}
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <div>
                        <span className="font-medium text-amber-200">{row.overlay?.nakshatra || "—"}</span>
                        {row.overlay?.pada && (
                          <span className="block text-[11px] text-slate-400 font-mono tabular-nums">Pada {row.overlay.pada}</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        {row.retrograde && (
                          <span className="font-mono font-medium text-rose-300">℞ Retrograde</span>
                        )}
                        {dignity && (
                          <span className={`font-medium ${dignity.color.split(" ")[0]}`}>
                            {dignity.label}
                          </span>
                        )}
                        {!row.retrograde && !dignity && (
                          <span className="text-slate-500">Direct</span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 pr-4 pl-3 text-right">
                      <span className="text-cyan-300 hover:text-white inline-flex items-center">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </span>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-white/[0.03]">
                      <td colSpan={7} className="p-4 border-t border-b border-white/10">
                        <div className="rounded-xl border border-fuchsia-300/20 bg-[#140E24] p-4 space-y-3">
                          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                            <div>
                              <span className="text-[11px] uppercase font-semibold text-[#D9B66F] tracking-wider">
                                Placement Blueprint
                              </span>
                              <h4 className="font-serif text-lg font-semibold text-white">
                                {row.name} in {sign} · House {row.agentHouse ?? row.house}
                              </h4>
                            </div>
                            <span className="font-mono text-xs text-slate-400 tabular-nums">{row.display}</span>
                          </div>

                          <p className="text-xs text-slate-300 leading-relaxed">
                            {PLANET_DESCRIPTIONS[row.name] || ""} In {sign}, this expresses with {elInfo?.element.toLowerCase()} and {elInfo?.modality.toLowerCase()} qualities, focusing into {HOUSE_THEMES[row.agentHouse ?? row.house]?.toLowerCase()}.
                          </p>

                          {!isMobile && <FocusedPlacementReading chart={chart} name={row.name} />}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card Layout */}
      <div className="grid gap-3 md:hidden">
        {filteredRows.map(row => {
          const sign = getSignFromLongitude(row.longitude);
          const signGlyph = SIGN_GLYPHS[sign] || "";
          const planetGlyph = PLANET_GLYPHS[row.name] || row.name.slice(0, 2);
          const elInfo = ELEMENT_MAP[sign];
          const dignity = getDignityBadge(row.name, sign);
          const isExpanded = expandedPlanet === row.name;

          return (
            <div
              key={row.name}
              onClick={() => setExpandedPlanet(isExpanded ? null : row.name)}
              className="rounded-xl border border-fuchsia-300/20 bg-[#0D0819]/90 p-4 space-y-2.5 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-lg text-cyan-300 font-semibold w-5 text-center">
                    {planetGlyph}
                  </span>
                  <div>
                    <h3 className="font-semibold text-white text-base leading-tight">{row.name}</h3>
                    <p className="text-xs text-[#D9B66F] font-medium tabular-nums">
                      {signGlyph} {sign} · {row.display}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-semibold text-white block tabular-nums">House {row.agentHouse ?? row.house}</span>
                  {row.overlay?.nakshatra && (
                    <span className="text-[11px] text-amber-200 block font-mono">{row.overlay.nakshatra}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-white/5">
                <div className="flex items-center gap-2 flex-wrap">
                  {elInfo && (
                    <span className={`font-medium ${elInfo.color.split(" ")[0]}`}>
                      {elInfo.element} · {elInfo.modality}
                    </span>
                  )}
                  {row.retrograde && (
                    <span className="font-mono font-medium text-rose-300">· ℞ Retrograde</span>
                  )}
                  {dignity && (
                    <span className={`font-medium ${dignity.color.split(" ")[0]}`}>
                      · {dignity.label}
                    </span>
                  )}
                </div>

                <span className="text-xs text-cyan-300 font-medium inline-flex items-center gap-1">
                  {isExpanded ? "Close" : "Inspect"} {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </span>
              </div>

              {isExpanded && (
                <div
                  onClick={e => e.stopPropagation()}
                  className="rounded-xl border border-fuchsia-300/20 bg-[#140E24] p-3 space-y-2.5 mt-2"
                >
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {PLANET_DESCRIPTIONS[row.name] || ""} Governs {HOUSE_THEMES[row.agentHouse ?? row.house]?.toLowerCase()}.
                  </p>
                  {isMobile && <FocusedPlacementReading chart={chart} name={row.name} />}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
