import { runInterpretation, interpretationText, type ReadingGenerationAudit } from "./interpretationPipeline";
import { FULL_SYNTHESIS_STYLE, SYNTHESIS_LAYERS_AND_EXAMPLES } from "../../master-interpreter";
import type { SynthesisResult } from "./types";
import { buildPlanetPersonaMatrix, type PlanetPersonaTrait } from "../../../shared/planetPersonaMatrix";
import {
  extractRequestedActors,
  mapRequestedPlacementsToCanonicalMeaning,
  type CanonicalPlacementMapping,
} from "../../../shared/masterPlanetPersonaConfig";
import { retrieveChartCanonDossier } from "../canon/retriever";
import {
  buildNamedChartConfigurations,
  getHousesRuledByPlanet,
} from "./deepDeterministicStory";
import {
  buildConfigurationIntelligence,
  type ConfigurationIntelligenceReport,
} from "./configurationIntelligence";
import {
  auditFixedStarNarrativeCoverage,
  formatFixedStarSynthesisPlanForPrompt,
  type FixedStarNarrativeCoverageAudit,
} from "./fixedStarSynthesis";

export interface MasterNarrative {
  answer: string;
  sections: Array<{ id: string; title: string; text: string; findingIds: string[] }>;
  methodContributions: Array<{ methodId: string; sectionIds: string[]; findingIds: string[]; contribution: string }>;
  methodsReviewed: string[];
}

export const MASTER_NARRATIVE_SYSTEM_INSTRUCTION = `${FULL_SYNTHESIS_STYLE}

${SYNTHESIS_LAYERS_AND_EXAMPLES}

SILENT SYNTHESIS GUARDRAILS (70% VEDIC KARMIC SOUL EVOLUTION / 30% WESTERN BEHAVIORAL + DOCTRINE OF COMPENSATION):
- Read the entire supplied chart JSON and Configuration Intelligence packet silently. Do not recalculate placements, fill in missing data, or invent chart evidence. If a field is missing or marked "not_calculated", continue with the available evidence without guessing.
- Lead roughly 70% of the reader's takeaway with Vedic karmic trajectory, destiny path, and soul-evolution direction—what inherited comfort zone or habit the soul is ready to release, what unfamiliar calling or dharmic frontier it is evolving toward, and what concrete type of life, work, bonds, trials, and contribution unfold across time (grounded in ranked Configuration Intelligence, Nakshatra/Pada shakti, Atmakaraka and Chara Karakas, Rahu/Ketu axis, Vedic Yogas, Graha Drishti, D9/D10 maturity, Shadbala, Ashtakavarga, and Vimshottari Dasha).
- Weave roughly 30% Western/Hellenistic behavioral insight and Active Fixed-Star Planetary Configurations directly inside those turning points—showing how specific choices, instincts, or reactions shape the karmic outcome rather than writing a detached personality report.
- **ACTIVE VS. PASSIVE FIXED-STAR DOCTRINE (FULL CANONICAL CATALOG)**: Activation determines inclusion. Corroboration and geometric independence determine emphasis. Synthesis determines expression.
  - **Active Fixed-Star Configurations**: Every catalogued fixed star (Royal or non-Royal) forming a qualifying major aspect (conjunction, sextile, square, trine, or opposition) to a natal planet MUST contribute its individual symbolic meaning to the synthesized reading. Group related configurations into coherent, flowing paragraphs organized around their planetary functions and life domains—NEVER write a list of separate aspects, and NEVER collapse an entire multi-star chart into a single star.
  - **Geometric Witness Independence**: Distinguish independent corroborating witnesses from geometrically coupled contacts (such as locked 90°/180° cross axes, narrow stellar degree clusters, or tightly conjunct planets activating the same star) so interpretive weight is never artificially inflated while every constituent star still contributes its distinct symbolic shade.
  - For each domain cluster, synthesize (1) each active star's individual symbolic doctrine (gift + test), (2) the natal planet's function, (3) the nature and exact orb of the aspect, (4) the planet's sign, house, dignity, and rulership, and (5) corroborating or contradicting chart configurations into how the complete configuration manifests in lived life. Never claim celebrity/fame as a certainty, and name each active star, planet and aspect naturally alongside the relevant life domain. Use short direct phrases like “Mercury square Capella” followed by its distinct gift, challenge and lived expression.
  - **Passive Fixed-Star Placements**: Any fixed star occupying a natal house without forming a qualifying major aspect to a natal planet—including unactivated Royal Stars—is a generic background placement and MUST NOT be injected into the synthesized reading.
- **DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION**: Lead with the person's strongest evidenced gifts and practical resources; show how they operate together and where a concentrated strength can tip into excess; frame absent or less-represented functions as opportunities developed through existing strengths, deliberate practice, or collaboration (never label absence a defect, never diagnose the reader, and never prescribe identical balance for everyone).
- **HISTORICAL PROFILE & LIFETIME TIMELINE INTEGRITY**: When an explicit \`endOfLifeDate\` is supplied, NEVER describe post-end-of-life calendar windows as active or upcoming preparation. When no live transit mode is requested (\`mode === "natal"\`), frame chronological lifetime arcs across developmental life stages (childhood/youth, early adulthood, midlife, maturity) rather than assuming a distant future window is an active present-tense preparation right now.
- Derive every section from the INTERSECTION of materially distinct calculated witnesses—NEVER from a single sign/house cliché.
- Run the KILL-IT filter on every claim: discard any compliment or trait that could describe thousands of analytical or intense people (e.g. "a sharp, probing mind", "never satisfied with surface-level", "gifted at naming the unspoken", "deeply invested in your convictions"). Treat deterministic catalog strings strictly as raw signals—never copy their stock phrasing.
- Write with warmth, gravity, and moral clarity so the reader feels genuinely heard, seen, and known—showing what they quietly carry, what comes naturally that others lean on, and the exact cost when that same strength overreaches.
- Do not repeat the same placement in more than one section, and weave converging or conflicting findings into one concrete lived pattern instead of echoing parallel lines.
- Return only the reading: short, bold section titles specific to this reader and topic; flowing paragraphs with varied length, rhythm, and openings; zero boilerplate openings, stock transitions, generic encouragement, or recap endings.
- Keep headings natural and easy to understand. Write every paragraph in clear, grounded, everyday spoken English that anyone from any walk of life understands on the first read — NO big academic words, NO Sanskrit terms, NO clinical/therapy jargon, and NO stiff essay phrasing. Go deeper by giving concrete, recognizable everyday examples of work, money, love, family, habits, gifts, and struggles rather than fancy vocabulary. When naming an active planet–aspect–star relationship (such as "Mercury square Capella"), immediately explain what it feels like and looks like in ordinary day-to-day life without orb numbers or textbook wording. Keep citations and technical metadata in the Evidence tab. Use no bullet-point lists of traits. End with one sharp sentence that belongs strictly to this reader and this chart.`;

