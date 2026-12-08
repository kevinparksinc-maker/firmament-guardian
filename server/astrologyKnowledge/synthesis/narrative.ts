import { buildGenesisLayerSynthesis, auditGenesisLayerTrace, splitGenesisProseTrace, mergeGenesisLayers, buildGenesisCoverageRepair, type GenesisLayerInput } from "../../genesisLayerSynthesis";
import { buildGenesisStoryInquiry, genesisStorySystem, formatGenesisPlacementKnowledge } from "../../genesisStoryMode";
import { runInterpretation, interpretationText, reviewGenesisNarrative, type ReadingGenerationAudit } from "./interpretationPipeline";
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
- **ACTIVE VS. PASSIVE FIXED-STAR DOCTRINE (FULL CANONICAL CATALOG)**: Activation determines inclusion in the evidence record. Corroboration and geometric independence determine emphasis. Synthesis determines expression.
  - **Core Planetary Portrait Leads First**: ALWAYS build the backbone of the reading from the person's real planetary core — their Sun, Moon, Rising, dominant house concentrations/stelliums, tightest major planetary aspects (conjunctions, squares, oppositions, trines, sextiles), house lordships, Vedic Yogas, and Rahu/Ketu life path. Let the reader feel the real human being in this chart: their exact creative fire, private emotional weight, daily perfectionism or drive, money/control tensions, love/trust habits, and early discipline.
  - **Active Fixed-Star Configurations (Subtle Supporting Texture — NEVER a Glossary)**: Every active fixed star in the dossier stays preserved in the Evidence tab, and the most corroborated themes may subtly color the human story in plain everyday life — NEVER turn the reading into a star-by-star checklist, NEVER name fixed stars, planets, signs, houses, degrees, or aspect labels (like "Mercury conjunction Denebola" or "Mercury square Capella") in reader-facing prose, and NEVER copy stiff corporate or diplomat catalog wording ("Creative Sovereignty", "magnanimous authority", "principled dissent", "clear-eyed diplomacy", "disciplined resource stewardship", "pivotal negotiations", "executive prominence", "public stewardship", "institutional inertia", "alliance-driven commitment", "unorthodox vantage point", "transcendent vision").
  - **Passive Fixed-Star Placements**: Any fixed star occupying a natal house without forming a qualifying major aspect to a natal planet—including unactivated Royal Stars—is a generic background placement and MUST NOT be injected into the synthesized reading.
- **DOCTRINE OF ABSENCE, CONCENTRATION & COMPENSATION**: Lead with the person's strongest evidenced gifts and practical resources; show how they operate together and where a concentrated strength can tip into excess; frame absent or less-represented functions as opportunities developed through existing strengths, deliberate practice, or collaboration (never label absence a defect, never diagnose the reader, and never prescribe identical balance for everyone).
- **HISTORICAL PROFILE & LIFETIME TIMELINE INTEGRITY**: When an explicit \`endOfLifeDate\` is supplied, NEVER describe post-end-of-life calendar windows as active or upcoming preparation. When no live transit mode is requested (\`mode === "natal"\`), frame chronological lifetime arcs across developmental life stages (childhood/youth, early adulthood, midlife, maturity) rather than assuming a distant future window is an active present-tense preparation right now.
- Derive every section from the INTERSECTION of materially distinct calculated witnesses—NEVER from a single sign/house cliché.
- Run the KILL-IT filter on every claim: discard any compliment or trait that could describe thousands of analytical or intense people (e.g. "a sharp, probing mind", "never satisfied with surface-level", "gifted at naming the unspoken", "deeply invested in your convictions"). Treat deterministic catalog strings strictly as raw signals—never copy their stock phrasing.
- Write with warmth, gravity, and moral clarity so the reader feels genuinely heard, seen, and known—showing what they quietly carry, what comes naturally that others lean on, and the exact cost when that same strength overreaches.
- Do not repeat the same placement in more than one section, and weave converging or conflicting findings into one concrete lived pattern instead of echoing parallel lines.
- **WRITE THE REAL HUMAN BEING — NEVER A GENERIC CORPORATE LEADER OR LIFE COACH**: Read the person's ACTUAL Rising sign, Sun sign/house/aspects, Moon sign/house/aspects, stellium sign/house, and tightest planetary aspects together so the portrait feels unmistakably like THAT exact soul — their real temperament, sensitivity, creative/artistic fire, perfectionism, private loneliness or guardedness, physical rhythm/appetite, family/early-authority weight, money/control tensions, and how crowds or partners mirror them. NEVER flatten an emotional, artistic, private, or conflicted chart into a LinkedIn leadership essay, and NEVER use stock titles or buzzwords like "The Architect of Necessary Friction", "structural integrity", "high-stakes navigation", "crisis poise", "keep your head", "elevates others", "fundamental part of your architecture", "durable, tangible authority", or "sovereignty".
- Return only the reading: short, bold section titles specific to this reader and topic; flowing paragraphs with varied length, rhythm, and openings; zero boilerplate openings, stock transitions, generic encouragement, or recap endings.
- Keep headings natural, human, and easy to understand. Write every paragraph in clear, soulful, grounded everyday spoken English that anyone from any walk of life understands on the first read — ZERO astrology terminology (never name planets, zodiac signs, houses, degrees, aspects, fixed stars, or Sanskrit terms in reader-facing prose), ZERO corporate/diplomatic buzzwords, ZERO academic or clinical jargon. Go deeper by painting unmistakable, real-life human truth — work, art, craft, pride, money, body, childhood weight, solitude, love, trust, and public pressure — rather than fancy vocabulary. Keep citations and technical metadata in the Evidence tab. Use no bullet-point lists of traits. End with one sharp sentence that belongs strictly to this reader and this chart.`;

