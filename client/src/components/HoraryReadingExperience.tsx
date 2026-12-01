import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  Clock3,
  Compass,
  Eye,
  Layers3,
  Orbit,
  Sparkles,
} from "lucide-react";
import type { HoraryChart } from "../../../server/horaryTypes";
import { formatLongitude } from "@shared/hybrid";
import {
  buildHoraryEvidenceMap,
  linkReadingToEvidence,
  type HoraryEvidenceItem,
  type OrreryFilterMode,
} from "@shared/horaryEvidenceMap";
import { HoraryOrrery } from "./HoraryOrrery";
import { HoraryLookaheadEvidence } from "./HoraryLookaheadEvidence";
import { TraditionalHoraryEvidence } from "./TraditionalHoraryEvidence";
import { FrameRelationshipPanel } from "./FrameRelationshipPanel";

type Props = {
  chart: HoraryChart;
  reading: string | null;
  filterMode: OrreryFilterMode;
  onFilterModeChange: (mode: OrreryFilterMode) => void;
  selectedWitnessId: string | null;
  onSelectWitness: (id: string | null) => void;
  activeParagraphId: string | null;
  onSelectParagraph: (id: string | null) => void;
  onSaveReading?: () => void;
  isSaved?: boolean;
};

const SOURCE_BADGE_TEXT = {
  horary_traditional: "Traditional Horary",
  god_view: "God View · Fixed Stars",
  natal_supplement: "Supplemental Natal",
} as const;

