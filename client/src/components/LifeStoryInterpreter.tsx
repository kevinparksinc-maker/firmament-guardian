import { useState } from "react";
import { Link } from "wouter";
import { BookOpen, Loader2, Sparkles } from "lucide-react";
import { Streamdown } from "streamdown";
import { trpc } from "@/lib/trpc";
import { formatReadingError } from "@/lib/utils";
import { readingProse } from "@shared/readingProse";
import type { ChartResult } from "../../../server/astronomy";
import type { LifeStageKey, LifeStoryChapterAudit } from "../../../server/lifeStoryEngine";

const STAGES: ReadonlyArray<{
  key: LifeStageKey;
  title: string;
  period: string;
}> = [
  { key: "birth_origins", title: "Birth, Caregivers & Natural Temperament", period: "Before self-awareness" },
  { key: "childhood", title: "Parents, Family, School & Early Talents", period: "Childhood & learning" },
  { key: "adolescence", title: "Gifts, Hobbies, Friends & Youth", period: "Adolescence & emerging passions" },
  { key: "early_adulthood", title: "Becoming Your Own Person: Love, Choice & Independence", period: "Building adulthood" },
  { key: "adult_development", title: "Connection, Change & Transformation", period: "Tests, family & power" },
  { key: "later_life", title: "Maturity, Meaning, Wisdom & Legacy", period: "Later years" },
  { key: "turning_points", title: "Lifetime Gifts, Archetypes & Self-Defeating Patterns", period: "Recurring themes across life" },
  { key: "future_chapters", title: "The Road Ahead", period: "Future possibilities and timing" },
];

