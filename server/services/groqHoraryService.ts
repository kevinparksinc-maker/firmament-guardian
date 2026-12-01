import { ENV } from "../_core/env";
import type { Message } from "../_core/llm";
import { runInterpretation } from "../astrologyKnowledge/synthesis/interpretationPipeline";
import type { SynthesisResult } from "../astrologyKnowledge/synthesis/types";
import type { HoraryChart } from "../horaryTypes";

export type GroqHoraryRequest = {
  question: string;
  provisionalVerdict: string;
  provisionalScore: number;
  radicality: {
    status: "radical" | "caution";
    considerations: string[];
    explanation: string;
  };
  significators: {
    querent: string;
    subject: string;
    matter: string;
    sharedRuler: boolean;
    dignities: string[];
    receptions: string[];
    moon: {
      sign: string;
      house: number;
      voidOfCourse: boolean;
      viaCombusta: boolean;
      dignitySummary?: string;
      lastSeparation: string | null;
      nextApplications: string[];
      status: string;
    };
  };
  threeWheels: {
    godView: {
      summary: string;
      placementsCount: number;
      dominantCondition: string;
    };
    transitMoment: {
      location: string;
      askedAt: string;
      ascendant: string;
      applyingAspects: Array<{ aspect: string; orb: number; phase: string }>;
      separatingAspects: Array<{ aspect: string; orb: number; phase: string }>;
      perfection: string[];
      interruptions: string[];
      fixedStars: string[];
      timing: string[];
      stations: string[];
    };
    natalFoundation?: {
      present: boolean;
      sun?: string;
      moon?: string;
      ascendant?: string;
      contacts: string[];
    };
  };
  technicalEvidence: string;
};

/**
 * Translates the 3-wheel HoraryChart structure (God View, Question Moment, Natal Foundation)
 * into a complete structured Horary evidence packet for the master synthesizer.
 */
