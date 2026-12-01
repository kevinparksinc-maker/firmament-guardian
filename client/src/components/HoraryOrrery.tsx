import React, { useMemo, useState } from "react";
import { Expand, Minimize2, Sparkles, X } from "lucide-react";
import type { ChartResult, ChartRow, TransitRow } from "../../../server/astronomy";
import type { HoraryChart } from "../../../server/horaryTypes";
import { formatLongitude, normalizeLongitude, ZODIAC_SIGNS } from "@shared/hybrid";
import { threeChartLayers, type WheelLayerId } from "@shared/threeChartWheel";
import {
  buildHoraryEvidenceMap,
  type EvidenceTier,
  type EvidenceVisualTone,
  type HoraryEvidenceItem,
  type HoraryEvidenceMap,
  type OrreryFilterMode,
} from "@shared/horaryEvidenceMap";

export type HoraryOrreryProps = {
  natal?: ChartResult;
  transit: ChartResult;
  god: ChartResult;
  questionHouses: Array<{ house: number; longitude: number; sign?: string; ruler?: string }>;
  chart?: HoraryChart;
  evidenceMap?: HoraryEvidenceMap;
  filterMode?: OrreryFilterMode;
  onFilterModeChange?: (mode: OrreryFilterMode) => void;
  selectedWitnessId?: string | null;
  onSelectWitness?: (witnessId: string | null) => void;
  highlightedIds?: string[];
  onJumpToInterpretation?: (witnessId: string) => void;
  linkedParagraphCount?: number;
};

const GLYPHS: Record<string, string> = {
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
  "North Node": "☊",
  "South Node": "☋",
};

const TONE_HEX: Record<EvidenceVisualTone, string> = {
  gold: "#f4c95d",
  green: "#34d399",
  red: "#f87171",
  blue: "#38bdf8",
  silver: "#e2e8f0",
  subdued: "#64748b",
};

const TIER_LABEL: Record<EvidenceTier, string> = {
  primary: "Primary witness",
  supporting: "Supporting witness",
  contradictory: "Contradictory witness",
  background: "Background condition",
};

const SOURCE_LABEL = {
  horary_traditional: "Traditional Horary",
  god_view: "God View · Fixed Firmament",
  natal_supplement: "Supplemental Natal",
} as const;

const FILTER_OPTIONS: Array<{ id: OrreryFilterMode; label: string }> = [
  { id: "relevant", label: "Question-relevant" },
  { id: "all", label: "All placements" },
  { id: "primary", label: "Primary" },
  { id: "supporting", label: "Supporting" },
  { id: "contradictory", label: "Contradictory" },
  { id: "natal_present", label: "Natal-to-present" },
  { id: "fixed_stars", label: "Fixed stars" },
];

const CX = 330;
const CY = 330;

const point = (longitude: number, radius: number) => {
  // Counterclockwise zodiac progression: 0° Aries at top, 90° Cancer on the left,
  // 180° Libra at the bottom, and 270° Capricorn on the right.
  const angle = ((-90 - longitude) * Math.PI) / 180;
  return { x: CX + Math.cos(angle) * radius, y: CY + Math.sin(angle) * radius };
};