// The master route also serves other consumers. Only the Western Story Mode
// selects this lens; the existing shared default remains intact elsewhere.
export const WESTERN_GENESIS_STORY_SYSTEM_INSTRUCTION = [
  "STANDARD BEHAVIORAL STORY MODE — NON-NEGOTIABLE SPECIFICITY FILTER — KILL IT",
  SYNTHESIS_LAYERS_AND_EXAMPLES,
  MASTER_NARRATIVE_SYSTEM_INSTRUCTION.slice(MASTER_NARRATIVE_SYSTEM_INSTRUCTION.indexOf("- **ACTIVE VS. PASSIVE FIXED-STAR DOCTRINE")),
  genesisStorySystem("western"),
].join("\n\n");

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
      /\b(?:Ascendant|Descendant|Midheaven|Imum Coeli|Nakshatras?|Manazil|Manzil|Navamsha|Shadbala|Bhava Bala|Vimshottari|Mahadasha|Antardasha|Pratyantardasha|Firdaria|Chaldean face|Egyptian bounds?|Almuten(?:\s+Figuris)?|Lot of (?:Fortune|Spirit|Eros|Necessity|Courage|Victory|Nemesis)|Hermetic Lots?|North Node|South Node|True Node|Rahu|Ketu|Atmakaraka|Darakaraka|D9|Pada\s*[1-4])\b/gi,
      ""
    )
    .replace(/\b(?:Aries|Taurus|Gemini|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)\b/g, "")
    .replace(
      /\b(?:Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto)\s+(?:in|conjunct|trine|square|opposite|sextile|semisextile|quincunx)(?:\s+(?:the\s+)?(?:Sun|Moon|Mercury|Venus|Mars|Jupiter|Saturn|Uranus|Neptune|Pluto|Ascendant|Descendant|Midheaven|Imum Coeli|North Node|South Node))?\b/gi,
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
  storyLens?: "western";
  genesisLayers?: readonly GenesisLayerInput[];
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
  let genesisPlacementKnowledge = "";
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
      if (options.storyLens) genesisPlacementKnowledge = formatGenesisPlacementKnowledge(dossier);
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

      const corePortraitLines = [
        canonicalChart.ascendant
          ? `- Ascendant (How the world immediately feels you): ${canonicalChart.ascendant.display} (House 1)`
          : null,
        ...personaMatrix
          .filter(p => !/Ascendant|Descendant|Midheaven|Imum Coeli/i.test(p.planet))
          .map(p => {
            const ruled = ruledMap.get(p.planet) ?? [];
            const ruledNote = ruled.length ? ` (rules H${ruled.join(",H")})` : "";
            const aspNote = p.activeAspects.length ? ` | Aspects: ${p.activeAspects.slice(0, 4).join("; ")}` : "";
            return `- ${p.planet} in ${p.sign} (${p.formattedPosition}), House ${p.house} [${p.houseArena.slice(0, 48)}]${ruledNote}${aspNote}`;
          }),
      ].filter((x): x is string => Boolean(x));

      personaMatrixMarkdown =
        "--- CORE HUMAN PORTRAIT SNAPSHOT (READ THIS FIRST — THIS IS THE ACTUAL PERSON) ---\n" +
        `${corePortraitLines.join("\n")}\n\n` +
        "--- PART 0: DETERMINISTIC CONFIGURATION INTELLIGENCE (LEAD WITH THESE RANKED FINDINGS) ---\n" +
        `${rankedConfigsSummary}\n\n` +
        (contradictionsSummary ? `--- MAJOR CHART POLARITIES & MITIGATIONS ---\n${contradictionsSummary}\n\n` : "") +
        "--- ACTIVE FIXED-STAR CONFIGURATIONS (SUBTLE SUPPORTING TEXTURE ONLY; PASSIVE PLACEMENTS EXCLUDED) ---\n" +
        `${activeFixedStarsSummary}\n\n` +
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

  const topChartHighlights = configIntelligence
    ? configIntelligence.rankedConfigurations
        .slice(0, 4)
        .map(cfg => `${cfg.rank}. ${cfg.title}`)
        .join("\n")
    : "";

  const genesisLayers = mergeGenesisLayers([
    ...synthesis.methodOutcomes.map(m => ({ id: m.methodId, label: m.methodName, status: m.status as string, evidenceIds: Array.from(new Set([...m.evidenceIds, ...m.findingJudgments.map(f => f.id)])) })),
    ...(options.genesisLayers ?? []),
  ]);
  const baseUserMessage =
    `${personaMatrixMarkdown}${supplementalEvidence ? supplementalEvidence + "\n\n" : ""}REQUESTED TOPIC / INQUIRY: "${question}"\n\n` +
    (topChartHighlights
      ? `STRONGEST SIGNATURES IN THIS SPECIFIC CHART (LEAD WITH #1 AND #2 — DO NOT BURY THEM UNDER A GENERIC RAHU/KETU SCRIPT):\n${topChartHighlights}\n\n`
      : "") +
    `BEFORE YOU WRITE A SINGLE WORD:\n` +
    `1. Look straight at the CORE HUMAN PORTRAIT SNAPSHOT and the #1–#4 strongest signatures above. Ask yourself: WHO IS THIS ACTUAL HUMAN BEING? Notice the actual zodiac signs, houses, and tightest aspects together — if their strongest cluster is fiery, magnetic, artistic, performative, or creative, LET THAT BLAZE AT THE CENTER OF THE READING! If their Sun is locked onto obsessive perfectionism and body/daily-work scrutiny, NAME THAT HONESTLY! If their Moon lives in deep, tender, solitary sensitivity under strict early expectations, SPEAK DIRECTLY TO THAT PRIVATE HEART! Never flatten a passionate, artistic, sensitive, or conflicted soul into a generic corporate leader, "Unseen Architect", or "solo warrior learning partnership".\n` +
    `2. Give their extraordinary natural gifts (what lights up a room, what people cannot look away from, what comes straight from the bone) the exact same depth and detail as their private ache, exhaustion, perfectionism, loneliness, money/control friction, or public pressure — without inventing biography or naming celebrities.\n` +
    `3. Write 4–6 deeply personal, soulful, plain-spoken sections with natural human titles. ZERO astrology words (no planets, signs, houses, degrees, aspects, fixed stars, or Sanskrit terms in prose). ZERO corporate or AI-essay words ("Architect", "Necessary Friction", "structural integrity", "calculated", "internal machinery", "sovereignty", "high-stakes navigation", "crisis poise", "solo warrior", "elevates others", "durable authority"). Speak directly to "you" like someone who truly sees their soul across the kitchen table, and end on one unforgettable sentence that belongs strictly to this person.` +
    (options.storyLens ? `\n\n${genesisPlacementKnowledge}\n\n${buildGenesisStoryInquiry(options.storyLens)}\n\n${buildGenesisLayerSynthesis(genesisLayers, "prose")}\nWrite 4–6 connected chapters with substantial development (roughly 250–400 words per chapter where supported); let earlier experiences connect naturally to later themes, and keep technical evidence separate.` : "");

  let attempt = 1;
  const generation: ReadingGenerationAudit = { selectedAttempt: 1, completedAttempts: [] };
  const response = await runInterpretation("MASTER_READING", synthesis, {
    max_tokens: options.storyLens ? 12288 : 8192,
    timeoutMs: 120_000,
    messages: [
      {
        role: "system",
        content: options.storyLens
          ? WESTERN_GENESIS_STORY_SYSTEM_INSTRUCTION
          : MASTER_NARRATIVE_SYSTEM_INSTRUCTION,
      },
      {
        role: "user",
        content: baseUserMessage,
      },
    ],
  });

  if (response.provenance) generation.completedAttempts.push({ attempt, provenance: response.provenance });
  const raw = interpretationText(response);
  const split = options.storyLens ? splitGenesisProseTrace(raw) : { prose: raw, trace: [] };
  let parsed = parseMasterSections(split.prose);
  let genesisLayerTrace = options.storyLens ? auditGenesisLayerTrace(genesisLayers, split.trace, parsed.text) : undefined;
  // One bounded repair, only when applicable layers are missing. Keep the original if
  // the provider fails or the revised reading loses previously verified layers.
  if (options.storyLens && genesisLayerTrace?.missing.length) {
    attempt = 2;
    const originalAudit = genesisLayerTrace;
    try {
      const repair = await runInterpretation("MASTER_READING", synthesis, {
        max_tokens: 12288,
        timeoutMs: 120_000,
        messages: [
          { role: "system", content: WESTERN_GENESIS_STORY_SYSTEM_INSTRUCTION },
          { role: "user", content: [baseUserMessage, "PREVIOUS COMPLETE DRAFT (preserve supported meaning):", raw, buildGenesisCoverageRepair(genesisLayers, originalAudit)].join("\n\n") },
        ],
      });
      if (repair.provenance) generation.completedAttempts.push({ attempt, provenance: repair.provenance });
      const revised = splitGenesisProseTrace(interpretationText(repair));
      const candidate = parseMasterSections(revised.prose);
      const candidateAudit = auditGenesisLayerTrace(genesisLayers, revised.trace, candidate.text);
      if (candidateAudit.traced > originalAudit.traced &&
          originalAudit.rows.every(row => candidateAudit.rows.some(next => next.layerId === row.layerId))) {
        parsed = candidate;
        genesisLayerTrace = candidateAudit;
        generation.selectedAttempt = attempt;
      }
    } catch {
      // Preserve the initial reading; narrativeAudit.passed remains false.
    }
  }
  if (genesisLayerTrace) {
    genesisLayerTrace.semanticReview = await reviewGenesisNarrative(
      synthesis, genesisLayers, genesisLayerTrace, parsed.text,
      [supplementalEvidence, genesisPlacementKnowledge, personaMatrixMarkdown].filter(Boolean).join("\n\n")
    );
  }
  const finalText = parsed.text;
  const generatedSections = parsed.sections;
  let fixedStarCoverageAudit: FixedStarNarrativeCoverageAudit | undefined;

  if (configIntelligence && configIntelligence.fixedStarSynthesisPlan.enrichedContacts.length > 0) {
    fixedStarCoverageAudit = auditFixedStarNarrativeCoverage(
      generatedSections,
      configIntelligence.fixedStarSynthesisPlan
    );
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
      sectionIds: options.storyLens ? generatedSections.filter(s => genesisLayerTrace?.rows.some(r => r.layerId === outcome.methodId && s.text.replace(/\s+/g, " ").includes(r.quote.replace(/\s+/g, " ").trim()))).map(s => s.id) : generatedSections.map(s => s.id),
      findingIds: options.storyLens ? genesisLayerTrace?.rows.filter(r => r.layerId === outcome.methodId).map(r => r.evidenceId) ?? [] : outcome.evidenceIds,
      contribution: options.storyLens ? (genesisLayerTrace?.rows.find(r => r.layerId === outcome.methodId)?.contribution ?? (outcome.status === "interpreted" ? "Supplied to the AI; no matching narrative trace verified." : outcome.contribution)) : outcome.contribution,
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
      passed: genesisLayerTrace ? genesisLayerTrace.missing.length === 0 && genesisLayerTrace.semanticReview?.status === "passed" : true,
      ...(genesisLayerTrace ? { genesisLayerTrace } : {}),
      attempts: attempt,
      interpretedMethodIds: genesisLayerTrace ? genesisLayerTrace.rows.map(r => r.layerId) : narrative.methodContributions.map(c => c.methodId),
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