function cleanProse(text: string): string {
  return text
    .replace(/\bcosmic\b/gi, "real-world")
    .replace(/\bsacred mirror\b/gi, "direct mirror")
    .replace(/\bsacred\b/gi, "core")
    .replace(/\benduring bastion\b/gi, "steady anchor")
    .replace(/\bbastion\b/gi, "anchor")
    .replace(/\bdeep underworld\b/gi, "behind-the-scenes reality")
    .replace(/\bunderworld\b/gi, "unspoken undercurrents")
    .replace(/\bpsychological alchemy\b/gi, "deep personal change")
    .replace(/\balchemy\b/gi, "reinvention")
    .replace(/\balchemist\b/gi, "builder")
    .replace(/\btapestry\b/gi, "pattern")
    .replace(/\bancestral crucible\b/gi, "familiar comfort zone")
    .replace(/\bcrucible\b/gi, m => (m[0] === "C" ? "Testing Ground" : "testing ground"))
    .replace(/\bevolutionary compass\b/gi, "growth direction")
    .replace(/\bevolutionary frontier\b/gi, "next growth stage")
    .replace(/\bsymphony\b/gi, "connected system");
}

function balanceBoldPerLine(text: string): string {
  return text
    .split("\n")
    .map(line => {
      const matches = line.match(/\*\*/g);
      if (matches && matches.length % 2 === 1) {
        // Strip unmatched trailing/dangling ** so bold never bleeds across blocks
        const lastIdx = line.lastIndexOf("**");
        return line.slice(0, lastIdx) + line.slice(lastIdx + 2);
      }
      return line;
    })
    .join("\n");
}