const sectorArcPath = (startLon: number, spanDeg: number, innerR: number, outerR: number) => {
  const endLon = startLon + spanDeg;
  const oStart = point(startLon, outerR);
  const oEnd = point(endLon, outerR);
  const iEnd = point(endLon, innerR);
  const iStart = point(startLon, innerR);
  // Counterclockwise in SVG screen coordinates corresponds to sweep-flag 0 for outer, 1 for inner.
  return [
    `M ${oStart.x.toFixed(2)} ${oStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 0 0 ${oEnd.x.toFixed(2)} ${oEnd.y.toFixed(2)}`,
    `L ${iEnd.x.toFixed(2)} ${iEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 0 1 ${iStart.x.toFixed(2)} ${iStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
};

const distance = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

const formatUtc = (utc?: string) =>
  utc
    ? `${new Date(utc).toLocaleString(undefined, { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} UTC`
    : "Birth profile not included";

function slug(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function isItemIlluminatedForFilter(item: HoraryEvidenceItem, filter: OrreryFilterMode): boolean {
  switch (filter) {
    case "all":
      return item.tier !== "background" || item.kind === "planet" || item.kind === "house";
    case "relevant":
      return item.tier !== "background";
    case "primary":
      return item.tier === "primary";
    case "supporting":
      return item.tier === "supporting";
    case "contradictory":
      return item.tier === "contradictory";
    case "natal_present":
      return item.kind === "natal_contact";
    case "fixed_stars":
      return item.kind === "fixed_star";
    default:
      return item.tier !== "background";
  }
}

export function HoraryOrrery({
  natal,
  transit,
  god,
  questionHouses,
  chart,
  evidenceMap: providedMap,
  filterMode: controlledFilter,
  onFilterModeChange,
  selectedWitnessId: controlledWitnessId,
  onSelectWitness,
  highlightedIds = [],
  onJumpToInterpretation,
  linkedParagraphCount = 0,
}: HoraryOrreryProps) {
  const layers = useMemo(() => threeChartLayers(natal, transit, god), [natal, transit, god]);
  const evidenceMap = useMemo<HoraryEvidenceMap | null>(() => {
    if (providedMap) return providedMap;
    if (chart?.evidenceMap) return chart.evidenceMap;
    if (chart) return buildHoraryEvidenceMap(chart);
    return null;
  }, [providedMap, chart]);

  const [internalFilter, setInternalFilter] = useState<OrreryFilterMode>("relevant");
  const filterMode = controlledFilter ?? internalFilter;
  const setFilterMode = (next: OrreryFilterMode) => {
    if (onFilterModeChange) onFilterModeChange(next);
    else setInternalFilter(next);
  };

  const [visible, setVisible] = useState<Record<WheelLayerId, boolean>>({
    god: true,
    transit: true,
    natal: true,
  });
  const [showHouses, setShowHouses] = useState(true);
  const [showAllStars, setShowAllStars] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [fallbackSelection, setFallbackSelection] = useState<{ layer: WheelLayerId; name: string }>({
    layer: "transit",
    name: "Moon",
  });
  const [internalWitnessId, setInternalWitnessId] = useState<string | null>(() =>
    evidenceMap ? "planet:transit:moon" : null
  );

  const selectedWitnessId =
    controlledWitnessId !== undefined ? controlledWitnessId : internalWitnessId;
  const selectWitness = (id: string | null) => {
    if (onSelectWitness) onSelectWitness(id);
    else setInternalWitnessId(id);
  };

  const itemById = useMemo(
    () => new Map((evidenceMap?.items ?? []).map(item => [item.id, item])),
    [evidenceMap]
  );

  const highlightedSet = useMemo(() => {
    const set = new Set<string>(highlightedIds);
    if (selectedWitnessId) {
      set.add(selectedWitnessId);
      const item = itemById.get(selectedWitnessId);
      item?.relatedIds.forEach(rel => set.add(rel));
    }
    return set;
  }, [highlightedIds, selectedWitnessId, itemById]);

  const selectedWitness = selectedWitnessId ? itemById.get(selectedWitnessId) ?? null : null;

  // Fallback inspection row when rendered standalone without a full HoraryChart
  const activeLayer = layers.find(item => item.id === fallbackSelection.layer) ?? layers[1];
  const fallbackRow = visible[activeLayer.id]
    ? activeLayer.rows.find(row => row.name === fallbackSelection.name)
    : undefined;
  const fallbackContacts =
    fallbackRow && activeLayer.id === "transit"
      ? [...(fallbackRow as TransitRow).natalContacts, ...(fallbackRow as TransitRow).minorNatalContacts]
      : [];

  const handleSelectPlanet = (layerId: WheelLayerId, row: ChartRow) => {
    setFallbackSelection({ layer: layerId, name: row.name });
    if (!evidenceMap) return;
    const transitId = `planet:transit:${slug(row.name)}`;
    if (layerId === "transit" && itemById.has(transitId)) {
      selectWitness(transitId);
      return;
    }
    if (layerId === "natal") {
      const natalContact = evidenceMap.items.find(
        i => i.kind === "natal_contact" && i.planetName === row.name
      );
      if (natalContact) {
        selectWitness(natalContact.id);
        return;
      }
    }
    if (itemById.has(transitId)) {
      selectWitness(transitId);
    }
  };

  // Pre-compute aspect items, fixed-star items, and natal-contact items from evidenceMap
  const aspectItems = useMemo(() => {
    if (!evidenceMap) return [];
    return evidenceMap.items.filter(item => {
      if (item.kind !== "aspect" || !item.aspectMeta) return false;
      if (filterMode === "all") return true;
      if (filterMode === "natal_present" || filterMode === "fixed_stars") {
        return highlightedSet.has(item.id);
      }
      return isItemIlluminatedForFilter(item, filterMode) || highlightedSet.has(item.id);
    });
  }, [evidenceMap, filterMode, highlightedSet]);

  const fixedStarItems = useMemo(() => {
    if (!evidenceMap) return [];
    return evidenceMap.items.filter(item => {
      if (item.kind !== "fixed_star" || !item.aspectMeta) return false;
      if (filterMode === "fixed_stars" || filterMode === "all") return true;
      if (filterMode === "natal_present") return highlightedSet.has(item.id);
      if (filterMode === "primary") return highlightedSet.has(item.id);
      return isItemIlluminatedForFilter(item, filterMode) || highlightedSet.has(item.id);
    });
  }, [evidenceMap, filterMode, highlightedSet]);

  const natalContactItems = useMemo(() => {
    if (!evidenceMap || !natal) return [];
    return evidenceMap.items.filter(item => {
      if (item.kind !== "natal_contact" || !item.aspectMeta) return false;
      if (filterMode === "natal_present" || filterMode === "all") return true;
      if (filterMode === "fixed_stars" || filterMode === "primary") {
        return highlightedSet.has(item.id);
      }
      return isItemIlluminatedForFilter(item, filterMode) || highlightedSet.has(item.id);
    });
  }, [evidenceMap, natal, filterMode, highlightedSet]);

  const countByFilter = useMemo(() => {
    if (!evidenceMap) return null;
    return {
      relevant: evidenceMap.items.filter(i => i.tier !== "background").length,
      primary: evidenceMap.items.filter(i => i.tier === "primary").length,
      supporting: evidenceMap.items.filter(i => i.tier === "supporting").length,
      contradictory: evidenceMap.items.filter(i => i.tier === "contradictory").length,
      natal_present: evidenceMap.items.filter(i => i.kind === "natal_contact").length,
      fixed_stars: evidenceMap.items.filter(i => i.kind === "fixed_star").length,
      all: evidenceMap.items.length,
    };
  }, [evidenceMap]);

  const renderWheelSvg = (enlarged: boolean) => {
    const ascLongitude = questionHouses[0]?.longitude;
    const ascItem = itemById.get("angle:ascendant");
    const ascHighlighted = highlightedSet.has("angle:ascendant");

    return (
      <svg
        viewBox="0 0 660 660"
        className={enlarged ? "h-auto w-[860px] max-w-none" : "h-auto w-full"}
        role="group"
        aria-label="Interactive three-layer Horary Orrery. Select any illuminated planet, house, aspect, or fixed star to inspect its calculated testimony."
      >
        <defs>
          <radialGradient id="orrery-bg-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#121d33" />
            <stop offset="68%" stopColor="#09101f" />
            <stop offset="100%" stopColor="#060a14" />
          </radialGradient>
          <marker
            id="orrery-arrow-green"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#34d399" />
          </marker>
          <marker
            id="orrery-arrow-red"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f87171" />
          </marker>
          <marker
            id="orrery-arrow-subdued"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
          </marker>
        </defs>

        {/* Outer backdrop & degree rim */}
        <circle cx={CX} cy={CY} r="310" fill="url(#orrery-bg-grad)" stroke="#24344d" strokeWidth="1.2" />
        <circle cx={CX} cy={CY} r="301" fill="none" stroke="#334155" strokeOpacity="0.65" />

        {/* Subtle 5-degree calibration ticks on the outer firmament */}
        {Array.from({ length: 72 }, (_, idx) => {
          const deg = idx * 5;
          const isSign = deg % 30 === 0;
          const a = point(deg, isSign ? 295 : 298);
          const b = point(deg, 303);
          return (
            <line
              key={deg}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={isSign ? "#94a3b8" : "#475569"}
              strokeOpacity={isSign ? "0.7" : "0.35"}
              strokeWidth={isSign ? "1.2" : "0.7"}
            />
          );
        })}

        {/* Counterclockwise zodiac sign ring (0° Aries top, Cancer left, Libra bottom, Capricorn right) */}
        {Array.from({ length: 12 }, (_, index) => {
          const p = point(index * 30 + 15, 319);
          return (
            <text
              key={index}
              x={p.x}
              y={p.y}
              fill="#cbd5e1"
              fontSize="10"
              fontWeight="600"
              letterSpacing="0.06em"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {ZODIAC_SIGNS[index].slice(0, 3).toUpperCase()}
            </text>
          );
        })}

        {/* RING 1 (Outer): God View fixed 30° zodiac sectors */}
        {visible.god && (
          <g aria-label="God View fixed celestial sectors">
            <circle cx={CX} cy={CY} r="244" fill="none" stroke="#67e8f9" strokeOpacity="0.28" />
            {Array.from({ length: 12 }, (_, i) => {
              const lonDeg = i * 30;
              const a = point(lonDeg, 244);
              const b = point(lonDeg, 301);
              const lbl = point(lonDeg + 15, 254);
              return (
                <g key={`god-sec-${i + 1}`}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#67e8f9" strokeOpacity="0.22" />
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    fill="#67e8f9"
                    fillOpacity="0.55"
                    fontSize="8.5"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    S{i + 1}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* RING 2 (Middle): Present Conditions — Question-moment Agent Equal Houses with gold/blue illumination */}
        {showHouses && visible.transit && (
          <g aria-label="Question-moment local Equal Houses">
            <circle cx={CX} cy={CY} r="236" fill="none" stroke="#94a3b8" strokeOpacity="0.25" />
            <circle cx={CX} cy={CY} r="177" fill="none" stroke="#94a3b8" strokeOpacity="0.3" />
            {questionHouses.map(house => {
              const houseId = `house:${house.house}`;
              const houseItem = itemById.get(houseId);
              const isPrimaryHouse = evidenceMap?.primaryHouseNumbers.includes(house.house) ?? false;
              const isSupportingHouse = evidenceMap?.supportingHouseNumbers.includes(house.house) ?? false;
              const isSelectedHouse = selectedWitnessId === houseId;
              const isHighlightedHouse = highlightedSet.has(houseId);

              const showIllumination =
                !evidenceMap
                  ? false
                  : filterMode === "all" || filterMode === "relevant"
                    ? isPrimaryHouse || isSupportingHouse || isHighlightedHouse
                    : filterMode === "primary"
                      ? isPrimaryHouse || isHighlightedHouse
                      : filterMode === "supporting"
                        ? isSupportingHouse || isHighlightedHouse
                        : isHighlightedHouse;

              const fillHex = isPrimaryHouse
                ? "#f4c95d"
                : isSupportingHouse
                  ? "#38bdf8"
                  : isHighlightedHouse
                    ? "#f4c95d"
                    : "transparent";

              const fillOpacity = isSelectedHouse
                ? 0.24
                : isHighlightedHouse
                  ? 0.19
                  : isPrimaryHouse && showIllumination
                    ? 0.13
                    : isSupportingHouse && showIllumination
                      ? 0.08
                      : 0;

              const cuspStroke = showIllumination
                ? isPrimaryHouse
                  ? "#f4c95d"
                  : "#38bdf8"
                : "#94a3b8";
              const cuspOpacity = isSelectedHouse || isHighlightedHouse ? 0.95 : showIllumination ? 0.65 : 0.24;

              const a = point(house.longitude, 177);
              const b = point(house.longitude, 236);
              const labelPos = point(house.longitude + 15, 188);

              return (
                <g
                  key={`q-house-${house.house}`}
                  role={houseItem ? "button" : undefined}
                  tabIndex={houseItem ? 0 : undefined}
                  aria-label={houseItem ? `${houseItem.label}: ${houseItem.positionDisplay}` : `House ${house.house}`}
                  onClick={houseItem ? () => selectWitness(houseId) : undefined}
                  onKeyDown={
                    houseItem
                      ? e => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectWitness(houseId);
                          }
                        }
                      : undefined
                  }
                  className={houseItem ? "cursor-pointer outline-none" : undefined}
                >
                  <path
                    d={sectorArcPath(house.longitude, 30, 177, 236)}
                    fill={fillHex}
                    fillOpacity={fillOpacity}
                    stroke={isSelectedHouse ? "#f4c95d" : "none"}
                    strokeWidth={isSelectedHouse ? "1.5" : "0"}
                  />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={cuspStroke}
                    strokeOpacity={cuspOpacity}
                    strokeWidth={showIllumination ? "1.3" : "0.8"}
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    fill={showIllumination ? (isPrimaryHouse ? "#fde68a" : "#7dd3fc") : "#94a3b8"}
                    fillOpacity={showIllumination ? "1" : "0.55"}
                    fontSize={showIllumination ? "10" : "8.5"}
                    fontWeight={showIllumination ? "700" : "400"}
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    H{house.house}
                  </text>
                  <title>
                    {houseItem
                      ? `${houseItem.label} · ${houseItem.positionDisplay}`
                      : `Question House ${house.house}`}
                  </title>
                </g>
              );
            })}
          </g>
        )}

        {/* RING 3 (Inner): Natal Configuration — Birth-moment Agent Equal Houses */}
        {showHouses && visible.natal && natal && (
          <g aria-label="Natal birth-moment local Equal Houses">
            <circle cx={CX} cy={CY} r="171" fill="none" stroke="#f4c95d" strokeOpacity="0.22" />
            <circle cx={CX} cy={CY} r="111" fill="none" stroke="#f4c95d" strokeOpacity="0.22" />
            {natal.houses.map((longitude, i) => {
              const a = point(longitude, 111);
              const b = point(longitude, 171);
              const labelPos = point(longitude + 15, 122);
              return (
                <g key={`n-house-${i + 1}`}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#f4c95d" strokeOpacity="0.22" />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    fill="#f4c95d"
                    fillOpacity="0.55"
                    fontSize="8.5"
                    textAnchor="middle"
                    dominantBaseline="middle"
                  >
                    H{i + 1}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Ascendant & Descendant horizon anchors */}
        {showHouses && visible.transit && ascLongitude != null && (
          <g
            role={ascItem ? "button" : undefined}
            tabIndex={ascItem ? 0 : undefined}
            aria-label={ascItem ? `${ascItem.label}: ${ascItem.positionDisplay}` : "Question Ascendant"}
            onClick={ascItem ? () => selectWitness("angle:ascendant") : undefined}
            onKeyDown={
              ascItem
                ? e => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      selectWitness("angle:ascendant");
                    }
                  }
                : undefined
            }
            className={ascItem ? "cursor-pointer outline-none" : undefined}
          >
            {[
              [ascLongitude, "ASC"],
              [normalizeLongitude(ascLongitude + 180), "DSC"],
            ].map(([lonVal, lbl]) => {
              const pOuter = point(Number(lonVal), 240);
              const pInner = point(Number(lonVal), 177);
              const pText = point(Number(lonVal), 247);
              const isAsc = lbl === "ASC";
              return (
                <g key={String(lbl)}>
                  <line
                    x1={pInner.x}
                    y1={pInner.y}
                    x2={pOuter.x}
                    y2={pOuter.y}
                    stroke={isAsc ? "#f4c95d" : "#94a3b8"}
                    strokeWidth={isAsc ? (ascHighlighted ? "2.6" : "2") : "1.1"}
                    strokeOpacity={isAsc ? "0.95" : "0.5"}
                  />
                  <text
                    x={pText.x}
                    y={pText.y}
                    fontSize="9.5"
                    fontWeight="700"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isAsc ? "#fde68a" : "#94a3b8"}
                  >
                    {lbl}
                  </text>
                </g>
              );
            })}
          </g>
        )}
        {showHouses && visible.natal && natal?.ascendant?.longitude != null && (
          <g>
            {[
              [natal.ascendant.longitude, "N·ASC"],
              [normalizeLongitude(natal.ascendant.longitude + 180), "N·DSC"],
            ].map(([lonVal, lbl]) => {
              const pText = point(Number(lonVal), 173);
              return (
                <text
                  key={String(lbl)}
                  x={pText.x}
                  y={pText.y}
                  fontSize="7.5"
                  textAnchor="middle"
                  fill="#f4c95d"
                  fillOpacity="0.65"
                >
                  {lbl}
                </text>
              );
            })}
          </g>
        )}

        {/* Background catalog stars (only when toggled on by user) */}
        {showAllStars &&
          visible.god &&
          god.frozenStars.map(star => {
            const p = point(star.longitude, 296);
            return (
              <g key={`bg-star-${star.name}`} opacity="0.32">
                <text x={p.x} y={p.y} fill="#cbd5e1" fontSize="9" textAnchor="middle" dominantBaseline="middle">
                  ✦
                </text>
                <title>{`${star.name} · ${star.display} (background fixed star)`}</title>
              </g>
            );
          })}

        {/* ACTIVE FIXED-STAR WITNESSES (White / Silver illumination on Outer Ring + sightlines to Middle Ring) */}
        {visible.god &&
          fixedStarItems.map(item => {
            const meta = item.aspectMeta!;
            const starPos = point(meta.fromLongitude, 292);
            const targetPos = point(meta.toLongitude, 205);
            const starLabelPos = point(meta.fromLongitude, 281);
            const isSelected = selectedWitnessId === item.id;
            const isHighlighted = highlightedSet.has(item.id);
            const strokeColor = item.visualTone === "subdued" && !isHighlighted ? "#64748b" : "#e2e8f0";
            const opacity = isSelected || isHighlighted ? 0.96 : item.tier === "background" ? 0.35 : 0.82;

            return (
              <g
                key={item.id}
                role="button"
                tabIndex={0}
                aria-label={`${item.label}: ${item.positionDisplay}`}
                onClick={() => selectWitness(item.id)}
                onKeyDown={e => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectWitness(item.id);
                  }
                }}
                className="cursor-pointer outline-none"
                opacity={opacity}
              >
                {visible.transit && (
                  <line
                    x1={starPos.x}
                    y1={starPos.y}
                    x2={targetPos.x}
                    y2={targetPos.y}
                    stroke={strokeColor}
                    strokeWidth={isSelected || isHighlighted ? "1.8" : "1.1"}
                    strokeDasharray="2 3"
                  />
                )}
                <circle
                  cx={starPos.x}
                  cy={starPos.y}
                  r={isSelected || isHighlighted ? 9 : 6}
                  fill="#f8fafc"
                  fillOpacity={isSelected || isHighlighted ? "0.24" : "0.12"}
                />
                <text
                  x={starPos.x}
                  y={starPos.y}
                  fill="#ffffff"
                  fontSize={isSelected || isHighlighted ? "14" : "12"}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  ✦
                </text>
                <text
                  x={starLabelPos.x}
                  y={starLabelPos.y}
                  fill="#f1f5f9"
                  fontSize="7.5"
                  fontWeight={isSelected || isHighlighted ? "700" : "500"}
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {item.starName}
                </text>
                <title>{`${item.label} · ${item.positionDisplay}`}</title>
              </g>
            );
          })}

        {/* QUESTION-MOMENT ASPECT LINES (Green = harmonious/conjunction, Red = friction; Solid+arrow = applying, Dashed = separating) */}
        {visible.transit &&
          aspectItems.map(item => {
            const meta = item.aspectMeta!;
            const pFrom = point(meta.fromLongitude, 198);
            const pTo = point(meta.toLongitude, 198);
            const midX = (pFrom.x + pTo.x) / 2;
            const midY = (pFrom.y + pTo.y) / 2;
            const isSelected = selectedWitnessId === item.id;
            const isHighlighted = highlightedSet.has(item.id);
            const isApplying = meta.phase === "applying";
            const isSeparating = meta.phase === "separating";

            const strokeHex =
              item.tier === "background" && !isHighlighted
                ? "#64748b"
                : meta.isHarmonious
                  ? TONE_HEX.green
                  : TONE_HEX.red;

            const markerEnd = isApplying
              ? item.tier === "background" && !isHighlighted
                ? "url(#orrery-arrow-subdued)"
                : meta.isHarmonious
                  ? "url(#orrery-arrow-green)"
                  : "url(#orrery-arrow-red)"
              : undefined;

            // Trim endpoints slightly so arrows land cleanly outside planet circles
            const dx = pTo.x - pFrom.x;
            const dy = pTo.y - pFrom.y;
            const len = Math.hypot(dx, dy) || 1;
            const inset = Math.min(11, len * 0.2);
            const x1 = pFrom.x + (dx / len) * inset;
            const y1 = pFrom.y + (dy / len) * inset;
            const x2 = pTo.x - (dx / len) * inset;
            const y2 = pTo.y - (dy / len) * inset;

            return (
              <g
                key={item.id}
                role="button"
                tabIndex={0}
                aria-label={`${item.label} (${meta.phase}, ${meta.orb}° orb)`}
                onClick={() => selectWitness(item.id)}
                onKeyDown={e => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectWitness(item.id);
                  }
                }}
                className="cursor-pointer outline-none"
                opacity={isSelected || isHighlighted ? 1 : item.tier === "background" ? 0.25 : 0.85}
              >
                {/* Invisible wider hit target for effortless mobile & desktop clicks */}
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="12" />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={strokeHex}
                  strokeWidth={isSelected || isHighlighted ? "2.6" : isApplying ? "1.9" : "1.4"}
                  strokeDasharray={isSeparating ? "6 4" : undefined}
                  markerEnd={markerEnd}
                />
                {isSeparating && (
                  <circle
                    cx={midX}
                    cy={midY}
                    r="3.2"
                    fill="#070c16"
                    stroke={strokeHex}
                    strokeWidth="1.3"
                  />
                )}
                {isApplying && (
                  <circle cx={midX} cy={midY} r="2.6" fill={strokeHex} />
                )}
                <title>{`${item.label} · ${meta.orb.toFixed(2)}° orb · ${meta.phase}`}</title>
              </g>
            );
          })}

        {/* SUPPLEMENTAL NATAL-TO-PRESENT INTERACTION LINES (Middle Ring ↔ Inner Ring) */}
        {visible.natal &&
          visible.transit &&
          (evidenceMap
            ? natalContactItems.map(item => {
                const meta = item.aspectMeta!;
                const a = point(meta.fromLongitude, 205);
                const b = point(meta.toLongitude, 140);
                const isSelected = selectedWitnessId === item.id;
                const isHighlighted = highlightedSet.has(item.id);
                const strokeHex = meta.isHarmonious ? TONE_HEX.green : TONE_HEX.red;

                return (
                  <g
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${item.label} (${meta.orb}° orb)`}
                    onClick={() => selectWitness(item.id)}
                    onKeyDown={e => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        selectWitness(item.id);
                      }
                    }}
                    className="cursor-pointer outline-none"
                    opacity={isSelected || isHighlighted ? 0.98 : item.tier === "background" ? 0.25 : 0.72}
                  >
                    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth="10" />
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={strokeHex}
                      strokeWidth={isSelected || isHighlighted ? "2.2" : "1.3"}
                      strokeDasharray="3 3"
                    />
                    <title>{`${item.label} · ${meta.orb.toFixed(2)}° orb (supplemental natal contact)`}</title>
                  </g>
                );
              })
            : fallbackRow &&
              fallbackContacts.map(contact => {
                const natalBody = natal?.movingBodies.find(row => row.name === contact.natalName);
                if (!natalBody) return null;
                const a = point(fallbackRow.longitude, 205);
                const b = point(natalBody.longitude, 140);
                return (
                  <line
                    key={`${contact.natalName}-${contact.aspect}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#f4c95d"
                    strokeOpacity="0.65"
                    strokeDasharray="4 4"
                  >
                    <title>{`${fallbackRow.name} ${contact.aspect} natal ${contact.natalName} · ${Number(contact.orb).toFixed(2)}° orb`}</title>
                  </line>
                );
              }))}

        {/* PLANETARY BODIES ACROSS ALL THREE RINGS */}
        {layers
          .filter(item => visible[item.id])
          .map(layerItem => (
            <g key={layerItem.id}>
              <circle
                cx={CX}
                cy={CY}
                r={layerItem.radius}
                fill="none"
                stroke={layerItem.color}
                strokeOpacity="0.32"
                strokeWidth="0.9"
              />
              {layerItem.rows.map((row, index) => {
                const neighbors = layerItem.rows
                  .slice(0, index)
                  .filter(other => distance(other.longitude, row.longitude) < 7).length;
                const radius = layerItem.radius + ((neighbors % 3) - 1) * 10;
                const p = point(row.longitude, radius);
                const labelPos = point(row.longitude, radius + 14);

                const transitWitnessId = `planet:transit:${slug(row.name)}`;
                const witnessItem = layerItem.id === "transit" ? itemById.get(transitWitnessId) : undefined;
                const isNatalContacted =
                  layerItem.id === "natal" &&
                  natalContactItems.some(nc => nc.planetName === row.name && (nc.tier !== "background" || filterMode === "natal_present"));
                const isGodSignificator =
                  layerItem.id === "god" &&
                  Boolean(evidenceMap?.primaryPlanetNames.includes(row.name));

                const isHighlighted =
                  (layerItem.id === "transit" && highlightedSet.has(transitWitnessId)) ||
                  (layerItem.id === "natal" &&
                    natalContactItems.some(nc => nc.planetName === row.name && highlightedSet.has(nc.id)));

                const isSelected =
                  (layerItem.id === "transit" && selectedWitnessId === transitWitnessId) ||
                  (!evidenceMap && fallbackSelection.layer === layerItem.id && fallbackSelection.name === row.name);

                // Determine illumination tone & opacity strictly from calculated evidence relevance
                let fillHex = layerItem.color;
                let opacity = 0.92;
                let dotRadius = isSelected ? 7.5 : 5;

                if (evidenceMap) {
                  if (layerItem.id === "transit" && witnessItem) {
                    const activeForFilter = isItemIlluminatedForFilter(witnessItem, filterMode) || isHighlighted;
                    if (activeForFilter) {
                      fillHex = TONE_HEX[witnessItem.visualTone];
                      opacity = 1;
                      dotRadius = isSelected || isHighlighted ? 8 : witnessItem.tier === "primary" ? 6.8 : 5.6;
                    } else {
                      fillHex = TONE_HEX.subdued;
                      opacity = filterMode === "all" ? 0.55 : 0.25;
                      dotRadius = 4;
                    }
                  } else if (layerItem.id === "natal") {
                    if (isNatalContacted || isHighlighted) {
                      fillHex = "#f4c95d";
                      opacity = 0.95;
                      dotRadius = isHighlighted ? 7 : 5.4;
                    } else {
                      fillHex = "#94a3b8";
                      opacity = filterMode === "all" ? 0.5 : 0.24;
                      dotRadius = 3.8;
                    }
                  } else if (layerItem.id === "god") {
                    if (isGodSignificator && (filterMode === "all" || filterMode === "relevant" || filterMode === "primary")) {
                      fillHex = "#67e8f9";
                      opacity = 0.72;
                      dotRadius = 4.6;
                    } else {
                      fillHex = "#64748b";
                      opacity = filterMode === "all" ? 0.45 : 0.2;
                      dotRadius = 3.5;
                    }
                  }
                }

                return (
                  <g
                    key={row.name}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${layerItem.label}: ${row.name}, ${row.display}`}
                    onClick={() => handleSelectPlanet(layerItem.id, row)}
                    onKeyDown={event => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleSelectPlanet(layerItem.id, row);
                      }
                    }}
                    className="cursor-pointer outline-none focus:opacity-75"
                    opacity={opacity}
                  >
                    <circle cx={p.x} cy={p.y} r="15" fill="transparent" />
                    {(isSelected || isHighlighted) && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={dotRadius + 5}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="1.4"
                        strokeOpacity="0.85"
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={dotRadius}
                      fill={fillHex}
                      stroke={isSelected ? "#ffffff" : "#07111f"}
                      strokeWidth="1.8"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill={fillHex}
                      fontSize={dotRadius >= 6.5 ? "13.5" : "11.5"}
                      fontWeight={dotRadius >= 6.5 ? "700" : "500"}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {GLYPHS[row.name] ?? row.name.slice(0, 2)}
                    </text>
                    <title>
                      {`${layerItem.label} · ${row.name} · ${row.display}${witnessItem ? ` · ${TIER_LABEL[witnessItem.tier]}` : ""}`}
                    </title>
                  </g>
                );
              })}
            </g>
          ))}

        {/* Central Polaris axis */}
        <circle cx={CX} cy={CY} r="88" fill="#0d1729" stroke="#67e8f9" strokeOpacity="0.28" />
        <text x={CX} y="321" textAnchor="middle" fill="#f8fafc" fontFamily="Georgia, serif" fontSize="16" letterSpacing="0.12em">
          POLARIS
        </text>
        <text x={CX} y="343" textAnchor="middle" fill="#94a3b8" fontSize="9.5">
          Fixed firmament axis
        </text>
      </svg>
    );
  };

  const renderInspectorPanel = () => (
    <aside
      className="flex flex-col justify-between space-y-4 rounded-xl border border-white/10 bg-[#0b1220] p-4"
      aria-live="polite"
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <h3 className="text-sm font-semibold text-white">Evidence inspector</h3>
          {selectedWitness && (
            <button
              type="button"
              onClick={() => selectWitness(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Clear
            </button>
          )}
        </div>

        {selectedWitness ? (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-medium" style={{ color: TONE_HEX[selectedWitness.visualTone] }}>
                {TIER_LABEL[selectedWitness.tier]} · {SOURCE_LABEL[selectedWitness.sourceLayer]}
              </p>
              <p className="mt-1 font-serif text-xl text-white">{selectedWitness.label}</p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-cyan-100">
                {selectedWitness.positionDisplay}
              </p>
            </div>

            <div className="space-y-2.5 border-t border-white/10 pt-3 text-xs leading-5">
              <div>
                <p className="font-semibold text-slate-200">Role in your question</p>
                <p className="mt-0.5 text-slate-300">{selectedWitness.roleInQuestion}</p>
              </div>

              <div>
                <p className="font-semibold text-slate-200">Plain-language meaning</p>
                <p className="mt-0.5 text-slate-200">{selectedWitness.plainLanguage}</p>
              </div>

              <div>
                <p className="font-semibold text-slate-200">Contribution to judgment</p>
                <p className="mt-0.5 text-slate-300">{selectedWitness.judgmentContribution}</p>
              </div>

              {selectedWitness.relationships.length > 0 && (
                <div>
                  <p className="font-semibold text-slate-200">Relevant relationships</p>
                  <ul className="mt-1 space-y-1 text-slate-400">
                    {selectedWitness.relationships.map((rel, i) => (
                      <li key={i} className="leading-5">
                        · {rel}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {onJumpToInterpretation && linkedParagraphCount > 0 && (
              <button
                type="button"
                onClick={() => onJumpToInterpretation(selectedWitness.id)}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-amber-300/35 bg-amber-300/10 px-3 py-2 text-xs font-medium text-amber-100 transition hover:bg-amber-300/20"
              >
                <Sparkles className="h-3.5 w-3.5" />
                View in written interpretation ({linkedParagraphCount})
              </button>
            )}
          </div>
        ) : fallbackRow ? (
          <div className="space-y-2.5">
            <p className="text-xs font-medium" style={{ color: activeLayer.color }}>
              {activeLayer.label}
            </p>
            <p className="text-xl text-white">
              {fallbackRow.name} {fallbackRow.retrograde ? "℞" : ""}
            </p>
            <p className="font-mono text-sm tabular-nums text-slate-200">
              {formatLongitude(fallbackRow.longitude)}
            </p>
            <p className="text-xs leading-5 text-slate-400">
              {formatUtc(activeLayer.utc)}
              <br />
              {activeLayer.id === "god"
                ? `Fixed celestial sector ${fallbackRow.godHouse ?? fallbackRow.house}; no local Ascendant.`
                : `${activeLayer.id === "natal" ? "Birth" : "Question-time"} local House ${fallbackRow.agentHouse ?? fallbackRow.house}.`}
            </p>
            <p className="text-xs leading-5 text-slate-400">
              Source:{" "}
              {fallbackRow.coordinateSource === "external-xyz"
                ? "supplied Cartesian XYZ"
                : fallbackRow.coordinateSource === "swiss-ephemeris"
                  ? "Swiss Ephemeris equatorial XYZ"
                  : "calculated chart record"}
              .
            </p>
            {activeLayer.id === "transit" && (
              <div className="border-t border-white/10 pt-3">
                <p className="mb-1.5 text-xs font-medium text-amber-100">Contacts to natal placements</p>
                {fallbackContacts.length ? (
                  fallbackContacts.map(contact => (
                    <p key={`${contact.natalName}-${contact.aspect}`} className="font-mono text-xs leading-6 tabular-nums text-slate-300">
                      {contact.aspect} natal {contact.natalName} · {Number(contact.orb).toFixed(2)}° orb
                    </p>
                  ))
                ) : (
                  <p className="text-xs leading-5 text-slate-400">
                    {natal
                      ? "No contact returned within the active orb."
                      : "Include a complete natal profile to calculate personal contacts."}
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm leading-6 text-slate-400">
            Select any illuminated planet, house wedge, aspect line, or fixed star on the Orrery—or click a paragraph in your reading—to inspect its exact testimony.
          </p>
        )}
      </div>

      <div className="space-y-2.5 border-t border-white/10 pt-3 text-xs text-slate-300">
        <label className="flex min-h-[32px] cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={showHouses}
            onChange={event => setShowHouses(event.target.checked)}
          />
          Local Equal House divisions
        </label>
        <label className="flex min-h-[32px] cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={showAllStars}
            onChange={event => setShowAllStars(event.target.checked)}
          />
          Show passive catalog fixed stars
        </label>
        {!natal && (
          <p className="text-xs leading-5 text-amber-200/90">
            The natal ring is empty until you enable a complete birth profile and cast again.
          </p>
        )}
      </div>
    </aside>
  );

  return (
    <section
      className="rounded-2xl border border-white/12 bg-[#0a101d] p-4 shadow-2xl shadow-black/25 sm:p-6"
      aria-label="God View, transit and natal chart wheel"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-medium tracking-wide text-cyan-200">
            Three-Layer Celestial Evidence Map
          </p>
          <h2 className="mt-1 font-serif text-2xl text-white sm:text-3xl">
            God View · Present Conditions · Natal
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">
            All three rings share the same celestial coordinate system, but they do not share the same house boundaries.
            The outer ring shows God View on the fixed celestial zodiac and active fixed stars; the middle ring shows the question-moment sky with local Equal Houses; and the inner ring shows your natal chart when supplied.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Counterclockwise zodiac progression: 0° Aries at the top, Cancer on the left, Libra at the bottom, and Capricorn on the right.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-pressed={zoom}
            onClick={() => setZoom(value => !value)}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-white/[0.1]"
          >
            {zoom ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
            {zoom ? "Fit wheel" : "Enlarge wheel"}
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-xs font-medium text-cyan-100 transition hover:bg-cyan-300/20"
          >
            Fullscreen
          </button>
        </div>
      </div>

      {/* Interactive Evidence Filter Controls (Requirement 8) */}
      {evidenceMap && (
        <div className="mt-4 space-y-2">
          <div
            className="flex gap-1.5 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Orrery evidence filter"
          >
            {FILTER_OPTIONS.map(option => {
              const disabled = option.id === "natal_present" && !natal;
              const active = filterMode === option.id;
              const count = countByFilter ? countByFilter[option.id] : null;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={disabled}
                  onClick={() => setFilterMode(option.id)}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "border-amber-300/60 bg-amber-300/15 text-amber-100"
                      : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white"
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {option.label}
                  {count !== null && !disabled ? ` (${count})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Ring Layer Visibility Toggles */}
      <div className="my-3 flex flex-wrap items-center gap-2 text-xs" aria-label="Visible chart layers">
        {layers.map(item => {
          const ringTitle =
            item.id === "god"
              ? "Outer · God View"
              : item.id === "transit"
                ? "Middle · Present Conditions"
                : "Inner · Natal";
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={visible[item.id]}
              disabled={!item.rows.length}
              onClick={() => setVisible(current => ({ ...current, [item.id]: !current[item.id] }))}
              className="min-h-[38px] whitespace-nowrap rounded-lg border px-3 py-1.5 font-medium transition disabled:opacity-40"
              style={{
                color: item.color,
                borderColor: visible[item.id] ? `${item.color}88` : "#334155",
                background: visible[item.id] ? `${item.color}14` : "transparent",
              }}
            >
              {visible[item.id] && item.rows.length ? "Visible" : "Hidden"} · {ringTitle}
              {!item.rows.length ? " (not calculated)" : ""}
            </button>
          );
        })}
      </div>

      {/* Main Orrery Canvas + Bidirectional Evidence Inspector */}
      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border border-white/10 bg-[#060a14] p-2">
          {renderWheelSvg(zoom)}
        </div>
        {renderInspectorPanel()}
      </div>

      {/* Clear Visual Legend (Requirement 3 — text + SVG swatches, never hue-only) */}
      <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3.5 text-xs text-slate-300">
        <p className="mb-2 font-semibold text-slate-200">Visual evidence legend</p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 shrink-0 rounded-full bg-[#f4c95d]" aria-hidden="true" />
            <span><strong className="text-amber-100">Gold</strong> — Primary significators, Ascendant &amp; governing houses</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 shrink-0 rounded-full bg-[#38bdf8]" aria-hidden="true" />
            <span><strong className="text-sky-200">Blue</strong> — Relevant supporting present conditions</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 shrink-0 rounded-full bg-[#e2e8f0]" aria-hidden="true" />
            <span><strong className="text-white">Silver / White ✦</strong> — Qualifying fixed-star witnesses</span>
          </div>
          <div className="flex items-center gap-2">
            <svg width="28" height="10" className="shrink-0" aria-hidden="true">
              <line x1="1" y1="5" x2="21" y2="5" stroke="#34d399" strokeWidth="2" />
              <polygon points="20,2 27,5 20,8" fill="#34d399" />
            </svg>
            <span><strong className="text-emerald-200">Green solid + arrow</strong> — Applying harmonious / conjunction</span>
          </div>
          <div className="flex items-center gap-2">
            <svg width="28" height="10" className="shrink-0" aria-hidden="true">
              <line x1="1" y1="5" x2="21" y2="5" stroke="#f87171" strokeWidth="2" />
              <polygon points="20,2 27,5 20,8" fill="#f87171" />
            </svg>
            <span><strong className="text-rose-200">Red solid + arrow</strong> — Applying friction / challenge</span>
          </div>
          <div className="flex items-center gap-2">
            <svg width="28" height="10" className="shrink-0" aria-hidden="true">
              <line x1="1" y1="5" x2="27" y2="5" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 3" />
              <circle cx="14" cy="5" r="2.8" fill="#060a14" stroke="#94a3b8" strokeWidth="1.2" />
            </svg>
            <span><strong className="text-slate-200">Dashed + open ring</strong> — Separating aspect (recent past)</span>
          </div>
        </div>
        <p className="mt-2.5 text-[11px] leading-5 text-slate-400">
          Subdued slate markers are calculated background placements not directly governing this question. Dotted lines link active fixed stars (outer ring) or supplemental natal contacts (inner ring) to the present sky.
        </p>
      </div>

      {/* Direct Planet Selectors per Ring (accessible keyboard + mobile tap grid) */}
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {layers
          .filter(item => visible[item.id])
          .map(item => (
            <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <h3 className="text-xs font-semibold" style={{ color: item.color }}>
                {item.id === "god"
                  ? "Outer · God View"
                  : item.id === "transit"
                    ? "Middle · Present Conditions"
                    : "Inner · Natal Configuration"}
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">{formatUtc(item.utc)}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {item.rows.map(row => {
                  const tId = `planet:transit:${slug(row.name)}`;
                  const wItem = item.id === "transit" ? itemById.get(tId) : undefined;
                  const active =
                    (item.id === "transit" && selectedWitnessId === tId) ||
                    (!evidenceMap && fallbackSelection.layer === item.id && fallbackSelection.name === row.name);
                  const dimmed = Boolean(evidenceMap && item.id === "transit" && wItem && wItem.tier === "background" && filterMode !== "all");
                  return (
                    <button
                      key={row.name}
                      type="button"
                      onClick={() => handleSelectPlanet(item.id, row)}
                      aria-pressed={active}
                      className={`min-h-[36px] rounded-md border px-2 py-1 text-xs transition ${
                        active
                          ? "border-amber-300/70 bg-amber-300/15 text-white"
                          : dimmed
                            ? "border-white/5 text-slate-500 hover:border-white/15 hover:text-slate-300"
                            : "border-white/15 text-slate-200 hover:border-white/30"
                      }`}
                    >
                      {GLYPHS[row.name] ?? ""} {row.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
      </div>

      {/* Fullscreen High-Resolution Orrery Inspection Modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded three-layer Horary Orrery inspection"
        >
          <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#080d1a] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
              <div>
                <p className="text-xs font-medium text-cyan-200">Expanded Orrery Inspection</p>
                <p className="text-sm text-slate-300">
                  {evidenceMap?.question ?? "God View · Present Conditions · Natal"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
            <div className="grid flex-1 gap-4 overflow-y-auto p-4 lg:grid-cols-[minmax(0,1fr)_340px] sm:p-6">
              <div className="flex items-center justify-center rounded-xl border border-white/10 bg-[#050912] p-2">
                <div className="w-full max-w-[720px]">{renderWheelSvg(false)}</div>
              </div>
              {renderInspectorPanel()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