export function translateHoraryToGroqRequest(chart: HoraryChart): GroqHoraryRequest {
  const primaryRuler = chart.subject === "querent" ? chart.querentRuler : chart.subjectRuler;
  const keyNames = new Set([
    chart.querentRuler,
    chart.subjectRuler,
    chart.topicRuler,
    ...chart.additionalTopicHouses.map(h => h.ruler),
    "Moon",
  ]);
  const directAspect = chart.relevantAspects.find(
    aspect =>
      (aspect.first === primaryRuler && aspect.second === chart.topicRuler) ||
      (aspect.first === chart.topicRuler && aspect.second === primaryRuler)
  );

  const godPlacements = chart.godChart.movingBodies;
  const godSummary = `God View encompasses ${godPlacements.length} celestial bodies in the universal geocentric coordinate frame without horizon distortion.`;

  const applyingAspects = chart.relevantAspects
    .filter(a => a.phase === "applying")
    .map(a => ({ aspect: `${a.first} ${a.aspect} ${a.second}`, orb: a.orb, phase: a.phase }));

  const separatingAspects = chart.relevantAspects
    .filter(a => a.phase === "separating")
    .map(a => ({ aspect: `${a.first} ${a.aspect} ${a.second}`, orb: a.orb, phase: a.phase }));

  const perfectionDesc = chart.traditional.perfection
    .filter(p => p.type === "direct" || p.type === "translation" || p.type === "collection")
    .map(p => `[${p.type.toUpperCase()}] ${p.description}`);

  const interruptionsDesc = chart.traditional.perfection
    .filter(p => p.type === "prohibition" || p.type === "frustration" || p.type === "refranation")
    .map(p => `[${p.type.toUpperCase()}] ${p.description}`);

  const significatorDignities = chart.traditional.dignities
    .filter(d => keyNames.has(d.planet))
    .map(
      d =>
        `${d.planet} (${d.sign}, H${d.house}): essential ${d.essential.length ? d.essential.join(", ") : "peregrine"} (${d.essentialScore}); accidental ${d.accidental.join(", ")} (${d.accidentalScore}); debilities ${d.debilities.length ? d.debilities.join(", ") : "none"}`
    );

  const keyReceptions = chart.traditional.receptions
    .filter(r => keyNames.has(r.from) && keyNames.has(r.to))
    .map(r => r.description);

  const fixedStars = chart.traditional.fixedStars.map(
    s => `${s.planet} ${s.aspect} ${s.star} (${s.orb}° / max ${s.maxOrb}°${s.isRoyalStar ? " Royal Star" : ""}, ${s.nature}): ${s.meaning}`
  );

  const timing = chart.traditional.timing.map(
    t => `${t.from} ${t.aspect} ${t.to} (${t.degreesToPerfection}°): ${t.estimatedUnits}`
  );

  const stations = chart.lookahead.stations
    .filter(s => keyNames.has(s.planet))
    .map(s => `${s.planet} turns ${s.turns} on ${s.atLocal}`);

  const natalFoundation = chart.natalChart
    ? {
        present: true,
        sun: chart.natalChart.movingBodies.find(b => b.name === "Sun")?.display,
        moon: chart.natalChart.movingBodies.find(b => b.name === "Moon")?.display,
        ascendant: chart.natalChart.ascendant?.display,
        contacts: chart.transitChart.transits
          .flatMap(row => row.natalContacts.map(c => `${row.name} ${c.aspect} natal ${c.natalName} (${c.orb}°)`))
          .slice(0, 10),
      }
    : {
        present: false,
        contacts: [],
      };

  const lastSep = chart.traditional.moonStatus.lastSeparation
    ? `${chart.traditional.moonStatus.lastSeparation.planet} (${chart.traditional.moonStatus.lastSeparation.aspect}, ${chart.traditional.moonStatus.lastSeparation.orb}°)`
    : null;

  return {
    question: chart.question,
    provisionalVerdict: chart.traditional.judgment.verdict,
    provisionalScore: chart.traditional.judgment.score,
    radicality: chart.traditional.radicality,
    significators: {
      querent: chart.querentRuler,
      subject: primaryRuler,
      matter: chart.topicRuler,
      sharedRuler: primaryRuler === chart.topicRuler,
      dignities: significatorDignities,
      receptions: keyReceptions,
      moon: {
        sign: chart.moon.sign,
        house: chart.moon.house,
        voidOfCourse: chart.traditional.moonStatus.voidOfCourse,
        viaCombusta: Boolean(chart.traditional.moonStatus.viaCombusta),
        dignitySummary: chart.traditional.moonStatus.dignitySummary,
        lastSeparation: lastSep,
        nextApplications: chart.traditional.moonStatus.nextApplications.map(
          a => `${a.planet} ${a.aspect} (orb ${a.orb}°, ~${a.daysToPerfection}d)`
        ),
        status: chart.traditional.moonStatus.explanation,
      },
    },
    threeWheels: {
      godView: {
        summary: godSummary,
        placementsCount: godPlacements.length,
        dominantCondition: directAspect ? `${directAspect.first} ${directAspect.aspect} ${directAspect.second} (${directAspect.phase}, ${directAspect.orb}°)` : "No direct major aspect within 5° orb",
      },
      transitMoment: {
        location: chart.location,
        askedAt: chart.askedAt,
        ascendant: `${chart.ascendant.sign} (${chart.ascendant.display})`,
        applyingAspects,
        separatingAspects,
        perfection: perfectionDesc,
        interruptions: interruptionsDesc,
        fixedStars,
        timing,
        stations,
      },
      natalFoundation,
    },
    technicalEvidence: chart.evidenceText,
  };
}

/**
 * Synthesizes the Horary judgment using the full question-moment authority packet
 * and supplemental God View / Natal layers.
 */