export function HoraryReadingExperience({
  chart,
  reading,
  filterMode,
  onFilterModeChange,
  selectedWitnessId,
  onSelectWitness,
  activeParagraphId,
  onSelectParagraph,
  onSaveReading,
  isSaved = false,
}: Props) {
  const orreryRef = useRef<HTMLDivElement | null>(null);
  const paragraphRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [showTechnicalLedger, setShowTechnicalLedger] = useState(false);

  const evidenceMap = useMemo(
    () => chart.evidenceMap ?? buildHoraryEvidenceMap(chart),
    [chart]
  );

  const itemById = useMemo(
    () => new Map(evidenceMap.items.map(item => [item.id, item])),
    [evidenceMap]
  );

  const linkedSections = useMemo(
    () => (reading ? linkReadingToEvidence(reading, evidenceMap) : []),
    [reading, evidenceMap]
  );

  const allParagraphs = useMemo(
    () => linkedSections.flatMap(sec => sec.paragraphs),
    [linkedSections]
  );

  const activeParagraph = useMemo(
    () => allParagraphs.find(p => p.id === activeParagraphId) ?? null,
    [allParagraphs, activeParagraphId]
  );

  // Witnesses highlighted on the Orrery from either the selected paragraph or selected witness
  const highlightedIds = useMemo(() => {
    const ids = new Set<string>();
    if (activeParagraph) {
      activeParagraph.witnessIds.forEach(id => ids.add(id));
    }
    if (selectedWitnessId) {
      ids.add(selectedWitnessId);
    }
    return Array.from(ids);
  }, [activeParagraph, selectedWitnessId]);

  // Paragraphs linked to the currently selected Orrery witness
  const matchingParagraphsForWitness = useMemo(() => {
    if (!selectedWitnessId) return [];
    const witness = itemById.get(selectedWitnessId);
    const matchSet = new Set<string>([selectedWitnessId, ...(witness?.relatedIds ?? [])]);
    return allParagraphs.filter(p => p.witnessIds.some(id => matchSet.has(id)));
  }, [selectedWitnessId, itemById, allParagraphs]);

  const handleParagraphSelect = (paragraphId: string, witnessIds: string[]) => {
    if (activeParagraphId === paragraphId) {
      onSelectParagraph(null);
      return;
    }
    onSelectParagraph(paragraphId);
    if (witnessIds.length > 0) {
      onSelectWitness(witnessIds[0]);
    }
  };

  const handleInspectOnOrrery = (witnessId: string) => {
    onSelectWitness(witnessId);
    orreryRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleJumpToInterpretation = (witnessId: string) => {
    const witness = itemById.get(witnessId);
    const matchSet = new Set<string>([witnessId, ...(witness?.relatedIds ?? [])]);
    const target = allParagraphs.find(p => p.witnessIds.some(id => matchSet.has(id)));
    if (!target) return;
    onSelectParagraph(target.id);
    paragraphRefs.current[target.id]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const answerSection = linkedSections.find(s => s.key === "answer");
  const synthesisSections = linkedSections.filter(s => s.key !== "answer");

  const primaryWitnesses = useMemo(
    () => evidenceMap.items.filter(i => i.tier === "primary"),
    [evidenceMap]
  );
  const supportingWitnesses = useMemo(
    () => evidenceMap.items.filter(i => i.tier === "supporting"),
    [evidenceMap]
  );
  const contradictoryWitnesses = useMemo(
    () => evidenceMap.items.filter(i => i.tier === "contradictory"),
    [evidenceMap]
  );
  const backgroundCount = useMemo(
    () => evidenceMap.items.filter(i => i.tier === "background").length,
    [evidenceMap]
  );

  const qa = chart.questionAnalysis;
  const isExplanatory = qa?.questionType === "open_explanatory" || qa?.questionType === "location";
  const localAskedDisplay = new Date(chart.askedAt).toLocaleString(undefined, {
    timeZone: chart.timezone,
    dateStyle: "medium",
    timeStyle: "short",
  });

  const renderInteractiveParagraph = (
    p: { id: string; text: string; witnessIds: string[] },
    prominent = false
  ) => {
    const isParagraphActive = activeParagraphId === p.id;
    const isLinkedToSelectedWitness =
      Boolean(selectedWitnessId) &&
      matchingParagraphsForWitness.some(mp => mp.id === p.id);

    const witnesses = p.witnessIds
      .map(id => itemById.get(id))
      .filter((item): item is HoraryEvidenceItem => Boolean(item));

    return (
      <div
        key={p.id}
        ref={el => {
          paragraphRefs.current[p.id] = el;
        }}
        role="button"
        tabIndex={0}
        aria-pressed={isParagraphActive}
        onClick={() => handleParagraphSelect(p.id, p.witnessIds)}
        onKeyDown={e => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleParagraphSelect(p.id, p.witnessIds);
          }
        }}
        className={`cursor-pointer rounded-xl border p-4 transition duration-150 ${
          isParagraphActive
            ? "border-amber-300/60 bg-amber-300/[0.08]"
            : isLinkedToSelectedWitness
              ? "border-cyan-300/45 bg-cyan-300/[0.06]"
              : "border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
        }`}
      >
        <p
          className={
            prominent
              ? "text-base leading-8 text-slate-100 sm:text-[17px]"
              : "text-[15px] leading-7 text-slate-200"
          }
        >
          {p.text}
        </p>

        {witnesses.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-white/[0.07] pt-2.5 text-xs">
            <span className="font-medium text-slate-400">
              {isParagraphActive ? "Highlighted on Orrery:" : "Linked witnesses:"}
            </span>
            {witnesses.map((w, idx) => (
              <span key={w.id} className="inline-flex items-center gap-2">
                {idx > 0 && (
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                )}
                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation();
                    onSelectParagraph(p.id);
                    handleInspectOnOrrery(w.id);
                  }}
                  className="text-left font-medium text-cyan-200 underline-offset-4 transition hover:text-amber-200 hover:underline"
                >
                  {w.shortLabel}
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderWitnessCard = (item: HoraryEvidenceItem) => {
    const active = selectedWitnessId === item.id;
    const toneColor =
      item.tier === "contradictory"
        ? "text-rose-200"
        : item.tier === "primary"
          ? "text-amber-200"
          : item.kind === "fixed_star"
            ? "text-slate-100"
            : "text-sky-200";

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleInspectOnOrrery(item.id)}
        aria-pressed={active}
        className={`w-full rounded-xl border p-3.5 text-left transition duration-150 ${
          active
            ? "border-amber-300/65 bg-amber-300/[0.1]"
            : "border-white/10 bg-black/20 hover:border-white/25 hover:bg-white/[0.04]"
        }`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className={`text-sm font-semibold ${toneColor}`}>{item.label}</span>
          <span className="font-mono text-[11px] tabular-nums text-slate-400">
            {item.positionDisplay}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          {SOURCE_BADGE_TEXT[item.sourceLayer]}
          {item.aspectMeta?.phase && item.aspectMeta.phase !== "unclear"
            ? ` · ${item.aspectMeta.phase}`
            : ""}
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-200">{item.plainLanguage}</p>
        <p className="mt-1.5 text-[11px] leading-5 text-slate-400">{item.judgmentContribution}</p>
      </button>
    );
  };

  return (
    <div className="space-y-8">
      {/* 1. THE ORIGINAL QUESTION */}
      <section
        id="horary-question-banner"
        className="rounded-2xl border border-white/12 bg-[#0c1324] p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <p className="text-xs font-medium text-cyan-200">
              01. Question Under Examination
            </p>
            <h2 className="max-w-3xl font-serif text-2xl leading-snug text-white sm:text-3xl [text-wrap:balance]">
              {chart.question}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
              <span>{chart.location}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{localAskedDisplay} local</span>
              <span aria-hidden="true">·</span>
              <span>{chart.houseSystem}</span>
              <span aria-hidden="true">·</span>
              <span>
                Focus: {qa?.matterSubject ?? chart.topicLabel} (House {chart.actualTopicHouse})
              </span>
              <span aria-hidden="true">·</span>
              <span>{chart.natalChart ? "Natal layer active" : "Question chart only"}</span>
            </div>
          </div>

          {onSaveReading && (
            <button
              type="button"
              onClick={onSaveReading}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-medium transition ${
                isSaved
                  ? "border-emerald-300/45 bg-emerald-400/15 text-emerald-100"
                  : "border-white/15 bg-white/[0.05] text-slate-100 hover:border-cyan-300/40 hover:bg-white/[0.1]"
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-4 w-4" />
                  Saved with Orrery map
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4" />
                  Save reading
                </>
              )}
            </button>
          )}
        </div>

        {/* Clean single-line section anchor nav */}
        <nav
          aria-label="Horary reading sequence"
          className="mt-4 flex gap-4 overflow-x-auto border-t border-white/10 pt-3 text-xs font-medium text-slate-300"
        >
          {[
            ["horary-orrery", "Orrery Map"],
            ["horary-answer", "Direct Answer"],
            ["horary-interpretation", "Interpretation"],
            ["horary-witnesses", "Supporting & Contradictory"],
            ["horary-timing", "Timing & Conditions"],
            ["horary-technical", "Technical Provenance"],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="shrink-0 whitespace-nowrap py-1 text-slate-300 underline-offset-4 transition hover:text-cyan-200 hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>
      </section>

      {/* 2. THE ILLUMINATED THREE-LAYER ORRERY (Prominently above written results) */}
      <div id="horary-orrery" ref={orreryRef} className="scroll-mt-6">
        <HoraryOrrery
          natal={chart.natalChart}
          transit={chart.transitChart}
          god={chart.godChart}
          questionHouses={chart.houses}
          chart={chart}
          evidenceMap={evidenceMap}
          filterMode={filterMode}
          onFilterModeChange={onFilterModeChange}
          selectedWitnessId={selectedWitnessId}
          onSelectWitness={onSelectWitness}
          highlightedIds={highlightedIds}
          onJumpToInterpretation={handleJumpToInterpretation}
          linkedParagraphCount={matchingParagraphsForWitness.length}
        />
      </div>

      {/* 3. THE DIRECT ANSWER OR JUDGMENT */}
      <section
        id="horary-answer"
        className="scroll-mt-6 rounded-2xl border border-amber-200/20 bg-[#0d1426] p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-amber-200">03. Direct Answer &amp; Judgment</p>
            <h3 className="mt-1 font-serif text-2xl text-white">The Answer</h3>
            <p className="mt-1 text-xs text-slate-400">
              Select any paragraph to illuminate its calculated celestial witnesses on the Orrery above.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/25 px-4 py-2.5 text-left sm:text-right">
            <p className="text-[11px] text-slate-400">
              {isExplanatory ? "Interpreted focus" : "Provisional traditional balance"}
            </p>
            <p className="mt-0.5 font-serif text-lg text-amber-100">
              {isExplanatory ? qa.matterSubject : chart.traditional.judgment.verdict}
            </p>
            <p className="text-[11px] text-slate-400">
              Houses {evidenceMap.primaryHouseNumbers.join(", ")} · Rulers{" "}
              {Array.from(new Set([chart.querentRuler, chart.subjectRuler, chart.topicRuler])).join(" / ")} + Moon
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {answerSection ? (
            answerSection.paragraphs.map(p => renderInteractiveParagraph(p, true))
          ) : reading ? (
            <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-base leading-8 text-slate-200">
              {reading}
            </div>
          ) : (
            <div
              role="alert"
              className="rounded-xl border border-amber-300/30 bg-amber-300/[0.08] p-4 text-sm text-amber-100"
            >
              The chart and celestial evidence map are ready above, but the written interpretation could not be generated right now. Try casting again in a moment.
            </div>
          )}
        </div>
      </section>

      {/* 4. THE SYNTHESIZED INTERPRETATION */}
      {synthesisSections.length > 0 && (
        <section
          id="horary-interpretation"
          className="scroll-mt-6 rounded-2xl border border-white/10 bg-[#0b1120] p-5 sm:p-6"
        >
          <div className="border-b border-white/10 pb-4">
            <p className="text-xs font-medium text-cyan-200">04. Synthesized Interpretation</p>
            <h3 className="mt-1 font-serif text-2xl text-white">
              What is happening, what comes next, and what it means for you
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Every paragraph is anchored to verified witnesses from the same calculation packet. Click a paragraph or witness name to move directly between the text and the Orrery.
            </p>
          </div>

          <div className="mt-6 space-y-6">
            {synthesisSections.map(section => (
              <div key={section.key} className="space-y-3">
                <h4 className="font-serif text-xl text-white">{section.heading}</h4>
                <div className="space-y-3">
                  {section.paragraphs.map(p => renderInteractiveParagraph(p, false))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5. SUPPORTING AND CONTRADICTORY CELESTIAL EVIDENCE */}
      <section
        id="horary-witnesses"
        className="scroll-mt-6 rounded-2xl border border-white/10 bg-[#0b1120] p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-2 border-b border-white/10 pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-cyan-200">05. Evidence Hierarchy</p>
            <h3 className="mt-1 font-serif text-2xl text-white">
              Primary, supporting, and contradictory witnesses
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Contradictory and challenging conditions remain visible alongside supportive testimony. Click any witness to highlight it on the Orrery.
            </p>
          </div>
          <p className="font-mono text-xs tabular-nums text-slate-400">
            {primaryWitnesses.length} primary · {supportingWitnesses.length} supporting ·{" "}
            {contradictoryWitnesses.length} contradictory · {backgroundCount} background
          </p>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-3">
          {/* Primary Witnesses */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-amber-300/25 pb-2">
              <h4 className="flex items-center gap-2 text-sm font-semibold text-amber-200">
                <Sparkles className="h-4 w-4" />
                Primary witnesses
              </h4>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {primaryWitnesses.length}
              </span>
            </div>
            <p className="text-xs leading-5 text-slate-400">
              Conditions directly answering your question (governing houses, significators, Moon, and primary perfections).
            </p>
            <div className="space-y-2.5">
              {primaryWitnesses.map(renderWitnessCard)}
            </div>
          </div>

          {/* Supporting Witnesses */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-sky-300/25 pb-2">
              <h4 className="flex items-center gap-2 text-sm font-semibold text-sky-200">
                <Compass className="h-4 w-4" />
                Supporting witnesses
              </h4>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {supportingWitnesses.length}
              </span>
            </div>
            <p className="text-xs leading-5 text-slate-400">
              Conditions modifying or reinforcing the answer (supporting houses, active fixed stars, helpful contacts, and supplemental natal links).
            </p>
            <div className="space-y-2.5">
              {supportingWitnesses.length > 0 ? (
                supportingWitnesses.map(renderWitnessCard)
              ) : (
                <p className="rounded-xl border border-white/10 bg-black/20 p-3.5 text-xs leading-5 text-slate-400">
                  No additional supporting witnesses outside the primary significators qualified within orb.
                </p>
              )}
            </div>
          </div>

          {/* Contradictory Witnesses — NEVER hidden */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-rose-300/25 pb-2">
              <h4 className="flex items-center gap-2 text-sm font-semibold text-rose-200">
                <AlertTriangle className="h-4 w-4" />
                Contradictory &amp; challenging witnesses
              </h4>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {contradictoryWitnesses.length}
              </span>
            </div>
            <p className="text-xs leading-5 text-slate-400">
              Friction aspects, prohibitions, frustrations, refranations, debilities, or cautions challenging the judgment.
            </p>
            <div className="space-y-2.5">
              {contradictoryWitnesses.length > 0 ? (
                contradictoryWitnesses.map(renderWitnessCard)
              ) : (
                <p className="rounded-xl border border-white/10 bg-black/20 p-3.5 text-xs leading-5 text-slate-400">
                  No prohibition, frustration, refranation, hard significator aspect, or radicality caution was triggered in this chart.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. TIMING AND CONDITIONS, WHERE CALCULABLE */}
      <section
        id="horary-timing"
        className="scroll-mt-6 rounded-2xl border border-white/10 bg-[#0b1120] p-5 sm:p-6"
      >
        <div className="border-b border-white/10 pb-4">
          <p className="text-xs font-medium text-cyan-200">06. Timing &amp; Conditions</p>
          <h3 className="mt-1 flex items-center gap-2 font-serif text-2xl text-white">
            <Clock3 className="h-5 w-5 text-cyan-200" />
            Pacing, lunar sequence, and active conditions
          </h3>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-4">
            <h4 className="text-sm font-semibold text-white">Applying timing estimates</h4>
            {chart.traditional.timing.length > 0 ? (
              <ul className="space-y-2.5 text-xs text-slate-300">
                {chart.traditional.timing.map((t, i) => (
                  <li key={`${t.from}-${t.to}-${i}`} className="border-b border-white/[0.06] pb-2 last:border-b-0 last:pb-0">
                    <p className="font-medium text-amber-100">
                      {t.from} applying {t.aspect} {t.to} ·{" "}
                      <span className="font-mono tabular-nums">{t.degreesToPerfection}°</span> to perfection
                    </p>
                    <p className="mt-1 text-slate-300">{t.estimatedUnits}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{t.method}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs leading-6 text-slate-400">
                Not calculated — no primary significators or Moon currently hold a tight applying perfection within 5° orb. Use the Moon’s upcoming sequence and lookahead dates below for pacing context.
              </p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-4">
            <h4 className="text-sm font-semibold text-white">Moon’s course &amp; radicality cautions</h4>
            <p className="text-xs leading-6 text-slate-200">
              {chart.traditional.moonStatus.explanation}
            </p>
            {chart.traditional.moonStatus.lastSeparation && (
              <p className="font-mono text-xs tabular-nums text-slate-400">
                Last separation: {chart.traditional.moonStatus.lastSeparation.planet} (
                {chart.traditional.moonStatus.lastSeparation.aspect},{" "}
                {chart.traditional.moonStatus.lastSeparation.orb}° orb)
              </p>
            )}
            {chart.traditional.moonStatus.nextApplications.length > 0 && (
              <p className="font-mono text-xs tabular-nums text-cyan-200">
                Next applications:{" "}
                {chart.traditional.moonStatus.nextApplications
                  .map(a => `${a.planet} ${a.aspect} (~${a.daysToPerfection}d)`)
                  .join(" · ")}
              </p>
            )}
            <div className="border-t border-white/10 pt-2.5 text-xs">
              <p className="font-medium text-slate-200">
                Radicality:{" "}
                <span
                  className={
                    chart.traditional.radicality.status === "radical"
                      ? "text-emerald-200"
                      : "text-amber-200"
                  }
                >
                  {chart.traditional.radicality.status === "radical"
                    ? "Clear for judgment"
                    : "Cautions noted"}
                </span>
              </p>
              {chart.traditional.radicality.considerations.length > 0 ? (
                <ul className="mt-1.5 space-y-1 text-slate-300">
                  {chart.traditional.radicality.considerations.map((c, idx) => (
                    <li key={idx}>· {c}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-slate-400">{chart.traditional.radicality.explanation}</p>
              )}
            </div>
          </div>
        </div>

        {/* Explicit Uncalculated Transparency Notes (Requirement 7) */}
        {evidenceMap.uncalculatedNotes.length > 0 && (
          <div className="mt-4 rounded-xl border border-white/10 bg-black/15 p-3.5 text-xs text-slate-400">
            <p className="font-semibold text-slate-300">Explicitly not calculated / absent in this chart</p>
            <ul className="mt-1.5 space-y-1">
              {evidenceMap.uncalculatedNotes.map((note, idx) => (
                <li key={idx}>· {note}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4">
          <HoraryLookaheadEvidence chart={chart} />
        </div>
      </section>

      {/* 7. COMPLETE TECHNICAL EVIDENCE AND CALCULATION PROVENANCE */}
      <section
        id="horary-technical"
        className="scroll-mt-6 space-y-5 rounded-2xl border border-white/10 bg-[#0b1120] p-5 sm:p-6"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-cyan-200">
              07. Complete Technical Evidence &amp; Calculation Provenance
            </p>
            <h3 className="mt-1 flex items-center gap-2 font-serif text-2xl text-white">
              <Layers3 className="h-5 w-5 text-cyan-200" />
              Calculated positions, house cusps, and method boundaries
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowTechnicalLedger(v => !v)}
            aria-expanded={showTechnicalLedger}
            className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:bg-white/[0.1] sm:self-auto"
          >
            <Eye className="h-3.5 w-3.5" />
            {showTechnicalLedger ? "Hide full coordinate tables" : "Expand full coordinate tables"}
          </button>
        </div>

        {/* Provenance summary always visible */}
        <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
            <p className="text-slate-400">Projection &amp; cosmology</p>
            <p className="mt-1 font-medium text-white">XYZ Equatorial → Fixed Firmament</p>
            <p className="mt-1 text-slate-400">No tropical/sidereal precession shift or obliquity drift.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
            <p className="text-slate-400">House system</p>
            <p className="mt-1 font-medium text-white">Sunrise-Anchored Equal House</p>
            <p className="mt-1 font-mono tabular-nums text-slate-400">
              Ascendant {chart.ascendant.display} · 30° cusps
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
            <p className="text-slate-400">Fixed-star activation rules</p>
            <p className="mt-1 font-medium text-white">Five Major Aspects Only</p>
            <p className="mt-1 text-slate-400">Royal Stars ≤ 5° orb · Non-Royal Stars ≤ 2° orb.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3.5">
            <p className="text-slate-400">Authority boundary</p>
            <p className="mt-1 font-medium text-white">Question Chart Primary</p>
            <p className="mt-1 text-slate-400">
              {chart.natalChart
                ? "Natal & transit contacts kept strictly supplemental."
                : "No natal profile supplied; judged solely on question chart."}
            </p>
          </div>
        </div>

        {showTechnicalLedger && (
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-black/20 p-4">
              <p className="mb-2 text-xs font-semibold text-slate-300">
                Question-moment planetary positions
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-slate-400">
                    <tr>
                      <th className="py-2 pr-3">Body</th>
                      <th className="py-2 pr-3">Position</th>
                      <th className="py-2 pr-3">Agent H</th>
                      <th className="py-2">God Sector</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {chart.placements.map(row => (
                      <tr key={row.name}>
                        <td className="py-2 pr-3 font-medium text-slate-200">
                          {row.name}
                          {row.retrograde ? " ℞" : ""}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-cyan-100">
                          {row.display}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums text-slate-300">
                          H{row.house}
                        </td>
                        <td className="py-2 font-mono tabular-nums text-slate-400">
                          S{row.godHouse ?? Math.floor((((row.longitude % 360) + 360) % 360) / 30) + 1}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-white/10 bg-black/20 p-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-300">
                  Equal House cusps &amp; traditional rulers
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {chart.houses.map(row => {
                    const isPrimary = evidenceMap.primaryHouseNumbers.includes(row.house);
                    return (
                      <button
                        key={row.house}
                        type="button"
                        onClick={() => handleInspectOnOrrery(`house:${row.house}`)}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                          isPrimary
                            ? "border-amber-300/40 bg-amber-300/[0.08] text-amber-100"
                            : "border-white/[0.07] bg-white/[0.02] text-slate-300 hover:border-white/20"
                        }`}
                      >
                        <span className="font-semibold">H{row.house}</span> · {row.sign}
                        <span className="block text-[11px] text-slate-400">Ruler: {row.ruler}</span>
                        <span className="block font-mono text-[10px] tabular-nums text-slate-500">
                          {formatLongitude(row.longitude)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-300">
                  Relevant major aspects (5° orb)
                </p>
                {chart.relevantAspects.length > 0 ? (
                  <div className="space-y-1.5 text-xs">
                    {chart.relevantAspects.map((aspect, index) => (
                      <div
                        key={`${aspect.first}-${aspect.second}-${index}`}
                        className="flex items-center justify-between border-b border-white/[0.06] py-1.5 text-slate-200 last:border-b-0"
                      >
                        <span>
                          {aspect.first} {aspect.aspect} {aspect.second}
                        </span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {aspect.orb.toFixed(2)}° · {aspect.phase}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    No close major contact among primary significators within 5° orb.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        <TraditionalHoraryEvidence chart={chart} />

        <FrameRelationshipPanel
          rows={chart.placements as unknown as import("../../../server/astronomy").ChartRow[]}
          title="God's View of the Horary Agent"
          intro="The question-moment Horary chart remains primary. This ledger shows how the same calculated longitudes map onto both the fixed God View sectors and the local Horary Equal Houses."
        />

        <p className="flex items-center gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-500">
          <Orbit className="h-3.5 w-3.5 shrink-0" />
          Evidence Packet ID: {chart.unifiedSynthesisSnapshotId ?? "deterministic-local"} · Calculated UTC:{" "}
          <span className="font-mono tabular-nums">{chart.askedAt}</span>
        </p>
      </section>
    </div>
  );
}