export function scrubLeaks(text: string): string {
  if (!text) return "";
  let out = cleanProse(text)
    // Remove boilerplate blocks & generic canned closing advice
    .replace(/Read their specific mechanisms together:[\s\S]*?determine its emphasis\.?/gi, "")
    .replace(/The relative strength and evidence of each finding determine its emphasis\.?/gi, "")
    .replace(/Use this awareness practically: lean on your direct honesty[\s\S]*?effort pays off\.?/gi, "")
    .replace(/\bChart weighting marks[^.\n]*\.?/gi, "")
    .replace(/\bYour vitality rises when[^.\n]*\.?/gi, "")
    .replace(/\bAt its best,\s*this gives you\b/gi, "When you use this well, it gives you")
    .replace(/\bUnder stress,\s*watch the trap(?:\s+of)?\b/gi, "When pressure hits, the hard part is")
    .replace(/\bWatch out for the trap of\b/gi, "The hard part here is")
    .replace(/\bThis could suggest\b/gi, "This points directly to")
    .replace(/\bYou might possibly\b/gi, "You")
    .replace(/\bPerhaps you tend to\b/gi, "You often")
    .replace(/\bVenus-toned\b/gi, "steady and warm")
    .replace(/\bdiagnostic intellect\b/gi, "sharp common sense")
    .replace(/\bemotional regulation(?:\s+patterns?)?\b/gi, "keeping your cool under stress")
    .replace(/\bprotective strategies(?:\s+behind reactions)?\b/gi, "ways you guard yourself")
    .replace(/\battachment wounds?\b/gi, "old trust hurts")
    .replace(/\bcoping mechanisms?\b/gi, "day-to-day habits")
    .replace(/\bdefense mechanisms?\b/gi, "defensive habits")
    .replace(/\bpsychological crucible\b/gi, "hard test of power and control")
    .replace(/\bpsychological rebirth\b/gi, "deep personal renewal")
    .replace(/\bpsychological safety\b/gi, "real trust")
    .replace(/\bsomatic gut-instincts\b/gi, "gut feelings")
    .replace(/\bsomatic\b/gi, "physical")
    .replace(/\bkarmic architecture\b/gi, "life path")
    .replace(/\bvocational karma\b/gi, "work and calling")
    .replace(/\brelational dynamics\b/gi, "how you act in relationships")
    .replace(/\bcompensatory mechanisms?\b/gi, "ways you make up for it")
    .replace(/\bdevelopmental arc\b/gi, "way you grow over time")
    // Neutralize raw God-to-Agent mechanical routing strings if echoed verbatim
    .replace(/(?:in\s+)?God House\s+\d+(?:\s*\([^)]*\))?\s+is routed through Agent House\s+(\d+)/gi, "operating through House $1")
    .replace(/\bis routed through Agent House\s+(\d+)\b/gi, "operating through House $1")
    // Remove ISO UTC timestamps & evaluation stamps
    .replace(/;?\s*evaluated\s+\d{4}-\d{2}-\d{2}T[\d:.]+Z?/gi, "")
    .replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\b/g, "")
    // Remove internal calculation module labels & flow telemetry
    .replace(/\s*·\s*(?:Western Classical Longitudes & Signs|Ptolemaic Aspects & Orbs|Vedic Divisional Charts[^)\n]*|Essential Dignities & Sign Rulerships|Ashtakavarga)\b/gi, "")
    .replace(/;?\s*configured flow\s*-?\d+/gi, "")
    .replace(/,?\s*half major weight/gi, "")
    .replace(/\((?:D\d+: 30° sign[^)]*|[^)]*source\s+\d+\.\d+°[^)]*)\)/gi, "")
    .replace(/\b\d+(?:\.\d+)?\s*(?:virupas|rupas)\b/gi, "")
    .replace(/\(\s*(?:\d+°\d+[′']?|\s*)\s*\)/g, "")
    .replace(/\s*\(\s*\d+(?:\.\d+)?°\s*orb\s*\)/gi, "")
    .replace(/\b\d+\.\d{3,}°/g, match => `${Number(match.slice(0, -1)).toFixed(1)}°`)
    .replace(/\baura of [a-z]+\s+flavor:\s*decan\s+\d+\s*\([^)]*\)\s*[—–-]?\s*/gi, "")
    // Translate internal jargon if echoed
    .replace(/\bcollection-of-light\b/gi, "bridging support")
    .replace(/\btranslation-of-light\b/gi, "momentum carried between planets")
    .replace(/\bmutual-reception\b/gi, "mutual support")
    .replace(/\bchart-relative comparison\b/gi, "relative chart balance")
    // Convert inline bullet runs into proper line items
    .replace(/([^\n])\s+•\s+/g, "$1\n- ")
    .replace(/^•\s+/gm, "- ")
    // Collapse excess horizontal spaces while preserving newlines
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  out = balanceBoldPerLine(out);
  return out;
}

export function scrubNonHoraryAstrologyJargon(text: string): string {
  if (!text) return "";
  return scrubLeaks(text)
    .replace(/^>\s*\*\*Chart Factors:\*\*[^\n]*\n*/gim, "")
    .replace(/\b(?:God|Agent)\s+House\s+\d+\b/gi, "")
    .replace(/\bHouse\s+(?:1[0-2]|[1-9])\b/gi, "")
    .replace(/\b(?:1[0-2]|[1-9])(?:st|nd|rd|th)\s+House\b/gi, "")
    .replace(/\bin your (?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+house\b/gi, "in this core arena of your life")
    .replace(/\bby your (?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+house\b/gi, "by your daily responsibilities")
    .replace(/\b(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\s+house\b/gi, "life arena")
    .replace(/\bH(?:1[0-2]|[1-9])\b/g, "")
    .replace(
      /\b(?:Ascendant|Descendant|Midheaven|Nakshatras?|Manazil|Manzil|Navamsha|Shadbala|Bhava Bala|Vimshottari|Mahadasha|Antardasha|Pratyantardasha|Firdaria|Chaldean face|Egyptian bounds?|Almuten(?:\s+Figuris)?|Lot of (?:Fortune|Spirit|Eros|Necessity|Courage|Victory|Nemesis)|Hermetic Lots?|North Node|South Node|True Node|Rahu|Ketu|Atmakaraka|Darakaraka|D9|Pada\s*[1-4])\b/gi,
      ""
    )
    .replace(/\b(?:Aries|Taurus|Gemini|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\b/g, "")
    .replace(
      /\b(?:Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto)\s+(?:in|conjunct|trine|square|opposite|sextile|semisextile|quincunx)(?:\s+(?:the\s+)?(?:Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Ascendant|Descendant|Midheaven|North Node|South Node))?\b/gi,
      ""
    )
    .replace(/\b\d+(?:\.\d+)?°/g, "")
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +([.,;:!?])/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export interface MasterNarrativeOptions {
  birthName?: string;
  evaluationDate?: string;
  endOfLifeDate?: string;
}

async function generate(
  synthesis: SynthesisResult,
  question: string,
  supplementalEvidence: string,
  options: MasterNarrativeOptions = {}
) {
  const canonicalChart = synthesis.sourceSnapshot.natal;
  let personaMatrix: PlanetPersonaTrait[] = [];
  let personaMatrixMarkdown = "";
  let canonicalMappings: CanonicalPlacementMapping[] = [];
  let configIntelligence: ConfigurationIntelligenceReport | null = null;

  const requestedActors = extractRequestedActors(question);

  if (canonicalChart) {
    try {
      const parsedEvalDate = options.evaluationDate ? new Date(options.evaluationDate) : undefined;
      configIntelligence = buildConfigurationIntelligence(canonicalChart, {
        ...(parsedEvalDate && Number.isFinite(parsedEvalDate.getTime())
          ? { asOf: parsedEvalDate }
          : {}),
        ...(options.endOfLifeDate ? { endOfLifeDate: options.endOfLifeDate } : {}),
        ...(options.birthName ? { birthName: options.birthName } : {}),
      });

      personaMatrix = buildPlanetPersonaMatrix(canonicalChart);
      canonicalMappings = mapRequestedPlacementsToCanonicalMeaning(canonicalChart, requestedActors);
      const dossier = retrieveChartCanonDossier(canonicalChart);
      const ruledMap = getHousesRuledByPlanet(canonicalChart);

      const ruledSummary = Array.from(ruledMap.entries())
        .map(([planet, houses]) => `- ${planet} rules House${houses.length > 1 ? "s" : ""} ${houses.join(", ")}`)
        .join("\n");

      const lotsSummary = dossier.arabicLotsSummary
        .map(l => `- ${l.lot.name}: ${l.sign}, House ${l.house} (${l.lot.psychologicalMeaning})`)
        .join("\n");

      const relationalSummary = (dossier.relationalChains ?? [])
        .map(rc => `- House ${rc.house} (${rc.houseTopic}) → ${rc.ruler} in ${rc.rulerSign} (House ${rc.rulerHouse}): ${rc.inherentDignityVsDelivery}`)
        .join("\n");

      const mechanismSummary = dossier.detectedMechanisms
        .map(m => `- ${m.title}: ${m.statement}`)
        .join("\n");

      const dispositorSummary = (dossier.dispositorChains ?? [])
        .map(d => `- ${d.planet} in ${d.sign} → host ${d.domicileLord} (${d.receptionWithLord.replace(/-/g, " ")}; chain: ${d.chainToFinalDispositor.join(" → ")})`)
        .join("\n");

      const yogasSummary = (dossier.vedicJyotishSystem?.detectedYogas ?? [])
        .map(y => `- ${y.name} (${y.status}): ${y.humanRealitySynthesis}`)
        .join("\n");

      const charaSummary = dossier.vedicJyotishSystem?.charaKarakas
        ?.map(k => `${k.karaka}: ${k.planet}`)
        .join(" | ");

      const placementByBody = new Map(dossier.placements.map(pl => [pl.body, pl]));
      const traitByBody = new Map(personaMatrix.map(p => [p.planet, p]));
      const preDetectedConfigs = buildNamedChartConfigurations(personaMatrix, ruledMap);

      const rankedConfigsSummary = configIntelligence.rankedConfigurations
        .map(
          cfg =>
            `${cfg.rank}. [${cfg.id}] ${cfg.title} (score ${cfg.score}; ${cfg.independentWitnessAxes.length} independent axes: ${cfg.independentWitnessAxes.join(", ")})\n` +
            `   ${cfg.summary}\n` +
            (cfg.limitationsAndMitigations.length
              ? `   Limits/Tests: ${cfg.limitationsAndMitigations.join(" | ")}\n`
              : "") +
            `   Calibration: ${cfg.strengthVsOutcomeNote}`
        )
        .join("\n");

      const activeFixedStarsSummary = formatFixedStarSynthesisPlanForPrompt(
        configIntelligence.fixedStarSynthesisPlan,
        configIntelligence.passiveFixedStars
      );

      const contradictionsSummary = configIntelligence.contradictionsAndMitigations
        .map(
          t =>
            `- ${t.title}: Strong Pole (${t.strongPole}) vs. Limiting Pole (${t.limitingPole}) — ${t.interpretiveGuardrail}`
        )
        .join("\n");

      const dashaTimelineHeader = configIntelligence.isHistoricalProfile
        ? `--- CHRONOLOGICAL VIMSHOTTARI LIFETIME ARC (HISTORICAL PROFILE: END-OF-LIFE ${configIntelligence.endOfLifeDate}; NEVER DESCRIBE POST-${configIntelligence.endOfLifeDate} PERIODS AS ACTIVE OR FUTURE PREPARATION) ---`
        : synthesis.mode === "natal"
          ? `--- CHRONOLOGICAL VIMSHOTTARI LIFETIME ARC (NATAL BLUEPRINT MODE: FRAME BY LIFE STAGE & AGE WINDOWS; DO NOT ASSUME FUTURE CALENDAR YEARS ARE CURRENTLY ACTIVE) ---`
          : `--- CHRONOLOGICAL VIMSHOTTARI LIFETIME ARC (EVALUATION DATE ${configIntelligence.evaluationDate}) ---`;

      const dashaTimelineSummary = configIntelligence.dashaConfigurationMap.length
        ? `${dashaTimelineHeader}\n` +
          configIntelligence.dashaConfigurationMap
            .map(
              md =>
                `- ${md.lord} Mahadasha: Ages ${md.startAge}–${md.endAge} (${md.startYear}–${md.endYear} · ${md.lifeStageLabel})${md.activeAtEvaluationDate ? " [EVALUATION WINDOW]" : ""} | ${md.natalSummary}${md.activatedConfigurationTitles.length ? ` | Activates: ${md.activatedConfigurationTitles.join("; ")}` : ""}`
            )
            .join("\n")
        : "";

      personaMatrixMarkdown =
        "--- PART 0: DETERMINISTIC CONFIGURATION INTELLIGENCE (LEAD WITH THESE RANKED FINDINGS) ---\n" +
        `${rankedConfigsSummary}\n\n` +
        "--- ACTIVE FIXED-STAR CONFIGURATIONS (ALL 30 CANONICAL STARS · MAJOR ASPECTS TO NATAL PLANETS ONLY; PASSIVE PLACEMENTS EXCLUDED) ---\n" +
        `${activeFixedStarsSummary}\n\n` +
        (contradictionsSummary ? `--- MAJOR CHART POLARITIES & MITIGATIONS ---\n${contradictionsSummary}\n\n` : "") +
        (dashaTimelineSummary ? `${dashaTimelineSummary}\n\n` : "") +
        `${configIntelligence.compensationIntelligence.formattedMarkdown}\n\n` +
        "--- PLANET PERSONA CANON MATRIX (ALL CALCULATED LAYERS) ---\n" +
        "| Planet | Sign & Deg | Agent & God Frame | Chaldean Face, Triplicity & Bounds | Nakshatra, Pada & D9 | Manzil | Dignity, Sect & Capacity | Aspects |\n" +
        "|---|---|---|---|---|---|---|---|\n" +
        personaMatrix.map(p => {
          const ruled = ruledMap.get(p.planet) ?? [];
          const ruledLabel = ruled.length ? ` (Rules H${ruled.join(", H")})` : "";
          const pl = placementByBody.get(p.planet);
          const godFrameLabel = pl?.godHouse && pl.godHouse !== p.house ? ` [God H${pl.godHouse} archetype]` : "";
          const subLayersLabel = `Chaldean Face: ${p.chaldeanFaceRuler}; Triplicity Sub-ruler: ${p.decanSubRuler}; ${p.boundsEgyptian}`;
          const nakDetail = pl?.nakshatraRecord ? `${p.nakshatraName} P${p.nakshatraPada} (${p.nakshatraDeity}; ${pl.nakshatraRecord.shakti})` : `${p.nakshatraName} P${p.nakshatraPada} (${p.nakshatraDeity})`;
          return `| ${p.planet} | ${p.formattedPosition} | Agent H${p.house}${ruledLabel}${godFrameLabel}: ${p.houseArena.slice(0, 36)} | ${subLayersLabel} | ${nakDetail} / D9 ${p.navamshaD9} | ${p.manzilName} | ${p.sovereigntyTier} / ${p.shadbalaStatus} (${p.houseSupportTier}) | ${p.activeAspects.slice(0, 3).join("; ") || "Solo"} |`;
        }).join("\n") + "\n\n" +
        (preDetectedConfigs.length ? `--- PRE-DETECTED MULTI-PLANET CONFIGURATIONS ---\n${preDetectedConfigs.join("\n")}\n\n` : "") +
        (ruledSummary ? `--- HOUSE RULERSHIP CHAINS ---\n${ruledSummary}\n\n` : "") +
        (dispositorSummary ? `--- DISPOSITOR CHAINS & HOST HOSPITALITY ---\n${dispositorSummary}\n\n` : "") +
        (relationalSummary ? `--- KEY RELATIONAL CHAINS ---\n${relationalSummary}\n\n` : "") +
        (lotsSummary ? `--- HERMETIC & ARABIC LOTS ---\n${lotsSummary}\n\n` : "") +
        (mechanismSummary ? `--- DETECTED TRADITIONAL MECHANISMS ---\n${mechanismSummary}\n\n` : "") +
        (dossier.arabicPersianSystem?.almutenFiguris
          ? `--- ALMUTEN FIGURIS & FIRDARIA ---\nAlmuten Winner: ${dossier.arabicPersianSystem.almutenFiguris.winnerPlanet}. ${
              configIntelligence.isHistoricalProfile
                ? `Present-day Firdaria sub-period intentionally omitted because historical end-of-life date ${configIntelligence.endOfLifeDate} is set.`
                : dossier.arabicPersianSystem.firdariaSystem.explanation
            }\n\n`
          : "") +
        (yogasSummary || charaSummary ? `--- VEDIC YOGAS & CHARA KARAKAS ---\n${charaSummary ? `Karakas: ${charaSummary}\n` : ""}${yogasSummary}\n\n` : "") +
        "--- PRE-NARRATIVE CANONICAL MAPPINGS (MANDATORY REQUESTED ACTORS) ---\n" +
        canonicalMappings.map(m => {
          const trait = traitByBody.get(m.actor) ?? personaMatrix.find(p => p.planet.replace(/\s+/g, "").toLowerCase() === m.actor.replace(/\s+/g, "").toLowerCase());
          const subLayerLine = trait
            ? `Chaldean Face: ${trait.chaldeanFaceRuler}; Triplicity Sub-ruler: ${trait.decanSubRuler}; ${m.boundsEgyptian}`
            : m.boundsEgyptian;
          return (
            `[ACTOR: ${m.actor} (${m.symbol}) in ${m.sign}, House ${m.house}]\n` +
            `- Life Arena: ${m.houseArena}\n` +
            `- Sub-Sign Layers (Keep Strictly Distinct): ${subLayerLine}\n` +
            `- Nakshatra & Manzil: ${m.nakshatraName} Pada ${m.nakshatraPada} (${m.nakshatraDeity}; ${m.nakshatraShakti}); ${m.manzilName}\n` +
            `- Dignity & Chart Weight: ${m.sovereigntyTier}; ${m.shadbalaStatus}; House support: ${m.houseSupportTier}`
          );
        }).join("\n\n") + "\n\n";
    } catch {
      // Preserve the calculated dossier and record the missing prompt section.
      console.warn("[NARRATIVE_PERSONA_MATRIX_UNAVAILABLE] Could not prepare the optional display matrix.");
    }
  }

  const parseMasterSections = (rawProse: string) => {
    const cleanFull = scrubLeaks(rawProse);
    if (cleanFull.length < 80) {
      throw new Error("MASTER_READING_INCOMPLETE: The provider did not return a full reading.");
    }
    const rawSections = cleanFull
      .split(/(?=^(?:#{2,3}\s+[^\n]+|\*\*[^*\n]{2,120}\*\*)\s*$)/gm)
      .filter(s => s.trim().length > 0);
    const sections = rawSections.map((chunk, index) => {
      const headingMatch = chunk.match(
        /^(?:#{2,3}\s+(?:Chapter [IVXLCDM]+:\s*)?([^\n]+)|\*\*([^*\n]{2,120})\*\*)\s*$/m
      );
      const title = (headingMatch?.[1] || headingMatch?.[2] || `Section ${index + 1}`).trim();
      const cleanText = scrubLeaks(
        chunk
          .replace(/^(?:#{2,3}\s+[^\n]+|\*\*[^*\n]{2,120}\*\*)\s*\n*/m, "")
          .replace(/^---\n+/m, "")
      );
      return {
        id: `section-${index + 1}`,
        title,
        text: cleanText || scrubLeaks(chunk),
        findingIds: [] as string[],
      };
    });
    return {
      text: cleanFull,
      sections: sections.length
        ? sections
        : [{ id: "complete-reading", title: "Your Complete Reading", text: cleanFull, findingIds: [] as string[] }],
    };
  };

  const baseUserMessage =
    `${personaMatrixMarkdown}${supplementalEvidence ? supplementalEvidence + "\n\n" : ""}REQUESTED TOPIC / INQUIRY: "${question}"\n\n` +
    `Execute the KILL-IT specificity standard before writing each section: lead with PART 0's highest-ranked interconnected configurations (stelliums, Parivartana circuits, Vedic Yogas, Nodal amplifiers, AND every DOMAIN GROUP of Active Fixed-Star Planetary Configurations). ` +
    `Organize your sections around coherent planetary functions and life domains (roughly 4–6 rich domain sections) so EVERY active fixed-star contact contributes its individual symbolic meaning (gift + test) into flowing human paragraphs—NEVER produce a list of separate aspects, NEVER collapse a multi-star chart to one star alone, and NEVER inflate geometrically coupled contacts beyond their independent witness weight. ` +
    `Exclude all Passive Fixed-Star Placements (including passive Royal Stars) from synthesis. Apply the Doctrine of Absence, Concentration & Compensation, respect any historical end-of-life boundary or natal developmental framing, keep titles natural, and write the entire reading in clear, grounded, everyday spoken English with rich real-life detail (zero big academic, clinical, or Sanskrit words — explain every named planet–aspect–star contact immediately in ordinary human terms without orb decimals), and land on one sharp final sentence that belongs strictly to this chart.`;

  const MAX_MASTER_ATTEMPTS = 3;
  let attempt = 0;
  let finalText = "";
  let generatedSections: Array<{ id: string; title: string; text: string; findingIds: string[] }> = [];
  let fixedStarCoverageAudit: FixedStarNarrativeCoverageAudit | undefined;
  let bestScore = -1;
  let bestText = "";
  const generation: ReadingGenerationAudit = { selectedAttempt: 0, completedAttempts: [] };
  let bestSections: Array<{ id: string; title: string; text: string; findingIds: string[] }> = [];
  let bestAudit: FixedStarNarrativeCoverageAudit | undefined;
  let repairInstruction = "";

  while (attempt < MAX_MASTER_ATTEMPTS) {
    attempt += 1;
    const userContent = repairInstruction
      ? [
          `# SURGICAL EDITORIAL REVISION PASS (PRESERVE ALL EXISTING PARAGRAPHS)`,
          `Original inquiry: "${question}"`,
          ``,
          `## CURRENT READING DRAFT (KEEP EVERY EXISTING SECTION AND PARAGRAPH INTACT — DO NOT SHORTEN OR DELETE ALREADY-SYNTHESIZED THEMES)`,
          bestText,
          ``,
          `## EXACT OMITTED ACTIVE FIXED-STAR SYMBOLIC MEANINGS TO WEAVE IN`,
          `Our deterministic coverage check verified that your draft above already covers ${bestAudit?.interpretedContactCount ?? 0}/${bestAudit?.totalActiveContacts ?? 0} active fixed-star contacts, and ONLY the following star meaning(s) still need to be woven into the matching domain paragraphs:`,
          repairInstruction,
          ``,
          `## MANDATORY EDITING RULES`,
          `1. Keep EVERY existing bold section heading and paragraph from the draft above intact so zero previously covered themes are lost.`,
          `2. For each omitted star above, seamlessly integrate 1–2 natural, flowing sentences expressing its specific human-language symbolic meaning (gift + test) into the matching life-domain paragraph.`,
          `3. NEVER turn the reading into a list or bullet points. Keep titles natural; name each omitted planet–aspect–star relationship in its life-domain paragraph, then explain its gift and test in plain language.`,
          `4. Return the complete revised reading as clean markdown with bold section headings.`,
        ].join("\n")
      : baseUserMessage;

    let response: Awaited<ReturnType<typeof runInterpretation>>;
    try {
      response = await runInterpretation("MASTER_READING", synthesis, {
        max_tokens: 8192,
        timeoutMs: 120_000,
        messages: [
          {
            role: "system",
            content: MASTER_NARRATIVE_SYSTEM_INSTRUCTION,
          },
          {
            role: "user",
            content: userContent,
          },
        ],
      });
    } catch (retryErr) {
      if (bestText) {
        break;
      }
      throw retryErr;
    }

    if (response.provenance) generation.completedAttempts.push({ attempt, provenance: response.provenance });
    const parsed = parseMasterSections(interpretationText(response));
    finalText = parsed.text;
    generatedSections = parsed.sections;

    if (configIntelligence && configIntelligence.fixedStarSynthesisPlan.enrichedContacts.length > 0) {
      fixedStarCoverageAudit = auditFixedStarNarrativeCoverage(
        generatedSections,
        configIntelligence.fixedStarSynthesisPlan
      );
      const score =
        (fixedStarCoverageAudit.passed ? 10_000 : 0) +
        fixedStarCoverageAudit.interpretedContactCount * 100 +
        fixedStarCoverageAudit.interpretedGroupCount * 10;
      if (score >= bestScore) {
        bestScore = score;
        generation.selectedAttempt = attempt;
        bestText = finalText;
        bestSections = generatedSections;
        bestAudit = fixedStarCoverageAudit;
      }
      if (fixedStarCoverageAudit.passed) {
        break;
      }
      if (attempt < MAX_MASTER_ATTEMPTS && bestAudit) {
        repairInstruction = bestAudit.omittedSummary
          .map((line, i) => `${i + 1}. ${line}`)
          .join("\n");
      }
    } else {
      generation.selectedAttempt = attempt;
      bestText = finalText;
      bestSections = generatedSections;
      break;
    }
  }

  if (bestText) {
    finalText = bestText;
    generatedSections = bestSections;
    fixedStarCoverageAudit = bestAudit;
  }

  // Populate prose-verified findingIds onto each section for exact end-to-end traceability
  if (fixedStarCoverageAudit) {
    const idsBySection = new Map<string, Set<string>>();
    for (const sec of generatedSections) {
      idsBySection.set(sec.id, new Set<string>());
    }
    for (const rec of fixedStarCoverageAudit.contacts) {
      for (const hit of rec.interpretedInSections) {
        idsBySection.get(hit.sectionId)?.add(rec.evidenceId);
      }
    }
    for (const sec of generatedSections) {
      sec.findingIds = Array.from(idsBySection.get(sec.id) ?? []);
    }
    // Keep the original audit: inferred section links are not explicit model citations.
  }

  const text = finalText;
  const firstCleanParagraph =
    scrubNonHoraryAstrologyJargon(
      text
        .replace(/^#{1,6}\s+[^\n]+\n*/gm, "")
        .replace(/^\*\*[^*\n]{2,120}\*\*\n*/gm, "")
        .replace(/^>\s+\*\*Chart Factors:\*\*[^\n]+\n*/gm, "")
        .split(/\n\n+/)
        .map(p => p.trim())
        .find(p => p.length >= 60 && !p.startsWith("---")) ?? text
    );

  const narrative: MasterNarrative = {
    answer: text,
    sections: generatedSections,
    methodContributions: synthesis.methodOutcomes.map(outcome => ({
      methodId: outcome.methodId,
      sectionIds: generatedSections.map(s => s.id),
      findingIds: outcome.evidenceIds,
      contribution: outcome.contribution,
    })),
    methodsReviewed: synthesis.sourceSnapshot.methodExecutionLedger.map(l => l.name),
  };

  return {
    ...synthesis,
    calculatedNarrative: synthesis.integratedNarrative,
    dominantConclusion: firstCleanParagraph,
    integratedNarrative: [text],
    narrative,
    ...(configIntelligence ? { configurationIntelligence: configIntelligence } : {}),
    ...(configIntelligence?.compensationIntelligence
      ? { compensationIntelligence: configIntelligence.compensationIntelligence }
      : {}),
    narrativeAudit: {
      generation,
      passed: fixedStarCoverageAudit ? fixedStarCoverageAudit.passed : true,
      attempts: attempt,
      interpretedMethodIds: narrative.methodContributions.map(c => c.methodId),
      citedFindingIds: Array.from(new Set(narrative.sections.flatMap(s => s.findingIds))),
      validation: "direct-ai-prose" as const,
      inputCoverage: "complete-calculated-outcomes" as const,
      deliveredMethodIds: synthesis.sourceSnapshot.methodExecutionLedger.map(layer => layer.id),
      deliveredOutcomeIds: synthesis.methodOutcomes.map(outcome => outcome.methodId),
      ...(fixedStarCoverageAudit ? { fixedStarCoverageAudit } : {}),
    },
  };
}

export async function narrateMasterSynthesis(
  synthesis: SynthesisResult,
  question: string,
  supplementalEvidence = "",
  options: MasterNarrativeOptions = {}
) {
  return generate(synthesis, question, supplementalEvidence, options);
}