export async function synthesizeHoraryWithGroq(
  chart: HoraryChart,
  systemPrompt: string,
  synthesis: SynthesisResult,
  timeoutMs = 35_000
): Promise<string> {
  const translated = translateHoraryToGroqRequest(chart);
  const { scrubLeaks } = await import("../astrologyKnowledge/synthesis/narrative");
  const isSelfQuestion = chart.subject === "querent";
  const qa = chart.questionAnalysis;
  const additionalHousesNote = chart.additionalTopicHouses?.length
    ? chart.additionalTopicHouses
        .map(h => `House ${h.actualHouse} (${h.label}, ${h.sign}, ruled by ${h.ruler})`)
        .join("; ")
    : "None";

  const promptContent = [
    `ACTUAL QUESTION: "${translated.question}"`,
    `STEP 1 QUESTION ANALYSIS:`,
    `• Matter subject: ${qa.matterSubject}`,
    `• Outcome sought: ${qa.intendedOutcome}`,
    `• Question type: ${qa.questionType} (${qa.questionType === "open_explanatory" ? "This is a WHAT/WHY/HOW question — answer what is actually happening/needed, do NOT force a yes/no answer." : qa.questionType === "location" ? "This is a WHERE / missing-item question — give practical direction/environment clues instead of forcing yes/no." : "Weigh the evidence independently; if evidence is genuinely mixed or inconclusive, say so rather than forcing a yes or no."})`,
    `• Interpersonal question?: ${qa.isInterpersonal ? "YES — involves another party." : "NO — this is a non-interpersonal question. Do NOT invent romantic partners, mutual friends, exes, or an imaginary third party!"}`,
    `• House assignment rationale: ${qa.reasoning}`,
    `SUBJECT FRAMING: ${isSelfQuestion ? "The querent is asking for themselves (House 1) about the topic house. Do NOT assume this is a two-person argument or romance unless the question wording explicitly involves another specific person." : `The querent (House 1) is asking about another person (House ${chart.subjectHouse}, ruled by ${chart.subjectRuler}).`}`,
    `PRIMARY & ADDITIONAL SIGNIFICATORS:`,
    `• Querent: House 1 ruler ${chart.querentRuler} | Subject: House ${chart.subjectHouse} ruler ${chart.subjectRuler} | Matter: House ${chart.actualTopicHouse} ruler ${chart.topicRuler}${translated.significators.sharedRuler ? " (shared ruler — Moon acts as primary co-significator)" : ""}`,
    `• Additional relevant houses: ${additionalHousesNote}`,
    `RADICALITY & CONSIDERATIONS BEFORE JUDGMENT: ${translated.radicality.status.toUpperCase()} — ${translated.radicality.explanation}${translated.radicality.considerations.length ? `\n  • ${translated.radicality.considerations.join("\n  • ")}` : ""}`,
    `PROVISIONAL RULE-BASED SUMMARY (reference aid only — weigh all testimony independently and do NOT force yes/no if evidence is inconclusive): ${translated.provisionalVerdict} (rule score: ${translated.provisionalScore})`,
    "",
    "--- COMPLETE HORARY EVIDENCE LEDGER (QUESTION-MOMENT PRIMARY AUTHORITY) ---",
    `PLANETARY DIGNITY & DEBILITY (SIGNIFICATORS & MOON):`,
    translated.significators.dignities.length
      ? translated.significators.dignities.map(d => `• ${d}`).join("\n")
      : "• None recorded",
    `RECEPTION & MUTUAL RECEPTION:`,
    translated.significators.receptions.length
      ? translated.significators.receptions.map(r => `• ${r}`).join("\n")
      : "• No reception among key significators and Moon",
    `APPLYING ASPECTS (FUTURE MOVEMENT):`,
    translated.threeWheels.transitMoment.applyingAspects.length
      ? translated.threeWheels.transitMoment.applyingAspects.map(a => `• ${a.aspect} (orb ${a.orb}°, applying)`).join("\n")
      : "• None within 5° orb",
    `SEPARATING ASPECTS (RECENT PAST / PRIOR CONTEXT):`,
    translated.threeWheels.transitMoment.separatingAspects.length
      ? translated.threeWheels.transitMoment.separatingAspects.map(a => `• ${a.aspect} (orb ${a.orb}°, separating)`).join("\n")
      : "• None within 5° orb",
    `MOON CONDITION & ASPECT SEQUENCE:`,
    `• Position: ${translated.significators.moon.sign} in House ${translated.significators.moon.house} | Void of Course: ${translated.significators.moon.voidOfCourse ? "YES" : "NO"} | Via Combusta: ${translated.significators.moon.viaCombusta ? "YES" : "NO"}`,
    translated.significators.moon.dignitySummary ? `• Condition: ${translated.significators.moon.dignitySummary}` : "",
    `• Last separating aspect: ${translated.significators.moon.lastSeparation ?? "None within 8° orb"}`,
    `• Next applying aspects before sign change: ${translated.significators.moon.nextApplications.join("; ") || "None before sign change"}`,
    `• Summary: ${translated.significators.moon.status}`,
    `PERFECTION, TRANSLATION & COLLECTION OF LIGHT:`,
    translated.threeWheels.transitMoment.perfection.length
      ? translated.threeWheels.transitMoment.perfection.map(p => `• ${p}`).join("\n")
      : "• No direct perfection, translation, or collection of light detected in the lookahead window",
    `PROHIBITION, FRUSTRATION, REFRANATION & SIGNFICATOR STATIONS:`,
    translated.threeWheels.transitMoment.interruptions.length
      ? translated.threeWheels.transitMoment.interruptions.map(p => `• ${p}`).join("\n")
      : "• No prohibition, frustration, or refranation detected",
    translated.threeWheels.transitMoment.stations.length
      ? `• Upcoming significator stations: ${translated.threeWheels.transitMoment.stations.join("; ")}`
      : "• No significator station in the lookahead window",
    `RELEVANT FIXED-STAR CONTACTS (FIVE MAJOR ASPECTS ONLY; ROYAL STARS <= 5° ORB, NON-ROYAL STARS <= 2° ORB):`,
    translated.threeWheels.transitMoment.fixedStars.length
      ? translated.threeWheels.transitMoment.fixedStars.map(s => `• ${s}`).join("\n")
      : "• None within canonical fixed-star orbs",
    ...(chart.evidenceMap
      ? [
          `CALCULATED EVIDENCE HIERARCHY (SAME PACKET AS THE VISUAL ORRERY — NEVER INVENT UNLISTED WITNESSES):`,
          `• Primary witnesses: ${chart.evidenceMap.items.filter(i => i.tier === "primary").map(i => `${i.label} [${i.id}]`).join("; ") || "None"}`,
          `• Supporting witnesses: ${chart.evidenceMap.items.filter(i => i.tier === "supporting").slice(0, 10).map(i => `${i.label} [${i.id}]`).join("; ") || "None"}`,
          `• Contradictory / complicating witnesses (do NOT hide or gloss over): ${chart.evidenceMap.items.filter(i => i.tier === "contradictory").slice(0, 10).map(i => `${i.label} [${i.id}]`).join("; ") || "None"}`,
        ]
      : []),
    `TIMING & PERFECTION ESTIMATES:`,
    translated.threeWheels.transitMoment.timing.length
      ? translated.threeWheels.transitMoment.timing.map(t => `• ${t}`).join("\n")
      : "• No tight applying timing contact among key significators",
    "",
    "--- 3-WHEEL CONCENTRIC REASONING STRUCTURE ---",
    `RING 1 (OUTER · GOD VIEW — FIXED CELESTIAL ZODIAC):`,
    `• ${translated.threeWheels.godView.summary}`,
    `• Universal alignment: ${translated.threeWheels.godView.dominantCondition}`,
    "",
    `RING 2 (MIDDLE · QUESTION-MOMENT CHART — PRIMARY HORARY AUTHORITY):`,
    `• Question Time & Place: ${translated.threeWheels.transitMoment.askedAt} in ${translated.threeWheels.transitMoment.location}`,
    `• Ascendant (Agent Horizon): ${translated.threeWheels.transitMoment.ascendant}`,
    `• Querent Lord: ${translated.significators.querent} | Subject Lord: ${translated.significators.subject} | Matter Lord: ${translated.significators.matter}`,
    "",
    `RING 3 (INNER · NATAL & TRANSIT CONTEXT — SUPPLEMENTAL ONLY, NEVER OVERRIDES QUESTION CHART):`,
    translated.threeWheels.natalFoundation?.present
      ? `• Querent Natal: Sun ${translated.threeWheels.natalFoundation.sun}, Moon ${translated.threeWheels.natalFoundation.moon}, Ascendant ${translated.threeWheels.natalFoundation.ascendant}\n• Active Question-Moment Transit-to-Natal Contacts: ${translated.threeWheels.natalFoundation.contacts.join("; ") || "None in orb"}\n• Authority rule: Use this natal/transit layer only to add personal context; the question-moment chart remains the primary authority for Horary judgment.`
      : `• No natal birth chart supplied. Judge strictly from the question-moment chart and God View sky without inventing natal biography or natal contacts.`,
    "",
    "--- COMPACT JUDGMENT EVIDENCE ---",
    chart.judgmentEvidenceText,
    "",
    "--- FULL TECHNICAL EVIDENCE & CALCULATIONS ---",
    translated.technicalEvidence,
    "",
    "REQUIRED 4-PART OUTPUT FORMAT — FOLLOW EXACTLY:",
    "Write the reading using ONLY these four markdown headings in order:",
    "## The Answer",
    "Give a clear, direct, second-person answer to what you were actually asked. Independently weigh all applicable evidence. If the testimony is genuinely mixed, conditional, or inconclusive, state that clearly instead of forcing a yes or no.",
    "## What Is Happening",
    "Explain the current reality of the situation, what just happened, what is helping or blocking movement, and any caution flags, written in natural everyday second-person English.",
    "## What Happens Next",
    "Explain what shifts next in practical real-world terms and rough pacing/timing based on perfection, interruptions (prohibition, frustration, refranation), and the Moon's course.",
    "## What This Means for You",
    "Give grounded, concrete, situation-specific guidance tailored directly to your question.",
    "",
    "TONE AND LANGUAGE MANDATE: Write in clear, direct, second-person everyday language ('you'/'your')—do NOT put planetary names, house numbers, degree decimals, dignity labels, Arabic Lots, Mansions, or God/Agent View jargon into the main 4-part reading (all technical details stay in the expandable Evidence box). Never contradict the calculated evidence, never let natal background override the question-moment Horary chart, never treat a solo project, creative launch, app, career move, or financial question as a two-person relationship conflict, never emit shrink-speak/clinical jargon ('emotional regulation', 'protective strategies', 'attachment wounds'), and never pad with empty disclaimers.",
    "Synthesize the 4-part answer now directly to the querent using all applicable Horary evidence above."
  ].filter(Boolean).join("\n");

  const messages: Message[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: promptContent },
  ];

  const result = await runInterpretation("HORARY_READING", synthesis, {
    model: ENV.groqModel || "llama-3.3-70b-versatile",
    messages,
    maxTokens: 3200,
    timeoutMs,
  });

  const content = result.choices?.[0]?.message?.content;
  const rawText = typeof content === "string"
    ? content
    : Array.isArray(content)
      ? content.map(part => typeof part === "string" ? part : part.type === "text" ? part.text : "").join("\n")
      : "";

  const text = scrubLeaks(rawText).trim() || rawText;

  if (!text.trim()) {
    throw new Error("GROQ_EMPTY_HORARY_RESPONSE: Groq returned no readable text for this horary chart.");
  }

  const sections = text.split(/^## (The Answer|What Is Happening|What Happens Next|What This Means for You)\s*$/m);
  const headings = ["The Answer", "What Is Happening", "What Happens Next", "What This Means for You"];
  if (sections.length !== 9 || headings.some((heading, i) =>
    sections[i * 2 + 1] !== heading || !sections[i * 2 + 2].trim()
  )) throw new Error("HORARY_READING_INCOMPLETE: The provider omitted a required section.");
  return text;
}