export function LifeStoryInterpreter({ chart }: { chart: ChartResult }) {
  const [open, setOpen] = useState(false);
  const [chapters, setChapters] = useState<Record<number, { content: string; audit?: LifeStoryChapterAudit }>>({});
  const [active, setActive] = useState<number | null>(null);
  const story = trpc.lifeStory.generateChapter.useMutation();

  const read = async (index: number) => {
    if (story.isPending) return;
    setActive(index);
    if (chapters[index]) return;
    const stage = STAGES[index];
    try {
      const result = await story.mutateAsync({ chart, chapterKey: stage.key });
      setChapters(previous => ({
        ...previous,
        [index]: { content: readingProse(result.content), audit: result.audit },
      }));
    } catch {
      // The mutation error is shown below and the chapter can be retried.
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-fuchsia-400/40 bg-gradient-to-br from-slate-950 via-violet-950/40 to-slate-950 p-4 shadow-[0_0_28px_rgba(217,70,239,0.13)] sm:p-6" aria-label="Life Story Interpreter">
      <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-fuchsia-500/15 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-fuchsia-200"><BookOpen className="h-5 w-5" /><span className="text-xs font-bold uppercase tracking-[0.2em]">Firmament Life Story</span></div>
          <h2 className="mt-2 font-serif text-2xl text-white">The Story Within Your Stars</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-300">A deep, chapter-by-chapter portrait drawn from every calculated chart layer, Profections, Lots, and timing cycles.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/life-story"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-cyan-300/40 bg-cyan-400/10 px-4 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
          >
            <Sparkles className="h-4 w-4 text-cyan-300" />
            <span>Open Dedicated Life Story Suite →</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(value => !value)}
            className="rounded-xl border border-fuchsia-300/50 bg-fuchsia-400/15 px-4 py-3 text-sm font-semibold text-fuchsia-100 shadow-[0_0_16px_rgba(232,121,249,0.14)]"
          >
            {open ? "Close Life Story" : "Explore Quick Stages"}
          </button>
        </div>
      </div>
      {open && <div className="relative mt-5 space-y-3">
        <p className="text-xs text-slate-400">Choose a life stage to generate its own detailed narrative from all calculated chart layers. Chapters are based on symbolic chart evidence, not verified personal history.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {STAGES.map((stage, index) => <button key={stage.title} type="button" disabled={story.isPending} onClick={() => void read(index)} className={`rounded-xl border p-3 text-left transition hover:border-fuchsia-300/70 hover:bg-fuchsia-400/10 ${active === index ? "border-fuchsia-300/70 bg-fuchsia-400/10" : "border-white/15 bg-white/5"}`}>
            <span className="flex items-center gap-2 text-sm font-semibold text-white"><Sparkles className="h-4 w-4 text-fuchsia-300" />{stage.title}</span>
            <span className="mt-1 block text-xs text-slate-400">{stage.period}{chapters[index] ? " · Ready" : ""}</span>
          </button>)}
        </div>
        {story.isPending && <p role="status" className="flex items-center gap-2 text-sm text-fuchsia-200"><Loader2 className="h-4 w-4 animate-spin" />Synthesizing the prepared Canon for this life stage…</p>}
        {story.error && !story.isPending && (
          <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-rose-300">
            <span>{formatReadingError(story.error)}</span>
            {active !== null && (
              <button type="button" onClick={() => void read(active)} className="underline">
                Retry
              </button>
            )}
          </div>
        )}
        {active !== null && chapters[active] && <article className="space-y-4 rounded-2xl border border-fuchsia-300/20 bg-slate-950/70 p-4 text-sm leading-7 text-slate-100 sm:p-6">
          <Streamdown>{chapters[active].content}</Streamdown>
          {chapters[active].audit && (
            <details className="rounded-xl border border-white/10 bg-black/35 p-3 text-xs">
              <summary className="cursor-pointer font-semibold uppercase tracking-wider text-amber-200/90">
                Stacked chart witnesses &amp; wired layers ({chapters[active].audit!.layersIncluded.length} layers active)
              </summary>
              <div className="mt-2.5 space-y-2.5">
                {chapters[active].audit!.humanExperience && <p className="text-slate-200">Human experience topics traced: {chapters[active].audit!.humanExperience!.traced}/{chapters[active].audit!.humanExperience!.expected}. {chapters[active].audit!.humanExperience!.missing.length ? "Unverified: " + chapters[active].audit!.humanExperience!.missing.join(", ") : "No missing topic traces."} Traceability is not semantic proof.</p>}
                {chapters[active].audit!.humanExperience?.houseTopicCoverage && <div className="text-slate-300"><p className="font-semibold">Twelve-house subject coverage (not proof of house calculation or semantic use)</p>{chapters[active].audit!.humanExperience!.houseTopicCoverage.map(h => <p key={h.house}>H{h.house} — {h.title}: {h.expected ? h.traced + "/" + h.expected + " topics traced" : "No stage-specific mapped topic"}</p>)}</div>}
                {chapters[active].audit!.generation?.handoff && <p className="text-slate-300">Canon transport: {chapters[active].audit!.generation!.handoff!.transportVerified ? "verified intact" : "unverified"}. This does not establish complete interpretation.</p>}
                {chapters[active].audit!.controllingThesis && (
                  <p className="text-slate-100"><strong className="text-fuchsia-200">Thesis:</strong> {chapters[active].audit!.controllingThesis}</p>
                )}
                {chapters[active].audit!.soulEvolutionArc && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <p className="rounded-lg border border-amber-300/20 bg-amber-950/20 p-2 text-slate-200">
                      <strong className="text-amber-200">Releasing:</strong> {chapters[active].audit!.soulEvolutionArc!.releasing}
                    </p>
                    <p className="rounded-lg border border-emerald-300/20 bg-emerald-950/20 p-2 text-slate-200">
                      <strong className="text-emerald-200">Evolving Toward:</strong> {chapters[active].audit!.soulEvolutionArc!.evolvingToward}
                    </p>
                  </div>
                )}
                {chapters[active].audit!.stackedWitnesses && chapters[active].audit!.stackedWitnesses!.length > 0 && (
                  <ul className="list-disc space-y-1 pl-4 text-slate-200">
                    {chapters[active].audit!.stackedWitnesses!.map((w, idx) => <li key={idx}>{w}</li>)}
                  </ul>
                )}
                <p className="text-slate-400">{chapters[active].audit!.layersIncluded.join(" · ")}</p>
              </div>
            </details>
          )}
        </article>}
      </div>}
    </section>
  );
}
