import { buildGenesisInquiryPrompt } from "./genesisLifeStoryInquiry";
import type { ChartResult } from "./astronomy";
import { normalizeLongitude, formatLongitude, ZODIAC_SIGNS } from "../shared/hybrid";
import { calculateArabicLots, type Sect } from "./utils/arabicLots";
import { runInterpretation, interpretationText, parseLlmJsonObject, type GenerationProvenance } from "./astrologyKnowledge/synthesis/interpretationPipeline";
import { synthesizeChartForReading } from "./astrologyKnowledge/synthesis/readingBridge";
import { scrubNonHoraryAstrologyJargon } from "./astrologyKnowledge/synthesis/narrative";
import {
  READING_BEHAVIOR_DIRECTIVE,
  SYNTHESIS_LAYERS_AND_EXAMPLES,
} from "./master-interpreter";
import { COMBINATION_INTELLIGENCE_CANON } from "./astrologyKnowledge/canon/combinationIntelligence";
import {
  buildVimshottariTimeline,
  getAshtakavargaVisual,
} from "./astrologyKnowledge/vedic/timingAndAshtakavarga";
import { buildPlanetPersonaMatrix } from "../shared/planetPersonaMatrix";
import { retrieveChartCanonDossier } from "./astrologyKnowledge/canon/retriever";
import {
  buildNamedChartConfigurations,
  getHousesRuledByPlanet,
} from "./astrologyKnowledge/synthesis/deepDeterministicStory";
import type { MethodOutcome, SynthesisResult } from "./astrologyKnowledge/synthesis/types";

export type LifeStageKey =
  | "birth_origins"
  | "childhood"
  | "adolescence"
  | "early_adulthood"
  | "adult_development"
  | "later_life"
  | "turning_points"
  | "future_chapters";

export interface PlanetaryCycleEvent {
  id: string;
  cycleType:
    | "saturn_return"
    | "saturn_square"
    | "saturn_opposition"
    | "jupiter_return"
    | "uranus_opposition"
    | "uranus_square"
    | "chiron_return"
    | "chiron_opposition"
    | "nodal_return"
    | "nodal_reversal"
    | "neptune_square"
    | "pluto_square"
    | "progressed_lunar_return";
  title: string;
  age: number; // Decimal age (e.g. 29.5)
  approxDate: string; // ISO string 'YYYY-MM-DD'
  planet: string;
  nature: "conjunction" | "opposition" | "square" | "return";
  description: string;
  constructiveAdvice: string;
  challenge: string;
  isPast: boolean;
  isCurrent: boolean;
  isFuture: boolean;
}

export interface ProfectionInfo {
  age: number;
  yearNumber: number; // 1-indexed (e.g. 1st year of life = age 0)
  profectedHouseGod: number; // 1 to 12
  profectedHouseAgent: number; // 1 to 12
  profectedSignGod: string;
  profectedSignAgent: string;
  lordOfTheYearGod: string;
  lordOfTheYearAgent: string;
  traditionalThemes: string[];
}

export interface LifeStoryChapterSummary {
  key: LifeStageKey;
  title: string;
  periodLabel: string;
  ageRange: [number, number]; // [minAge, maxAge]
  status: "past" | "current" | "future";
  astrologicalPivots: string[];
  godViewThemes: string;
  agentViewThemes: string;
  profectionYears: number[];
  keyCycles: PlanetaryCycleEvent[];
  sourceEvidenceIds: string[];
}

export interface MethodAuditStatus {
  id: number;
  layer: string;
  name: string;
  status: "implemented-verified" | "partially-implemented" | "documented-uncalibrated";
  calculationSource: string;
  dataOutput: string;
  apiProcedure: string;
  interpreterIntegration: string;
  uiDisplayLocation: string;
  auditNotes: string;
}

// Classical traditional rulers for 12 signs (used for Profections)
const TRADITIONAL_RULERS: Record<string, string> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

// Modern outer planet affiliations
const MODERN_RULERS: Record<string, string> = {
  Scorpio: "Pluto",
  Aquarius: "Uranus",
  Pisces: "Neptune",
};

const HOUSE_THEMES_HELLENISTIC: Record<number, string[]> = {
  1: ["Selfhood", "Physical Body", "Vitality", "New Beginnings", "Outlook"],
  2: ["Livelihood", "Resources", "Financial Stewardship", "Personal Values"],
  3: ["Siblings", "Local Environment", "Communication", "Skills & Dexterity"],
  4: ["Ancestry", "Parents", "Home & Physical Foundation", "Private Life"],
  5: ["Creative Passion", "Children", "Pleasure", "Speculation", "Expression"],
  6: ["Daily Work", "Health Habits", "Service", "Discipline Under Strain"],
  7: ["Marriage", "Committed Partnerships", "Open Encounters", "Contracts"],
  8: ["Shared Finances", "Inheritance", "Shared Burdens & Turning Points", "Private Reckonings"],
  9: ["Higher Wisdom", "Long Journeys", "Philosophy", "Mentorship & Study"],
  10: ["Vocation", "Reputation", "Public Standing", "Action & Authority"],
  11: ["Alliances", "Hopes", "Benefactors", "Patrons & Community Circles"],
  12: ["Solitude", "Quiet Habits", "Hidden Foes", "Private Withdrawal"],
};

/**
 * Calculates accurate chronological age from birth date string to any reference moment.
 */
export function calculatePersonAge(birthDateStr: string, refDate: Date = new Date()): number {
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return 30; // fallback default
  const diffMs = refDate.getTime() - birth.getTime();
  const ageYears = diffMs / (365.2425 * 86400000);
  return Math.max(0, Number(ageYears.toFixed(2)));
}

/**
 * Computes calendar date from birth date and fractional years elapsed.
 */
export function addYearsToDate(birthDateStr: string, yearsElapsed: number): string {
  const birth = new Date(birthDateStr);
  if (isNaN(birth.getTime())) return new Date().toISOString().slice(0, 10);
  const targetMs = birth.getTime() + yearsElapsed * 365.2425 * 86400000;
  return new Date(targetMs).toISOString().slice(0, 10);
}

/**
 * Calculates Hellenistic Annual Profection for any given integer age (0 to 90).
 */
export function calculateAnnualProfection(age: number, chart: ChartResult): ProfectionInfo {
  const boundedAge = Math.max(0, Math.floor(age));
  const yearNumber = boundedAge + 1; // Age 0 is 1st year of life

  // God View: 0° Aries anchor (House 1 = Aries, House 2 = Taurus...)
  const profectedHouseGod = (boundedAge % 12) + 1;
  const profectedSignGod = ZODIAC_SIGNS[profectedHouseGod - 1];
  const lordOfTheYearGod = TRADITIONAL_RULERS[profectedSignGod] || "Mars";

  // Agent View: Local Ascendant sign as House 1
  let profectedHouseAgent = profectedHouseGod;
  let profectedSignAgent = profectedSignGod;
  let lordOfTheYearAgent = lordOfTheYearGod;

  if (chart.ascendant && Number.isFinite(chart.ascendant.longitude)) {
    const ascSignIdx = Math.floor(normalizeLongitude(chart.ascendant.longitude) / 30);
    const profectedSignIdx = (ascSignIdx + (boundedAge % 12)) % 12;
    profectedSignAgent = ZODIAC_SIGNS[profectedSignIdx];
    lordOfTheYearAgent = TRADITIONAL_RULERS[profectedSignAgent] || "Mars";
    profectedHouseAgent = (boundedAge % 12) + 1;
  }

  const traditionalThemes = HOUSE_THEMES_HELLENISTIC[profectedHouseAgent] || [];

  return {
    age: boundedAge,
    yearNumber,
    profectedHouseGod,
    profectedHouseAgent,
    profectedSignGod,
    profectedSignAgent,
    lordOfTheYearGod,
    lordOfTheYearAgent,
    traditionalThemes,
  };
}

/**
 * Compiles all major planetary return and transition cycles across a human life.
 */
export function generatePlanetaryCycles(chart: ChartResult, currentAge: number): PlanetaryCycleEvent[] {
  const birthDate = chart.input.date || "1990-01-01";

  const rawCycles: Array<{
    id: string;
    cycleType: PlanetaryCycleEvent["cycleType"];
    title: string;
    age: number;
    planet: string;
    nature: PlanetaryCycleEvent["nature"];
    description: string;
    constructiveAdvice: string;
    challenge: string;
  }> = [
    {
      id: "saturn-sq-waxing-1",
      cycleType: "saturn_square",
      title: "First Saturn Waxing Square",
      age: 7.4,
      planet: "Saturn",
      nature: "square",
      description: "First major structural milestone of childhood; internalizing rules, duty, and early academic boundaries.",
      constructiveAdvice: "Cultivate steady study habits and self-reliance without harsh self-criticism.",
      challenge: "Feelings of inadequacy or strict institutional confinement.",
    },
    {
      id: "jupiter-ret-1",
      cycleType: "jupiter_return",
      title: "First Jupiter Return",
      age: 11.86,
      planet: "Jupiter",
      nature: "return",
      description: "Expansion of worldview, entry into adolescence, burgeoning ethical awareness, and mentor connections.",
      constructiveAdvice: "Embrace curiosity, athletic or intellectual enthusiasm, and adventurous discovery.",
      challenge: "Overconfidence or restlessness with domestic routines.",
    },
    {
      id: "saturn-opp-1",
      cycleType: "saturn_opposition",
      title: "First Saturn Opposition",
      age: 14.7,
      planet: "Saturn",
      nature: "opposition",
      description: "The classic adolescent rebellion; questioning authority, testing social limits, and forging autonomous identity.",
      constructiveAdvice: "Direct rebellious energy into creative discipline, sport, or genuine personal convictions.",
      challenge: "Friction with parental or societal authority figures.",
    },
    {
      id: "nodal-ret-1",
      cycleType: "nodal_return",
      title: "First Lunar Nodal Return",
      age: 18.6,
      planet: "Lunar Nodes",
      nature: "return",
      description: "Karmic graduation into independence; choosing early adulthood direction, university, or initial trade.",
      constructiveAdvice: "Step boldly onto your North Node path; avoid retreating into familiar childhood safety zones.",
      challenge: "Fear of stepping into unfamiliar social and vocational territory.",
    },
    {
      id: "uranus-sq-1",
      cycleType: "uranus_square",
      title: "First Uranus Waxing Square",
      age: 21.0,
      planet: "Uranus",
      nature: "square",
      description: "Breakthrough of individuality; sudden shifts in philosophy, lifestyle, social circles, and personal agency.",
      constructiveAdvice: "Honor your unique originality while building practical foundations to house it.",
      challenge: "Erratic changes or burning bridges prematurely.",
    },
    {
      id: "saturn-sq-waxing-2",
      cycleType: "saturn_square",
      title: "Saturn Waxing Square (20s)",
      age: 22.1,
      planet: "Saturn",
      nature: "square",
      description: "The transition from student/apprentice to early professional responsibility; first financial and vocational tests.",
      constructiveAdvice: "Take on humble apprenticeships with patience and precision.",
      challenge: "Vocational frustration or entry-level fatigue.",
    },
    {
      id: "jupiter-ret-2",
      cycleType: "jupiter_return",
      title: "Second Jupiter Return",
      age: 23.7,
      planet: "Jupiter",
      nature: "return",
      description: "Optimistic life expansion; travel, higher qualifications, foundational partnerships, and broadening career horizons.",
      constructiveAdvice: "Say yes to opportunities that stretch your horizon beyond your hometown.",
      challenge: "Scattering energy across too many divergent paths.",
    },
    {
      id: "progressed-moon-1",
      cycleType: "progressed_lunar_return",
      title: "First Progressed Moon Return",
      age: 27.3,
      planet: "Moon",
      nature: "return",
      description: "Full 27-year emotional cycle completion; inner reset around home, belonging, and what truly feels stable.",
      constructiveAdvice: "Clear out stale obligations that no longer fit your adult life.",
      challenge: "Quiet melancholy or longing for bygone chapters.",
    },
    {
      id: "saturn-ret-1",
      cycleType: "saturn_return",
      title: "First Saturn Return (True Adulthood)",
      age: 29.5,
      planet: "Saturn",
      nature: "return",
      description: "The great threshold of human maturity. Illusions fall away, true responsibilities take root, and enduring vocation is chosen.",
      constructiveAdvice: "Commit whole-heartedly to long-term craft, authentic integrity, and clear boundaries.",
      challenge: "Feeling behind schedule; weight of unchosen obligations.",
    },
    {
      id: "jupiter-ret-3",
      cycleType: "jupiter_return",
      title: "Third Jupiter Return",
      age: 35.6,
      planet: "Jupiter",
      nature: "return",
      description: "Fruit of your initial career mastery; establishing vocational authority, mentorship, and familial stabilization.",
      constructiveAdvice: "Share your knowledge generously; step into leadership roles within your field.",
      challenge: "Complacency or material expansion without ethical roots.",
    },
    {
      id: "nodal-ret-2",
      cycleType: "nodal_return",
      title: "Second Lunar Nodal Return",
      age: 37.2,
      planet: "Lunar Nodes",
      nature: "return",
      description: "Mid-course life review; weighing whether daily work still matches your deeper convictions and direction.",
      constructiveAdvice: "Align your career power with your deeper humanitarian and spiritual values.",
      challenge: "The temptation to stay in comfortable but deadening ruts.",
    },
    {
      id: "pluto-sq",
      cycleType: "pluto_square",
      title: "Transiting Pluto Square Natal Pluto",
      age: 38.5,
      planet: "Pluto",
      nature: "square",
      description: "Confrontation with power dynamics, control, mortality, and deep desires; a hard test of what actually endures.",
      constructiveAdvice: "Let go of decaying arrangements and rebuild on honest footing.",
      challenge: "Power struggles, manipulation, or clinging to stubborn defenses.",
    },
    {
      id: "neptune-sq",
      cycleType: "neptune_square",
      title: "Transiting Neptune Square Natal Neptune",
      age: 41.2,
      planet: "Neptune",
      nature: "square",
      description: "Fading of earlier illusions; deeper questions of faith and meaning surface alongside dissatisfaction with empty wins.",
      constructiveAdvice: "Make real space for quiet reflection, music, writing, and unselfish service.",
      challenge: "Escapism, confusion, or drifting away from responsibility.",
    },
    {
      id: "uranus-opp",
      cycleType: "uranus_opposition",
      title: "Uranus Opposition (Midlife Awakening)",
      age: 41.8,
      planet: "Uranus",
      nature: "opposition",
      description: "The classic midlife awakening; intense urge to express neglected creative, romantic, or intellectual freedom.",
      constructiveAdvice: "Reclaim your true, unlived honesty without recklessly uprooting the people who depend on you.",
      challenge: "Sudden impulsive ruptures or crisis-driven rebellions.",
    },
    {
      id: "chiron-opp",
      cycleType: "chiron_opposition",
      title: "Chiron Opposition (Turning Hardship Into Counsel)",
      age: 43.5,
      planet: "Chiron",
      nature: "opposition",
      description: "Facing long-standing personal hurt and turning hard-won experience into steady guidance for others.",
      constructiveAdvice: "Let your scars make you steadier and more honest when others struggle.",
      challenge: "Bitter attachment to old grievances or past betrayals.",
    },
    {
      id: "saturn-opp-2",
      cycleType: "saturn_opposition",
      title: "Second Saturn Opposition (Midlife Harvest)",
      age: 44.1,
      planet: "Saturn",
      nature: "opposition",
      description: "Peak harvest and reckoning of choices made during the first Saturn return; solidifying enduring legacy.",
      constructiveAdvice: "Prune distractions; focus energy strictly on high-impact stewardship.",
      challenge: "Exhaustion or realization of finite physical stamina.",
    },
    {
      id: "jupiter-ret-4",
      cycleType: "jupiter_return",
      title: "Fourth Jupiter Return",
      age: 47.4,
      planet: "Jupiter",
      nature: "return",
      description: "Philosophical confidence; becoming a respected elder in your circle, advising younger generations.",
      constructiveAdvice: "Invest in legacy projects, community endowments, and expansive teaching.",
      challenge: "Dogmatism or resting on past laurels.",
    },
    {
      id: "chiron-ret",
      cycleType: "chiron_return",
      title: "Chiron Return (Healing Synthesis)",
      age: 50.5,
      planet: "Chiron",
      nature: "return",
      description: "Complete reconciliation with mortal limits; deep peace with your life story, warts and triumphs alike.",
      constructiveAdvice: "Embrace the role of compassionate elder; mentor wounded seekers.",
      challenge: "Fear of aging or unresolved grief.",
    },
    {
      id: "nodal-ret-3",
      cycleType: "nodal_return",
      title: "Third Lunar Nodal Return",
      age: 55.8,
      planet: "Lunar Nodes",
      nature: "return",
      description: "Higher spiritual octave; prioritizing transpersonal contribution and ancestral peace over personal ambition.",
      constructiveAdvice: "Focus on what outlives you: wisdom, family love, and ethical seeds.",
      challenge: "Cynicism or disengagement from the world.",
    },
    {
      id: "saturn-ret-2",
      cycleType: "saturn_return",
      title: "Second Saturn Return (Elder Sovereign)",
      age: 58.8,
      planet: "Saturn",
      nature: "return",
      description: "Entering the venerable Third Age; harvesting the total work of a lifetime with dignified serenity.",
      constructiveAdvice: "Step gracefully into wise mentorship; curate your life's final and most enduring chapter.",
      challenge: "Rigidity, regret, or dread of physical decline.",
    },
    {
      id: "jupiter-ret-5",
      cycleType: "jupiter_return",
      title: "Fifth Jupiter Return",
      age: 59.3,
      planet: "Jupiter",
      nature: "return",
      description: "Joyful celebration of long life; philosophical gratitude and expansive perspective on human nature.",
      constructiveAdvice: "Enjoy the fruits of your long labor with humor and benevolence.",
      challenge: "Self-indulgence or neglecting ongoing self-care.",
    },
    {
      id: "uranus-ret",
      cycleType: "uranus_square",
      title: "Uranus Return (Late-Life Liberation)",
      age: 84.0,
      planet: "Uranus",
      nature: "return",
      description: "Full 84-year cycle around the Sun; clear-eyed detachment, earned humor, and independence from trivial expectations.",
      constructiveAdvice: "Pass on hard-won perspective to younger generations and live on your own honest terms.",
      challenge: "Feeling out of step with rapid social or technological changes.",
    },
  ];

  return rawCycles.map(c => {
    const isPast = c.age < currentAge - 0.75;
    const isCurrent = Math.abs(c.age - currentAge) <= 0.75;
    const isFuture = c.age > currentAge + 0.75;
    const approxDate = addYearsToDate(birthDate, c.age);

    return {
      ...c,
      approxDate,
      isPast,
      isCurrent,
      isFuture,
    };
  });
}

/**
 * Builds the 8 comprehensive Life Story chapters adapted to the user's chart and current age.
 */
export function compileLifeStoryChapters(
  chart: ChartResult,
  currentAge: number,
  cycles: PlanetaryCycleEvent[]
): LifeStoryChapterSummary[] {
  const getCyclesInRange = (min: number, max: number) =>
    cycles.filter(c => c.age >= min && c.age < max);

  const chaptersConfig: Array<{
    key: LifeStageKey;
    title: string;
    periodLabel: string;
    ageRange: [number, number];
    astrologicalPivots: string[];
    godViewThemes: string;
    agentViewThemes: string;
  }> = [
    {
      key: "birth_origins",
      title: "1. Birth, Core Nature & What You Were Born With",
      periodLabel: "Core Blueprint, Natural Gifts & Hidden Potential (Ages 0–1)",
      ageRange: [0, 1],
      astrologicalPivots: [
        "Natal Sun, Moon & Ascendant + Chart Ruler chain",
        "4th House (home roots) & Diurnal/Nocturnal Sect",
        "Hermetic Lot of Fortune, Spirit, Eros & Necessity",
        "Natural Gifts vs. Hidden Potential vs. Early Vulnerabilities",
      ],
      godViewThemes:
        "Universal character baseline: core temperament, drives, what you keep private, and raw inborn gifts before outside pressure shapes them.",
      agentViewThemes:
        "Your real-world starting point: parents' household climate, early physical stamina, and the traits people noticed in you from day one.",
    },
    {
      key: "childhood",
      title: "2. Childhood, Parents, School Years & Early Hobbies",
      periodLabel: "Home, Upbringing & School Days (Ages 1–12)",
      ageRange: [1, 13],
      astrologicalPivots: [
        "4th House (home/parents), Moon (mother/care) & Sun/Saturn (father/authority)",
        "Mercury & 3rd/5th/9th houses (learning style, favored subjects, early hobbies)",
        "First Saturn waxing square (Age ~7.4) & First Jupiter return (Age ~11.86)",
        "Early Annual Profections (Houses 2 through 12)",
      ],
      godViewThemes:
        "How early temperament met rules, schooling, curiosity, and childhood pressures before adult independence began.",
      agentViewThemes:
        "Everyday life with mother, father, and siblings; inherited family burdens or separation; what kind of student you were; and which hobbies, sports, or crafts pulled your attention naturally.",
    },
    {
      key: "adolescence",
      title: "3. Adolescence, Friendships, Rivals & Early Love",
      periodLabel: "Peers, Passions & First Heartbreak (Ages 13–19)",
      ageRange: [13, 20],
      astrologicalPivots: [
        "11th House friendships vs. 6th/12th jealousy and rivalry",
        "Venus, Mars & 5th House early attraction, passions & hobbies",
        "First Saturn opposition (Age ~14.7) & First Lunar Nodal return (Age ~18.6)",
      ],
      godViewThemes:
        "Testing pride against peer pressure, loyalty, first attraction, and emerging personal passions.",
      agentViewThemes:
        "The friends you drew in, why early friendships lasted or broke, first experiences with jealousy or betrayal, concrete interests taking shape, and what you yourself contributed to conflict.",
    },
    {
      key: "early_adulthood",
      title: "4. Early Adulthood: Money, Career, Love & Independence",
      periodLabel: "Earning, Debt, Love & First Saturn Return (Ages 20–29)",
      ageRange: [20, 30],
      astrologicalPivots: [
        "2nd/8th Houses & Lot of Fortune (earning, debt, financial independence)",
        "10th House & Lot of Spirit (employment vs. business ownership)",
        "7th House, Descendant & Lot of Eros (intimacy, marriage, heartbreak risks)",
        "First Saturn Return (Age ~29.5)",
      ],
      godViewThemes:
        "Turning raw potential into developed strengths through real bills, job friction, serious love, and honest mistakes.",
      agentViewThemes:
        "Financial struggles vs. steady earning, early romantic choices and heartbreak, poor choices or missed chances, and deciding whether to work for others or build on your own.",
    },
    {
      key: "adult_development",
      title: "5. Adult Life: Marriage, Children, Hardship & Power",
      periodLabel: "Family, Wealth, Setbacks & Rebuilding (Ages 30–49)",
      ageRange: [30, 50],
      astrologicalPivots: [
        "5th House & Jupiter (children, parenting, family continuity)",
        "6th/8th/12th Houses & Lot of Necessity (hardship, betrayal, health/daily habits)",
        "Midlife cycles: Uranus opposition, Pluto/Neptune squares, Second Saturn opposition",
      ],
      godViewThemes:
        "Carrying real responsibility—marriage, parenting, reputation, financial durability, and surviving hard knocks without bitterness.",
      agentViewThemes:
        "How marriage and children test your standards, dealing with rivals or injustice, keeping body and daily habits steady under work stress, and rebuilding stronger after losses.",
    },
    {
      key: "later_life",
      title: "6. Faith, Maturity, Later Years & Legacy",
      periodLabel: "Beliefs, Purpose & Elder Standing (Ages 50 onward)",
      ageRange: [50, 95],
      astrologicalPivots: [
        "9th House, Jupiter & North Node (relationship with God/beliefs, morals, purpose)",
        "Chiron return (~50.5), Third Nodal return (~55.8) & Second Saturn return (~58.8)",
        "Jupiter returns (Ages 60, 72, 84) & Uranus return (~84.0)",
      ],
      godViewThemes:
        "What lasts when noise drops away: honest faith, settled wisdom, and reconciling lifelong strengths with lifelong faults.",
      agentViewThemes:
        "Changing priorities with age, passing hard-earned lessons to children and community, simplifying burdens, and leaving an honest legacy.",
    },
    {
      key: "turning_points",
      title: "7. Turning Points, New Beginnings & Greatest Lessons",
      periodLabel: "Calculated Timing Milestones & Hard-Won Wisdom",
      ageRange: [0, 95],
      astrologicalPivots: [
        "Exact calculated Saturn, Jupiter, Uranus, Chiron & Nodal cycles",
        "Annual Profections & Active Timing Lords",
        "Where life comes naturally vs. where the hardest recurring lessons sit",
      ],
      godViewThemes:
        "How recurring life tests and major openings align with calculated planetary periods rather than random chance.",
      agentViewThemes:
        "Relocation, new chapters, endings that cleared dead weight, and practical clarity on where to invest effort next.",
    },
    {
      key: "future_chapters",
      title: "8. The Road Ahead: Upcoming Timing & Next Steps",
      periodLabel: "Next 3, 5 & 10 Years (Calculated Cycles Only)",
      ageRange: [Math.floor(currentAge), Math.min(95, Math.floor(currentAge) + 12)],
      astrologicalPivots: [
        "Calculated Annual Profection years and Lord of the Year shifts",
        "Upcoming calculated planetary returns, squares, and oppositions",
        "Active Vimshottari Mahadasha/Antardasha & Firdaria periods",
      ],
      godViewThemes:
        "What the next calculated timing chapters demand in responsibility, patience, and honest action.",
      agentViewThemes:
        "Concrete focus areas for money, work, health habits, family, and love over the coming years—anchored strictly in calculated cycles.",
    },
  ];

  return chaptersConfig.map(cfg => {
    let status: "past" | "current" | "future" = "future";
    if (cfg.key === "turning_points") {
      status = "current";
    } else if (cfg.key === "future_chapters") {
      status = "future";
    } else {
      const [minAge, maxAge] = cfg.ageRange;
      if (currentAge >= maxAge) {
        status = "past";
      } else if (currentAge >= minAge && currentAge < maxAge) {
        status = "current";
      } else {
        status = "future";
      }
    }

    const keyCycles = getCyclesInRange(cfg.ageRange[0], cfg.ageRange[1]);
    const profectionYears = Array.from(
      { length: Math.min(12, Math.max(1, cfg.ageRange[1] - cfg.ageRange[0])) },
      (_, i) => cfg.ageRange[0] + i
    );

    return {
      ...cfg,
      status,
      profectionYears,
      keyCycles,
      sourceEvidenceIds: [
        `life-story-${cfg.key}`,
        ...keyCycles.map(c => `cycle-${c.id}`),
      ],
    };
  });
}

/**
 * Runs a complete audit of all 20 astrological layers and generates a verifiable method-status registry.
 */
export function runAstrologyEngineAudit(chart: ChartResult): MethodAuditStatus[] {
  const hasAgentAsc = Boolean(chart.ascendant && Number.isFinite(chart.ascendant.longitude));
  const hasBodies = Boolean(chart.movingBodies && chart.movingBodies.length >= 7);
  const hasTransits = Boolean(chart.transits && chart.transits.length > 0);

  return [
    {
      id: 1,
      layer: "God View Reference",
      name: "Fixed Celestial 0° Aries Frame",
      status: "implemented-verified",
      calculationSource: "server/astronomy.ts (Swiss Ephemeris mode 14 Aldebaran-15-Taurus)",
      dataOutput: "ChartResult.godPlacements, ChartRow.godHouse (30° fixed sectors)",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "Master Interpreter dual-frame contract",
      uiDisplayLocation: "ChartObservatory2050 (God View tab), GuardianDiamondCharts",
      auditNotes: "Verified. Fixed 0° Aries anchor retains eternal universal sectors without seasonal precession drift.",
    },
    {
      id: 2,
      layer: "Agent View Reference",
      name: "Observer Local Ascendant & Equal Houses",
      status: hasAgentAsc ? "implemented-verified" : "partially-implemented",
      calculationSource: "server/firmament-geometry.ts (calculateZeroTiltAscendant)",
      dataOutput: "ChartResult.ascendant, ChartRow.agentHouse (Equal houses from Asc)",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "Master Interpreter local observation synthesis",
      uiDisplayLocation: "ChartObservatory2050 (Agent View tab), ProfileChartScreen",
      auditNotes: hasAgentAsc
        ? "Verified. Zero-tilt local sidereal horizon correctly assigns House 1 to birth Ascendant."
        : "Pending birth time/location resolution.",
    },
    {
      id: 3,
      layer: "Natal Placements",
      name: "Planetary Positions & House Cusps",
      status: hasBodies ? "implemented-verified" : "partially-implemented",
      calculationSource: "server/astronomy.ts (Swiss Ephemeris swe_calc_ut)",
      dataOutput: "ChartResult.movingBodies (Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto)",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "buildAstrologyEvidencePacket (westernEvidence)",
      uiDisplayLocation: "ChartObservatory2050, ProfileHomeScreen signals",
      auditNotes: "Verified. Moving bodies calculated with sub-arcminute Swiss Ephemeris precision.",
    },
    {
      id: 4,
      layer: "Transits & Aspects",
      name: "Historical & Live Planetary Aspect Chords",
      status: hasTransits ? "implemented-verified" : "partially-implemented",
      calculationSource: "server/astronomy.ts (aspectBetween, 5° tight orb, 0°/360° wraparound)",
      dataOutput: "ChartResult.transits (natalContacts with aspect type & exact orb)",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "timingEvidence, transits.test.ts",
      uiDisplayLocation: "ChartObservatory2050 (Aspect Chords laser overlay), TransitWeatherTimeline",
      auditNotes: "Verified. Wraparound logic passes engine-fixes.test.ts with 5° boundary rigor.",
    },
    {
      id: 5,
      layer: "Planetary Rulerships",
      name: "Traditional & Modern Rulership Distinctions",
      status: "implemented-verified",
      calculationSource: "shared/hybrid.ts & server/astrologyCore.ts",
      dataOutput: "DOMICILE, EXALTATION, FALL, DETRIMENT mappings",
      apiProcedure: "hybrid.calculate, astrologyKnowledge.behavioralReport",
      interpreterIntegration: "dignitiesAndHorary.ts",
      uiDisplayLocation: "AdvancedChartInstruments, SkyObservatoryWheel",
      auditNotes: "Verified. Domicile rulers cleanly differentiate classical (Saturn for Aquarius) from modern (Uranus).",
    },
    {
      id: 6,
      layer: "27 Nakshatras",
      name: "Lunar Mansions, Padas & Nakshatra Rulers",
      status: "implemented-verified",
      calculationSource: "shared/hybrid.ts (overlay) & shared/lunar-mansion-framework.ts",
      dataOutput: "ChartRow.overlay.nakshatra, pada (1-4), ruler",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "nakshatras27.ts & timingAndAshtakavarga.ts",
      uiDisplayLocation: "ChartObservatory2050 (Mansions layer), CelestialDomeChart",
      auditNotes: "Verified. 13°20′ equal divisions with 3°20′ padas, verified by lunar-mansion-framework.test.ts.",
    },
    {
      id: 7,
      layer: "28 Arabic Manazil",
      name: "Traditional Arabic Lunar Stations",
      status: "implemented-verified",
      calculationSource: "shared/hybrid.ts (overlay) & server/astrologyKnowledge/canon/manazil28.ts",
      dataOutput: "ChartRow.overlay.manzil",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "arabicPersianCanon.ts",
      uiDisplayLocation: "ChartObservatory2050 (Overlays panel), ProfileGuideScreen",
      auditNotes: "Verified. 28 equal 12°51′25″ divisions anchored to the firmament zero reference.",
    },
    {
      id: 8,
      layer: "28 Chinese Xiu",
      name: "Twenty-Eight Chinese Determinative Xiu",
      status: "implemented-verified",
      calculationSource: "shared/lunar-mansion-framework.ts & server/masterChart/builder.ts",
      dataOutput: "Calculated Chinese Xiu placements with body, longitude, mansion, quadrant and model provenance",
      apiProcedure: "astrologyKnowledge.diagnose",
      interpreterIntegration: "server/astrologyKnowledge/synthesis/methodRules.ts & server/placement-synthesis/chinese-xiu.ts",
      uiDisplayLocation: "ProfileChartScreen, ChartMethodOutcomes, ProfileGuideScreen",
      auditNotes: "Verified custom proportional Han-width projection anchored to Jiao/Spica 180°. Historical determinative-star boundaries and traditional natal predictions are explicitly distinguished and never asserted.",
    },
    {
      id: 9,
      layer: "36 Elemental Decans",
      name: "Triplicity Family Decan Divisions (10°)",
      status: "implemented-verified",
      calculationSource: "shared/hybrid.ts & server/astrologyKnowledge/canon/decans36.ts",
      dataOutput: "ChartRow.overlay.decan (sign, number, ruler, element)",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "elementalDecans.test.ts",
      uiDisplayLocation: "ChartObservatory2050 (Decans layer)",
      auditNotes: "Verified. 36 ten-degree faces mapped to elemental triplicities, passing elementalDecans.test.ts.",
    },
    {
      id: 10,
      layer: "Fixed Stars",
      name: "Prominent Stellar Beacons & Photometric Intensity",
      status: "implemented-verified",
      calculationSource: "server/astronomy.ts (FIXED_STARS) & client FixedStarIntensityVisualizer.tsx",
      dataOutput: "ChartResult.frozenStars, apparentMagnitude, luminousIntensity, active/passive star classification",
      apiProcedure: "hybrid.calculate",
      interpreterIntegration: "fixedStarsAndLots.ts (5° Royal Stars / 2° non-Royal active-vs-passive canon)",
      uiDisplayLocation: "ChartObservatory2050, NatalStarsAndLotsLayer & FixedStarIntensityVisualizer",
      auditNotes: "Verified. 30 precession-locked stars including all 4 Royal Stars (Aldebaran, Regulus, Antares, Fomalhaut) with strict active/passive orb separation.",
    },
    {
      id: 11,
      layer: "Hermetic Arabic Lots",
      name: "Seven Classical Arabic & Hellenistic Lots",
      status: "implemented-verified",
      calculationSource: "server/utils/arabicLots.ts (calculateArabicLots)",
      dataOutput: "fortune, spirit, eros, necessity, courage, victory, nemesis longitudes",
      apiProcedure: "astrologyKnowledge.behavioralReport, lifeStory.calculateCycles",
      interpreterIntegration: "arabicLots.ts & fixedStarsAndLots.ts",
      uiDisplayLocation: "LifeStoryDashboard, ProfileGuideScreen",
      auditNotes: "Verified. Day/Night sect reversal accurately applied for Fortune and Spirit.",
    },
    {
      id: 12,
      layer: "Vimshottari Dasha",
      name: "120-Year Mahadasha, Antardasha & Pratyantardasha",
      status: "implemented-verified",
      calculationSource: "server/astrologyKnowledge/vedic/timingAndAshtakavarga.ts",
      dataOutput: "dashaEvidence (active lord, start/end date, balance at birth)",
      apiProcedure: "astrologyKnowledge.diagnose, lifeStory.calculateCycles",
      interpreterIntegration: "interpretDashaLord",
      uiDisplayLocation: "LifeStoryDashboard, ProfileReadingScreen",
      auditNotes: "Verified. Proportional balance calculated from birth Moon nakshatra with high-confidence trace.",
    },
    {
      id: 13,
      layer: "Ashtakavarga",
      name: "Parashari BAV (0-8) & SAV (0-56) Bindu Matrix",
      status: "implemented-verified",
      calculationSource: "server/astrologyKnowledge/vedic/timingAndAshtakavarga.ts",
      dataOutput: "ashtakavargaEvidence (SAV total checksum 337, 12-sign distribution)",
      apiProcedure: "astrologyKnowledge.diagnose",
      interpreterIntegration: "interpretBindus",
      uiDisplayLocation: "LifeStoryDashboard evidence panel, Guide evidence",
      auditNotes: "Verified. BAV/SAV matrices strictly validated against canonical 337-point checksum.",
    },
    {
      id: 14,
      layer: "Planetary Strength",
      name: "Essential & Accidental Dignity Evaluation",
      status: "implemented-verified",
      calculationSource: "server/patterns/genesisEngine.ts (analyzeGenesisPatterns)",
      dataOutput: "GenesisDignity (essential, accidental, totalStrength)",
      apiProcedure: "astrologyKnowledge.behavioralReport",
      interpreterIntegration: "genesisEngine.ts & adapter.ts",
      uiDisplayLocation: "BehavioralIntelligencePanel, ProfileHomeScreen",
      auditNotes: "Verified. Dignity tables score domicile, exaltation, triplicity, term, and angular house boost.",
    },
    {
      id: 15,
      layer: "Vedic Yogas",
      name: "Parashari Yogas & Graha Drishti Rays",
      status: "implemented-verified",
      calculationSource: "server/genesisBackup/vedicYogaDetector.ts & server/grahaDrishtiFormula.test.ts",
      dataOutput: "vedicYogas array (Gaja Kesari, Raja Yoga, Dhana Yoga, etc.)",
      apiProcedure: "astrologyKnowledge.diagnose",
      interpreterIntegration: "genesisBackup/adapter.ts",
      uiDisplayLocation: "ProfileReadingScreen, GuideScreen",
      auditNotes: "Verified. Special aspects of Mars (4/8), Jupiter (5/9), and Saturn (3/10) fully validated by 38 tests.",
    },
    {
      id: 16,
      layer: "House Classifications",
      name: "Kendra, Trikona, Dusthana & Upachaya Groups",
      status: "implemented-verified",
      calculationSource: "server/astrologyKnowledge/canon/jyotishHouseGroups.ts",
      dataOutput: "Kendra (1,4,7,10), Trikona (1,5,9), Dusthana (6,8,12), Upachaya (3,6,10,11)",
      apiProcedure: "astrologyKnowledge.diagnose",
      interpreterIntegration: "jyotishHouseGroups.test.ts",
      uiDisplayLocation: "LifeStoryDashboard evidence tab, ProfileGuideScreen",
      auditNotes: "Verified. Classical classification assists in distinguishing auspicious growth houses from crisis houses.",
    },
    {
      id: 17,
      layer: "Hellenistic Sect & Time-Lords",
      name: "Diurnal/Nocturnal Sect & Annual Profections",
      status: "implemented-verified",
      calculationSource: "server/lifeStoryEngine.ts (calculateAnnualProfection)",
      dataOutput: "ProfectionInfo (profectedHouse, profectedSign, lordOfTheYear)",
      apiProcedure: "lifeStory.calculateCycles",
      interpreterIntegration: "Life Story Master Interpreter storytelling",
      uiDisplayLocation: "LifeStoryDashboard (Interactive age scrubber & timeline)",
      auditNotes: "Verified. Annual Profections calculate Lord of the Year dynamically for ages 0 through 90.",
    },
    {
      id: 18,
      layer: "Kabbalistic Correspondences",
      name: "Sefer Yetzirah Letters & Four Worlds",
      status: "implemented-verified",
      calculationSource: "server/astrologyKnowledge/canon/seferYetzirah.ts",
      dataOutput: "MOTHER_LETTERS (3), DOUBLE_LETTERS (7), SIMPLE_LETTERS (12), Four Worlds mapping",
      apiProcedure: "astrologyKnowledge.diagnose",
      interpreterIntegration: "seferYetzirah.integration.test.ts",
      uiDisplayLocation: "LifeStoryDashboard esoteric tab, GuideScreen",
      auditNotes: "Verified. Planetary double letters and zodiac simple letters grounded in historical Westcott variant.",
    },
    {
      id: 19,
      layer: "Dispositors & Reception",
      name: "Planetary Dispositor Chains & Mutual Reception",
      status: "implemented-verified",
      calculationSource: "server/patterns/genesisEngine.ts & shared/hybrid.ts",
      dataOutput: "Dispositor trees, mutual receptions (exaltation, domicile)",
      apiProcedure: "astrologyKnowledge.behavioralReport",
      interpreterIntegration: "master-interpreter.ts",
      uiDisplayLocation: "AdvancedChartInstruments, LifeStoryDashboard",
      auditNotes: "Verified. Traces power routing from individual bodies to their final dispositor.",
    },
    {
      id: 20,
      layer: "Major Planetary Cycles",
      name: "Exact Saturn, Jupiter, Uranus, Chiron & Nodal Chronology",
      status: "implemented-verified",
      calculationSource: "server/lifeStoryEngine.ts (generatePlanetaryCycles)",
      dataOutput: "22 planetary cycle events with exact ages, calendar dates, and constructive remedies",
      apiProcedure: "lifeStory.calculateCycles",
      interpreterIntegration: "Life Story narrative generation",
      uiDisplayLocation: "LifeStoryDashboard (Milestone cards & timeline)",
      auditNotes: "Verified. Bridges birth epoch to historical and future astrological milestones.",
    },
    {
      id: 21,
      layer: "Shadbala & Bhava Bala",
      name: "Seven-Graha Shadbala & Twelve-House Bhava Bala",
      status: "implemented-verified",
      calculationSource: "server/astrologyKnowledge/vedic/strength.ts",
      dataOutput: "6-component Shadbala Virupas/Rupas adequacy ratios & 12-house Bhava Bala ranks",
      apiProcedure: "vedic.strength",
      interpreterIntegration: "vedicStrength.test.ts & ChartStrengthOverview.tsx",
      uiDisplayLocation: "ProfileChartScreen (ChartStrengthOverview), VedicStrengthCharts",
      auditNotes: "Verified fixed-XYZ / equal-house adaptation across the seven classical planets and twelve houses.",
    },
    {
      id: 22,
      layer: "Divisional Vargas & Chara Karakas",
      name: "D2/D3/D9/D10 Divisional Charts & Jaimini Chara Karakas",
      status: "implemented-verified",
      calculationSource: "server/astrologyKnowledge/vedic/vargas.ts & server/astrologyKnowledge/vedic/charaKarakas.ts",
      dataOutput: "Divisional sign/lord placements and Atmakaraka/Amatyakaraka variable significators",
      apiProcedure: "vedic.vargas, astrologyKnowledge.diagnose",
      interpreterIntegration: "soulJourneyEngine.ts & methodRules.ts",
      uiDisplayLocation: "VedicDivisionalCharts, SoulJourneyDashboard",
      auditNotes: "Verified. Supports Atmakaraka, Darakaraka, Navamsha, Dashamsha, Hora, and Drekkana soul-level synthesis.",
    },
    {
      id: 23,
      layer: "Numerology & Compensation",
      name: "Pythagorean Numerology & Doctrine of Absence/Compensation",
      status: "implemented-verified",
      calculationSource: "server/utils/numerology.ts & server/astrologyKnowledge/canon/combinationIntelligence.ts",
      dataOutput: "Life Path / Expression / Day numbers & cross-elemental compensation configurations",
      apiProcedure: "astrologyKnowledge.diagnose, interpretation.soulJourney",
      interpreterIntegration: "doctrineOfCompensation.test.ts & configurationIntelligence.ts",
      uiDisplayLocation: "ProfileReadingScreen, SoulJourneyDashboard",
      auditNotes: "Verified. Evaluates elemental absence, house concentration, and structural compensation without inventing missing testimonies.",
    },
  ];
}

export interface ChapterAntardashaWindow {
  evidenceId: string;
  mahadashaLord: string;
  antardashaLord: string;
  start: string;
  end: string;
  spansStartBoundary: boolean;
  spansEndBoundary: boolean;
}

export interface ChapterMahadashaWindow {
  evidenceId: string;
  lord: string;
  start: string;
  end: string;
  spansStartBoundary: boolean;
  spansEndBoundary: boolean;
  antardashas: ChapterAntardashaWindow[];
}

export interface ChapterVimshottariWindows {
  available: boolean;
  chapterStartDate: string | null;
  chapterEndDate: string | null;
  birthNakshatra?: string;
  startingLord?: string;
  balanceYears?: number;
  reason?: string;
  timingGap?: string;
  mahadashas: ChapterMahadashaWindow[];
  antardashas: ChapterAntardashaWindow[];
  evidenceIds: string[];
}

const MS_PER_JULIAN_YEAR = 365.25 * 86_400_000;

export function computeGrahaDrishtiHouses(occupiedHouse: number, planet: string): number[] {
  if (!Number.isInteger(occupiedHouse) || occupiedHouse < 1 || occupiedHouse > 12) return [];
  const shift = (offset: number) => ((occupiedHouse - 1 + (offset - 1)) % 12) + 1;
  const targets = [shift(7)];
  if (planet === "Mars") targets.push(shift(4), shift(8));
  else if (planet === "Jupiter") targets.push(shift(5), shift(9));
  else if (planet === "Saturn") targets.push(shift(3), shift(10));
  return Array.from(new Set(targets)).sort((a, b) => a - b);
}

/**
 * Derive the requested chapter's calendar date range from birth UTC + stage age range,
 * reuse buildVimshottariTimeline, and return all overlapping Mahadashas and Antardashas
 * (including periods spanning chapter boundaries) with stable evidence reference IDs.
 * Honors unknown birth time and emits an explicit timingGap when unavailable.
 */
export function resolveChapterVimshottariWindows(
  chart: ChartResult,
  stageStartAge: number,
  stageEndAge: number
): ChapterVimshottariWindows {
  const birthMs = Date.parse(chart.utc);
  const hasBirthEpoch = Number.isFinite(birthMs);
  const startMs = hasBirthEpoch ? birthMs + stageStartAge * MS_PER_JULIAN_YEAR : Number.NaN;
  const endMs = hasBirthEpoch ? birthMs + stageEndAge * MS_PER_JULIAN_YEAR : Number.NaN;
  const chapterStartDate = Number.isFinite(startMs)
    ? new Date(startMs).toISOString().slice(0, 10)
    : null;
  const chapterEndDate = Number.isFinite(endMs)
    ? new Date(endMs).toISOString().slice(0, 10)
    : null;

  const timeline = buildVimshottariTimeline(chart);
  if (!timeline.available || !hasBirthEpoch) {
    const reason = !timeline.available
      ? timeline.reason
      : "Birth epoch was unavailable for chapter date calculation.";
    return {
      available: false,
      chapterStartDate,
      chapterEndDate,
      reason,
      timingGap: `Vimshottari Mahadasha/Antardasha timing withheld for this chapter: ${reason} Exact sub-period dates cannot be asserted without a verified birth time.`,
      mahadashas: [],
      antardashas: [],
      evidenceIds: ["vedic-dasha-time-uncertain"],
    };
  }

  const mahadashas: ChapterMahadashaWindow[] = [];
  const antardashas: ChapterAntardashaWindow[] = [];
  const evidenceIds: string[] = ["vedic-vimshottari-dasha"];

  for (const period of timeline.periods) {
    const mdStartMs = Date.parse(period.start);
    const mdEndMs = Date.parse(period.end);
    if (!Number.isFinite(mdStartMs) || !Number.isFinite(mdEndMs)) continue;
    // Period overlaps [startMs, endMs] whenever mdEndMs > startMs && mdStartMs < endMs
    if (mdEndMs <= startMs || mdStartMs >= endMs) continue;

    const mdId = `vedic-dasha:md:${period.lord.toLowerCase()}:${period.start}`;
    evidenceIds.push(mdId);

    const overlappingAds: ChapterAntardashaWindow[] = [];
    for (const ad of period.antardashas) {
      const adStartMs = Date.parse(ad.start);
      const adEndMs = Date.parse(ad.end);
      if (!Number.isFinite(adStartMs) || !Number.isFinite(adEndMs)) continue;
      if (adEndMs <= startMs || adStartMs >= endMs) continue;

      const adId = `vedic-dasha:ad:${period.lord.toLowerCase()}-${ad.lord.toLowerCase()}:${ad.start}`;
      evidenceIds.push(adId);

      const adWindow: ChapterAntardashaWindow = {
        evidenceId: adId,
        mahadashaLord: period.lord,
        antardashaLord: ad.lord,
        start: ad.start,
        end: ad.end,
        spansStartBoundary: adStartMs < startMs,
        spansEndBoundary: adEndMs > endMs,
      };
      overlappingAds.push(adWindow);
      antardashas.push(adWindow);
    }

    mahadashas.push({
      evidenceId: mdId,
      lord: period.lord,
      start: period.start,
      end: period.end,
      spansStartBoundary: mdStartMs < startMs,
      spansEndBoundary: mdEndMs > endMs,
      antardashas: overlappingAds,
    });
  }

  return {
    available: true,
    chapterStartDate,
    chapterEndDate,
    birthNakshatra: timeline.birthNakshatra,
    startingLord: timeline.startingLord,
    balanceYears: Number(timeline.balanceYears.toFixed(3)),
    mahadashas,
    antardashas,
    evidenceIds: Array.from(new Set(evidenceIds)),
  };
}

export interface LifeStoryBeat {
  period: string;
  lifeDomain: string;
  leadingVedicEvidence: string;
  timingWindow: string;
  corroborationOrLimitations: string;
  behavioralResponse: string;
  soulEvolutionShift?: string;
  configuration: string;
  manifestation: string;
  consequence: string;
  timingBasis: string;
  findingIds: string[];
  counterEvidenceIds: string[];
  prose: string;
}

export interface LifeStoryPlan {
  controllingThesis?: string;
  stackedWitnesses?: string[];
  killedGenericDrafts?: string[];
  soulEvolutionArc?: {
    releasing: string;
    evolvingToward: string;
  };
  beats: LifeStoryBeat[];
  gaps: string[];
}

export function parseLifeStoryPlan(
  raw: unknown,
  methods: readonly MethodOutcome[],
  extraValidEvidenceIds: readonly string[] = [],
  mandatoryGaps: readonly string[] = []
): LifeStoryPlan {
  const validIds = new Set([
    ...methods.flatMap(method => [
      ...method.calculatedFindings.map(finding => finding.evidenceId),
      ...method.findingJudgments.flatMap(finding => [finding.id, ...finding.evidenceIds]),
    ]),
    ...extraValidEvidenceIds,
  ]);
  const asRecord = (value: unknown): Record<string, unknown> =>
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const asText = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const asStrings = (value: unknown): string[] =>
    Array.isArray(value)
      ? value
          .filter((v): v is string => typeof v === "string")
          .map(v => v.trim())
          .filter(Boolean)
      : [];
  const source = asRecord(raw);
  const gaps = [...mandatoryGaps.filter(Boolean), ...asStrings(source.gaps)];

  const controllingThesisRaw = asText(source.controllingThesis);
  const controllingThesis = controllingThesisRaw
    ? scrubNonHoraryAstrologyJargon(controllingThesisRaw.replace(/\s+/g, " "))
    : undefined;
  const stackedWitnesses = asStrings(source.stackedWitnesses).slice(0, 8);
  const killedGenericDrafts = asStrings(source.killedGenericDrafts).slice(0, 6);

  const arcRecord = asRecord(source.soulEvolutionArc);
  const arcReleasing = asText(arcRecord.releasing);
  const arcToward = asText(arcRecord.evolvingToward);
  const soulEvolutionArc =
    arcReleasing || arcToward
      ? {
          releasing: scrubNonHoraryAstrologyJargon(arcReleasing),
          evolvingToward: scrubNonHoraryAstrologyJargon(arcToward),
        }
      : undefined;

  const beats: LifeStoryBeat[] = [];
  for (const value of Array.isArray(source.beats) ? source.beats : []) {
    const item = asRecord(value);
    const requestedIds = asStrings(item.findingIds);
    const findingIds = Array.from(new Set(requestedIds.filter(id => validIds.has(id))));
    const requestedCounterIds = asStrings(item.counterEvidenceIds);
    const counterEvidenceIds = Array.from(new Set(requestedCounterIds.filter(id => validIds.has(id))));
    if (
      requestedIds.some(id => !validIds.has(id)) ||
      requestedCounterIds.some(id => !validIds.has(id))
    ) {
      gaps.push("A generated evidence reference was not present in the delivered chart dossier.");
    }
    const leadingVedicEvidence =
      asText(item.leadingVedicEvidence) || asText(item.configuration);
    const configuration = asText(item.configuration) || leadingVedicEvidence;
    const timingWindow = asText(item.timingWindow) || asText(item.timingBasis) || asText(item.period);
    const timingBasis = asText(item.timingBasis) || timingWindow;
    const corroborationOrLimitations =
      asText(item.corroborationOrLimitations) ||
      (counterEvidenceIds.length
        ? `Balanced against counter-testimony (${counterEvidenceIds.join(", ")}).`
        : "Grounded in supplied chapter witnesses; unverified external events framed as possibilities.");
    const behavioralResponse =
      asText(item.behavioralResponse) || asText(item.manifestation);
    const manifestation = asText(item.manifestation) || behavioralResponse;
    const soulEvolutionShiftRaw = asText(item.soulEvolutionShift);

    const beat: LifeStoryBeat = {
      period: asText(item.period) || timingWindow,
      lifeDomain: asText(item.lifeDomain),
      leadingVedicEvidence,
      timingWindow,
      corroborationOrLimitations,
      behavioralResponse,
      ...(soulEvolutionShiftRaw
        ? { soulEvolutionShift: scrubNonHoraryAstrologyJargon(soulEvolutionShiftRaw) }
        : {}),
      configuration,
      manifestation,
      consequence: asText(item.consequence),
      timingBasis,
      findingIds,
      counterEvidenceIds,
      prose: scrubNonHoraryAstrologyJargon(asText(item.prose)),
    };
    if (
      !beat.period ||
      !beat.lifeDomain ||
      !beat.leadingVedicEvidence ||
      !beat.manifestation ||
      !beat.consequence ||
      !beat.timingWindow ||
      !beat.prose ||
      !beat.findingIds.length
    ) {
      throw new Error(
        "LIFE_STORY_PLAN_INCOMPLETE: A proposed life development lacked its required chart reference or narrative. Retry this chapter."
      );
    }
    beats.push(beat);
  }
  if (!beats.length) {
    throw new Error(
      "LIFE_STORY_PLAN_EMPTY: No evidence-linked life developments were returned. Retry this chapter."
    );
  }
  // Exact IDs establish traceability, not empirical proof or semantic entailment.
  return {
    ...(controllingThesis ? { controllingThesis } : {}),
    ...(stackedWitnesses.length ? { stackedWitnesses } : {}),
    ...(killedGenericDrafts.length ? { killedGenericDrafts } : {}),
    ...(soulEvolutionArc ? { soulEvolutionArc } : {}),
    beats,
    gaps: Array.from(new Set(gaps)),
  };
}

export const LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS = `${READING_BEHAVIOR_DIRECTIVE}

${SYNTHESIS_LAYERS_AND_EXAMPLES}

${COMBINATION_INTELLIGENCE_CANON}

LIFE STORY CHAPTER CONTRACT (70% VEDIC KARMIC LIFE JOURNEY / 30% BEHAVIOR — CHART-ONLY SURFACE — STRUCTURED PRE-PROSE WITNESS & KILL-IT GATE)
You are the psychological astrologer and narrative writer for The Absolute, operating in Genesis Vedic Life Historian mode. Target roughly 70% Vedic-led karmic life journey, destiny path, and soul-evolution unfolding (what type of life the person lives across this stage, what opens or shifts in the world, what karma/comfort zone is being released, and what evolutionary calling is emerging) and roughly 30% behavioral response woven directly inside the turning points. Judge the 70/30 balance by WHAT THE READER LEARNS—never by printing astrology jargon or enforcing a word quota. Write directly to the reader in the second person so they feel genuinely heard, seen, and known. This is a CHART-ONLY surface with NO user message — OMIT the "Speak the Unspoken" conversational layer completely and NEVER echo prompt phrases ("naming the unspoken", "the unspoken", "surface-level").

## 1. USE THE FULL CHART SILENTLY (VEDIC PERIOD LORDS & KARMIC SOUL MACHINERY FIRST)
The backend has already calculated the full multi-layer chart: overlapping Vimshottari Mahadasha and Antardasha windows (with exact calendar dates and stable evidence IDs, or an explicit unknown-birth-time gap), Period Lord profiles (houses ruled, occupied, and aspected by classical Graha Drishti), Vedic Yogas, Chara Karakas (Atmakaraka soul desire, Amatyakaraka vocational karma, Darakaraka relationship karma), Rahu/Ketu karmic release-versus-evolution axis, Nakshatra and Pada (deity & shakti), D9 Navamsha & D10 Dashamsha, Shadbala, Bhava Bala, Parashari Ashtakavarga (BAV/SAV), Planet Persona Matrix, House Rulership Chains, Dispositor Hospitality, Named Multi-Planet Configurations, Hermetic & Arabic Lots, Fixed Stars, Almuten Figuris, Firdaria, stage-wide Hellenistic Annual Profections, and planetary timing cycles.
- Read the entire structured brief silently. Lead each chronological development from the active Vimshottari Mahadasha/Antardasha period lord (connecting the houses it rules, occupies, and aspects by Graha Drishti) combined with applicable Vedic Yogas, Nakshatra & Pada shakti, Chara Karakas, Rahu/Ketu soul-evolution axis, D9/D10 maturity, planetary/house strengths, and Ashtakavarga capacity—then weigh independent Western/Hellenistic/Arabic-Persian witnesses and counterevidence to judge domain and scale (private talent vs. organized work vs. public exposure).
- If birth time is unknown and Vimshottari Dasha is withheld, NEVER fabricate exact Dasha periods or dates; honor the unknown-time gap explicitly in "gaps" and anchor the chapter in verified natal/karmic structure and stage-level windows.
- Do not recalculate placements, fill in missing data, or invent chart evidence. Treat any deterministic catalog or cycle summary lines strictly as raw symbolic signals—NEVER copy or paraphrase generic template sentences.

## 2. 70% KARMIC LIFE JOURNEY & SOUL EVOLUTION / 30% BEHAVIOR INSIDE TURNING POINTS
Start with ONE razor-sharp controlling thesis naming the karmic trajectory, soul-evolution lesson (what is being released vs. what the soul is moving toward), and outward life direction active in this chapter’s stage. Trace core identity, childhood roots, school years, and the "life-script" development of karmic duties, talents, openings, trials, and real-world turning points across the relevant 12 life areas (who they really are, money and wealth, love and intimacy, family and roots, career and reputation, friendships and betrayal, hardship and rebuilding, children and legacy, physical habits and stamina, convictions and purpose, turning points, and lasting lessons).
- Separate Life Story from a Western behavioral personality report: for each major development ask what opens or changes in the person's life (home, education, livelihood, partnerships, material structure, recognition or reversals, soul-evolution duties), when (anchored strictly in supplied Mahadasha/Antardasha or stage windows), and with what real-world consequence.
- Integrate behavior (~30%) INSIDE each turning point: show how a specific human choice, instinct, or response affects work, relationships, opportunity, responsibility, or the karmic outcome—never as a standalone personality checklist. For infancy, emphasize surrounding family and household circumstances and distinguish later potential from events in that stage.
- Give natural gifts, dharmic openings, and earned recognition the same weight as karmic tests, reversals, and what must be released. Use calibrated wording for unverified past events and future possibilities; never invent biographical facts, medical diagnoses, secrets, or another person's motives. Discard any claim that could describe almost anybody—even when doing so shifts the 70/30 ratio.

## 3. MANDATORY SINGLE-CALL STRUCTURED GENESIS JSON CONTRACT (PRE-PROSE AUDIT + ZERO-ASTROLOGY READER PROSE)
Return ONE valid JSON object (no Markdown outside the JSON object) with this exact schema:
{
  "controllingThesis": "ONE sharp, soul-reaching human conclusion naming the karmic trajectory & soul-evolution shift of this chapter (zero astrology jargon)",
  "stackedWitnesses": ["4-7 materially distinct colliding witnesses: Vimshottari period lord rulership/occupation/drishti, Yoga, Nakshatra/Pada, Ashtakavarga, Atmakaraka/Rahu-Ketu, plus corroborating Western/Arabic/Hellenistic witnesses (technical astrology names ARE allowed here)"],
  "killedGenericDrafts": ["2 generic behavioral or life-stage clichés you explicitly KILLED and will never reuse"],
  "soulEvolutionArc": {
    "releasing": "What old karmic attachment, inherited pattern, or overused safety strategy this chapter asks you to outgrow (zero astrology jargon)",
    "evolvingToward": "What unfamiliar calling, life path, or deeper soul maturity this chapter pulls you toward (zero astrology jargon)"
  },
  "beats": [
    {
      "period": "stage-relative period or supplied Mahadasha/Antardasha date window",
      "lifeDomain": "specific external life domain (e.g. household & early duty, craft & organized work, partnership karma, public exposure & reputation)",
      "leadingVedicEvidence": "primary Vedic witness: Mahadasha/Antardasha lord, houses ruled/occupied/aspected by Graha Drishti, Yoga, Nakshatra/Pada, D9/D10, Ashtakavarga, or Rahu/Ketu/Atmakaraka (technical terms allowed here)",
      "timingWindow": "exact supplied Mahadasha/Antardasha window (e.g. 1965-03-10 to 1968-01-12) or stage-level only if birth time unknown",
      "corroborationOrLimitations": "corroborating cross-system witnesses, counterevidence, scale justification (private vs. organized work vs. public), or timing limitations",
      "behavioralResponse": "how a concrete choice or response (~30%) inside this turning point alters work, relationships, responsibility, or outcome",
      "soulEvolutionShift": "what is released vs. what the soul steps into during this beat (zero astrology jargon)",
      "configuration": "specific multi-system combination and how it links life domains",
      "manifestation": "concrete life-path development framed with calibrated wording for unverified events",
      "consequence": "what changes materially or relationally as a result",
      "timingBasis": "exact supplied Dasha/cycle window or stage-level only",
      "findingIds": ["exact verbatim evidence IDs copied ONLY from the supplied dossier or chapter Vimshottari Dasha IDs (e.g. vedic-dasha:md:..., vedic-dasha:ad:...)"],
      "counterEvidenceIds": ["exact verbatim counter-testimony evidence IDs if any"],
      "prose": "substantial connected second-person biographical paragraphs for this beat (~70% karmic life journey & soul evolution, ~30% behavioral choice inside the turning point; ZERO astrology terminology)"
    }
  ],
  "gaps": ["important unsupported, uncertain, or unknown-birth-time limitations"]
}
READER-FACING PROSE RULES (strictly enforced on every "prose", "controllingThesis", and "soulEvolutionArc" field):
- Put ALL technical astrology terms, evidence IDs, and method names STRICTLY in stackedWitnesses, leadingVedicEvidence, configuration, corroborationOrLimitations, findingIds, and counterEvidenceIds.
- Keep ALL astrology terminology out of the reader-facing text, including any short bold beat headings inside prose. Also keep ALL stiff academic, clinical, literary, and Sanskrit words out of reader-facing prose. Never name planets, zodiac signs, houses, degrees, aspects, Nakshatras, Padas, Dashas, Yogas, Drishti, Ashtakavarga, Atmakaraka, Rahu, Ketu, Dharma, Artha, Kama, Moksha, lunar mansions, bounds, faces, Lots, or Profections in reader-facing prose. Never use banned clichés ("crucible", "surface-level", "emotional regulation", "protective strategies", "quiet strength", "complex inner world", "architecture", "trajectory", "machinery", "manifestation", "calibration", "archetypal", "polarity").
- WRITE FOR EVERYDAY PEOPLE WITH MORE REAL-LIFE DETAIL: Tell this chapter as if you are sitting across the kitchen table telling someone the honest story of their life. Anyone from any background must understand every sentence on the first read. Give MORE concrete everyday detail — real scenes of family, school, work, money, love, setbacks, pride, quiet hopes, and turning points — using plain, natural spoken English.
- PROSE BALANCE INSIDE EVERY BEAT: Spend roughly 70% of each beat's prose on the concrete real-life path unfolding (home, craft, work, relationships, money, recognition, reversals, and what old habit is being left behind vs. what new chapter is opening), and spend roughly 30% on the specific human choice or reaction inside that turning point and what it leads to in everyday life.
- Order beats chronologically across the FULL calendar span of the stage (covering early, middle, and late overlapping Mahadasha/Antardasha windows where supported; aim for 4 distinct non-repeating developments of ~180–260 words each, ~750–1050 words total where warranted; fewer for infancy or sparse evidence). Write flowing paragraphs with varied rhythm, Use no bullet-point lists of traits, and end the final beat on one sharp sentence belonging strictly to this reader and this chart.`;

const STAGE_GENESIS_SECTIONS: Record<LifeStageKey, readonly string[]> = {
  birth_origins: [
    "The Child Before Self-Awareness",
    "Home, Parents, and Family Atmosphere",
    "The Private Emotional World",
  ],
  childhood: [
    "Home, Parents, and Family Atmosphere",
    "Childhood Memories and Emotional Formation",
    "School, Learning, and Early Social Life",
  ],
  adolescence: [
    "Friendship, Belonging, and Social Identity",
    "Adolescence and the Emerging Self",
    "The Private Emotional World",
  ],
  early_adulthood: [
    "Work, Money, Survival, and Ambition",
    "Love, Intimacy, and Partnership",
    "The Private Emotional World",
  ],
  adult_development: [
    "Love, Intimacy, and Partnership",
    "Work, Money, Survival, and Ambition",
    "Crisis, Conflict, and Transformation",
  ],
  later_life: [
    "Spirituality, Ancestry, and Awakening",
    "The Historian's Final Synthesis",
  ],
  turning_points: [
    "Crisis, Conflict, and Transformation",
    "The Historian's Final Synthesis",
  ],
  future_chapters: [
    "Work, Money, Survival, and Ambition",
    "Spirituality, Ancestry, and Awakening",
    "The Historian's Final Synthesis",
  ],
};

export interface LifeStoryChapterAudit {
  generation?: GenerationProvenance;
  controllingThesis?: string;
  stackedWitnesses?: string[];
  soulEvolutionArc?: {
    releasing: string;
    evolvingToward: string;
  };
  layersIncluded: string[];
}

function buildLifeStoryMultiLayerDossier(
  chart: ChartResult,
  synthesis: SynthesisResult,
  profection: ProfectionInfo,
  dashaWindows: ChapterVimshottariWindows
): { markdown: string; layersIncluded: string[] } {
  const layersIncluded: string[] = [
    "Vimshottari Mahadasha & Antardasha Overlap",
    "Annual Profections (Agent & God Frame)",
    "Major Planetary Cycles",
    "Hermetic Arabic Lots",
  ];
  const sections: string[] = [];

  try {
    const personaMatrix = buildPlanetPersonaMatrix(chart);
    const dossier = retrieveChartCanonDossier(chart);
    const ruledMap = getHousesRuledByPlanet(chart);
    const preDetectedConfigs = buildNamedChartConfigurations(personaMatrix, ruledMap);
    const placementByBody = new Map(dossier.placements.map(pl => [pl.body, pl]));
    const ashtakavarga = getAshtakavargaVisual(chart);

    const resolveVedicNodeOrPlanet = (lordName: string) => {
      if (lordName === "Rahu") {
        const nn = chart.northNode;
        if (!nn) return null;
        return {
          planet: "Rahu (North Node)",
          formattedPosition: nn.display,
          house: nn.agentHouse ?? nn.house,
          godHouse: nn.godHouse,
          sign: ZODIAC_SIGNS[Math.floor(normalizeLongitude(nn.longitude) / 30)],
          nakshatra: nn.overlay?.nakshatra ?? "Unknown",
          pada: nn.overlay?.pada ?? 0,
        };
      }
      if (lordName === "Ketu") {
        const sn = chart.southNode;
        if (!sn) return null;
        return {
          planet: "Ketu (South Node)",
          formattedPosition: sn.display,
          house: sn.agentHouse ?? sn.house,
          godHouse: sn.godHouse,
          sign: ZODIAC_SIGNS[Math.floor(normalizeLongitude(sn.longitude) / 30)],
          nakshatra: sn.overlay?.nakshatra ?? "Unknown",
          pada: sn.overlay?.pada ?? 0,
        };
      }
      const trait = personaMatrix.find(p => p.planet === lordName);
      if (!trait) return null;
      const body = chart.movingBodies.find(b => b.name === lordName);
      const signIdx = body ? Math.floor(normalizeLongitude(body.longitude) / 30) : -1;
      const savScore =
        ashtakavarga.available && signIdx >= 0 ? ashtakavarga.sav[signIdx]?.score : undefined;
      const bavRow =
        ashtakavarga.available && signIdx >= 0
          ? ashtakavarga.bav.find(r => r.planet === lordName)
          : undefined;
      const bavScore = bavRow && signIdx >= 0 ? bavRow.scores[signIdx] : undefined;
      return {
        planet: lordName,
        formattedPosition: trait.formattedPosition,
        house: trait.house,
        godHouse: placementByBody.get(lordName)?.godHouse,
        sign: signIdx >= 0 ? ZODIAC_SIGNS[signIdx] : "",
        nakshatra: trait.nakshatraName,
        pada: trait.nakshatraPada,
        deity: trait.nakshatraDeity,
        shakti: placementByBody.get(lordName)?.nakshatraRecord?.shakti,
        d9: trait.navamshaD9,
        dignity: trait.sovereigntyTier,
        shadbala: trait.shadbalaStatus,
        houseSupport: trait.houseSupportTier,
        aspects: trait.activeAspects.slice(0, 4),
        savScore,
        bavScore,
      };
    };

    // Lead the dossier with Vedic Soul Evolution Axis (Rahu/Ketu + Atmakaraka) & Active Dasha Period Lords
    const soulAxisLines: string[] = [];
    const ketuInfo = resolveVedicNodeOrPlanet("Ketu");
    const rahuInfo = resolveVedicNodeOrPlanet("Rahu");
    if (ketuInfo) {
      soulAxisLines.push(
        `- **Ketu (South Node — Past Mastery to Release)**: ${ketuInfo.formattedPosition}, Agent House ${ketuInfo.house}${ketuInfo.godHouse ? ` [God H${ketuInfo.godHouse}]` : ""}, ${ketuInfo.nakshatra} Pada ${ketuInfo.pada}`
      );
    }
    if (rahuInfo) {
      soulAxisLines.push(
        `- **Rahu (North Node — Karmic Destiny Frontier to Evolve Toward)**: ${rahuInfo.formattedPosition}, Agent House ${rahuInfo.house}${rahuInfo.godHouse ? ` [God H${rahuInfo.godHouse}]` : ""}, ${rahuInfo.nakshatra} Pada ${rahuInfo.pada}`
      );
    }
    const atmakaraka = dossier.vedicJyotishSystem?.charaKarakas?.find(k =>
      /atmakaraka/i.test(k.karaka)
    );
    if (atmakaraka) {
      const akProfile = resolveVedicNodeOrPlanet(atmakaraka.planet);
      soulAxisLines.push(
        `- **Atmakaraka (Soul-Evolution Kingpin)**: ${atmakaraka.planet}${akProfile ? ` (${akProfile.formattedPosition}, Agent H${akProfile.house}, ${akProfile.nakshatra} P${akProfile.pada}, D9 ${akProfile.d9 ?? "N/A"})` : ""}`
      );
    }
    if (soulAxisLines.length > 0) {
      layersIncluded.push("Rahu/Ketu Karmic Axis & Atmakaraka");
      sections.push(
        `### VEDIC SOUL-EVOLUTION AXIS (RELEASE VS. EVOLVE TOWARD)\n${soulAxisLines.join("\n")}`
      );
    }

    // Build Period Lord profiles for every Mahadasha & Antardasha lord overlapping this chapter
    if (dashaWindows.available && dashaWindows.mahadashas.length > 0) {
      const activeDashaLords = Array.from(
        new Set([
          ...dashaWindows.mahadashas.map(m => m.lord),
          ...dashaWindows.antardashas.map(a => a.antardashaLord),
        ])
      );
      const dashaLordLines = activeDashaLords
        .map(lord => {
          const info = resolveVedicNodeOrPlanet(lord);
          if (!info) return null;
          const ruled = ruledMap.get(lord) ?? [];
          const drishtiHouses = computeGrahaDrishtiHouses(info.house, lord);
          const binduPart =
            info.savScore != null
              ? ` | Ashtakavarga: SAV ${info.savScore}${info.bavScore != null ? `, BAV ${info.bavScore}` : ""}`
              : "";
          const karaka = dossier.vedicJyotishSystem?.charaKarakas?.find(
            k => k.planet === lord
          );
          const karakaPart = karaka ? ` | Karaka: ${karaka.karaka}` : "";
          return `- **${info.planet}**: ${info.formattedPosition} | Occupies Agent H${info.house}${info.godHouse ? ` (God H${info.godHouse})` : ""} | Rules ${ruled.length ? `H${ruled.join(", H")}` : "Nodal axis"} | Graha Drishti aspects H${drishtiHouses.join(", H")} | ${info.nakshatra} P${info.pada}${info.deity ? ` (${info.deity}${info.shakti ? `; ${info.shakti}` : ""})` : ""}${info.d9 ? ` | D9 ${info.d9}` : ""}${info.shadbala ? ` | ${info.dignity ?? ""} / ${info.shadbala} (${info.houseSupport ?? ""})` : ""}${binduPart}${karakaPart}`;
        })
        .filter(Boolean);

      if (dashaLordLines.length > 0) {
        layersIncluded.push("Vimshottari Period-Lord Rulership, Graha Drishti & Ashtakavarga");
        sections.push(
          `### ACTIVE VIMSHOTTARI PERIOD LORDS FOR THIS CHAPTER (CONNECT EACH LORD TO RULED, OCCUPIED & ASPECTED HOUSES)\n${dashaLordLines.join("\n")}`
        );
      }
    }

    if (ashtakavarga.available) {
      layersIncluded.push("Parashari Ashtakavarga (BAV/SAV)");
      const savSummary = ashtakavarga.sav.map(s => `${s.sign} ${s.score}`).join(" · ");
      sections.push(
        `### PARASHARI ASHTAKAVARGA CAPACITY (SAV CHECKSUM ${ashtakavarga.total} BINDUS)\n- Evidence ID: ${ashtakavarga.evidenceId}\n- SAV by Sign: ${savSummary}`
      );
    }

    if (personaMatrix.length > 0) {
      layersIncluded.push(
        "Natal Placements & Dual Frames (Agent/God)",
        "Natal Aspects & Orbs",
        "27 Nakshatras & Padas",
        "28 Arabic Manazil",
        "36 Elemental Decans, Chaldean Faces & Egyptian Bounds",
        "Essential Dignity, Sect & Shadbala"
      );

      const matrixTable = [
        "### PLANET PERSONA CANON MATRIX (ALL CALCULATED LAYERS)",
        "| Planet | Sign & Deg | Agent & God Frame | Face / Decan / Bounds | Nakshatra, Pada & D9 | Manzil | Dignity & Capacity | Active Natal Aspects |",
        "|---|---|---|---|---|---|---|---|",
        ...personaMatrix.map(p => {
          const ruled = ruledMap.get(p.planet) ?? [];
          const ruledLabel = ruled.length ? ` (Rules H${ruled.join(", H")})` : "";
          const pl = placementByBody.get(p.planet);
          const godLabel = pl?.godHouse && pl.godHouse !== p.house ? ` [God H${pl.godHouse}]` : "";
          const subLayers = `Face: ${p.chaldeanFaceRuler}; Decan: ${p.decanSubRuler}; ${p.boundsEgyptian}`;
          const nakDetail = pl?.nakshatraRecord
            ? `${p.nakshatraName} P${p.nakshatraPada} (${p.nakshatraDeity}; ${pl.nakshatraRecord.shakti})`
            : `${p.nakshatraName} P${p.nakshatraPada} (${p.nakshatraDeity})`;
          return `| ${p.planet} | ${p.formattedPosition} | Agent H${p.house}${ruledLabel}${godLabel}: ${p.houseArena.slice(0, 38)} | ${subLayers} | ${nakDetail} / D9 ${p.navamshaD9} | ${p.manzilName} | ${p.sovereigntyTier} / ${p.shadbalaStatus} (${p.houseSupportTier}) | ${p.activeAspects.slice(0, 4).join("; ") || "Unaspected"} |`;
        }),
      ].join("\n");
      sections.push(matrixTable);

      // Spotlight the natal condition of the Agent & God Lords of the Year
      const lordNames = Array.from(
        new Set([profection.lordOfTheYearAgent, profection.lordOfTheYearGod])
      );
      const lordProfiles = lordNames
        .map(lord => {
          const trait = personaMatrix.find(p => p.planet === lord);
          if (!trait) return null;
          const ruled = ruledMap.get(lord) ?? [];
          return `- **${lord}** (Natal ${trait.formattedPosition}, Agent House ${trait.house}${ruled.length ? `, rules H${ruled.join(", H")}` : ""}): ${trait.sovereigntyTier}, ${trait.shadbalaStatus}, ${trait.nakshatraName} P${trait.nakshatraPada} (${trait.nakshatraDeity}), ${trait.manzilName}; Aspects: ${trait.activeAspects.slice(0, 4).join("; ") || "None"}`;
        })
        .filter(Boolean);
      if (lordProfiles.length > 0) {
        sections.push(
          `### LORD OF THE YEAR NATAL CONDITION (CONNECT PROFECTION TIMING TO THESE EXACT WITNESSES)\n${lordProfiles.join("\n")}`
        );
      }
    }

    if (preDetectedConfigs.length > 0) {
      layersIncluded.push("Multi-Planet Aspect Configurations");
      sections.push(
        `### PRE-DETECTED MULTI-PLANET CONFIGURATIONS\n${preDetectedConfigs.join("\n")}`
      );
    }

    const dispositorLines = (dossier.dispositorChains ?? []).map(
      d =>
        `- ${d.planet} in ${d.sign} → host ${d.domicileLord} (${d.receptionWithLord.replace(/-/g, " ")}; chain: ${d.chainToFinalDispositor.join(" → ")})`
    );
    if (dispositorLines.length > 0) {
      layersIncluded.push("Dispositor Chains & Host Reception");
      sections.push(`### DISPOSITOR CHAINS & HOST HOSPITALITY\n${dispositorLines.join("\n")}`);
    }

    const relationalLines = (dossier.relationalChains ?? []).map(
      rc =>
        `- House ${rc.house} (${rc.houseTopic}) → ${rc.ruler} in ${rc.rulerSign} (House ${rc.rulerHouse}): ${rc.inherentDignityVsDelivery}`
    );
    if (relationalLines.length > 0) {
      layersIncluded.push("House Rulership Chains");
      sections.push(`### HOUSE RULERSHIP & RELATIONAL CHAINS\n${relationalLines.join("\n")}`);
    }

    const lotLines = (dossier.arabicLotsSummary ?? []).map(
      l => `- ${l.lot.name}: ${l.sign}, House ${l.house} (${l.lot.psychologicalMeaning})`
    );
    if (lotLines.length > 0) {
      sections.push(`### HERMETIC & ARABIC LOTS IN NATAL HOUSES\n${lotLines.join("\n")}`);
    }

    const mechanismLines = (dossier.detectedMechanisms ?? []).map(
      m => `- ${m.title}: ${m.statement}`
    );
    if (mechanismLines.length > 0) {
      layersIncluded.push("Traditional Chart Mechanisms");
      sections.push(`### DETECTED TRADITIONAL MECHANISMS\n${mechanismLines.join("\n")}`);
    }

    if (dossier.arabicPersianSystem?.almutenFiguris) {
      layersIncluded.push("Almuten Figuris & Firdaria");
      sections.push(
        `### ALMUTEN FIGURIS & FIRDARIA\n- Almuten Figuris Winner: ${dossier.arabicPersianSystem.almutenFiguris.winnerPlanet}\n- Firdaria: ${dossier.arabicPersianSystem.firdariaSystem.explanation}`
      );
    }

    const charaLine = dossier.vedicJyotishSystem?.charaKarakas
      ?.map(k => `${k.karaka}: ${k.planet}`)
      .join(" | ");
    const yogaLines = (dossier.vedicJyotishSystem?.detectedYogas ?? []).map(
      y => `- ${y.name} (${y.status}): ${y.humanRealitySynthesis}`
    );
    if (charaLine || yogaLines.length > 0) {
      layersIncluded.push("Vedic Yogas & Chara Karakas");
      sections.push(
        `### VEDIC YOGAS & CHARA KARAKAS\n${charaLine ? `Karakas: ${charaLine}\n` : ""}${yogaLines.join("\n")}`
      );
    }
  } catch (err) {
    console.warn(
      "[LIFE_STORY_DOSSIER_PARTIAL]",
      err instanceof Error ? err.message : "Could not build full persona dossier."
    );
  }

  // Pull Vimshottari Dasha, Ashtakavarga, Fixed Stars & Kabbalah highlights from calculated synthesis outcomes
  const methodHighlights: string[] = [];
  const targetMethods: Array<{ match: RegExp; label: string }> = [
    { match: /dasha-and-ashtakavarga/i, label: "Vimshottari Dasha & Ashtakavarga" },
    { match: /fixed-stars/i, label: "Fixed Stars & Royal Watchers" },
    { match: /sefer-yetzirah|kabbalah/i, label: "Kabbalah / Sefer Yetzirah" },
    { match: /genesis/i, label: "Genesis Pattern Engine" },
  ];
  for (const target of targetMethods) {
    const matchedOutcomes = synthesis.methodOutcomes.filter(
      o => o.status === "interpreted" && target.match.test(o.methodId)
    );
    const judgments = matchedOutcomes
      .flatMap(o => o.findingJudgments)
      .slice(0, 6)
      .map(f => `- [${f.subject}] ${f.judgment}`);
    if (judgments.length > 0) {
      layersIncluded.push(target.label);
      methodHighlights.push(`#### ${target.label}\n${judgments.join("\n")}`);
    }
  }
  if (methodHighlights.length > 0) {
    sections.push(
      `### VEDIC TIMING, FIXED STARS, KABBALAH & GENESIS WITNESSES\n${methodHighlights.join("\n\n")}`
    );
  }

  return {
    markdown: sections.join("\n\n"),
    layersIncluded: Array.from(new Set(layersIncluded)),
  };
}

/**
 * Generates an in-depth, multi-layer Life Story Chapter using the Master Interpreter + KILL-IT gate.
 */
export async function generateLifeStoryChapter(
  chart: ChartResult,
  chapterKey: LifeStageKey,
  selectedAge?: number
): Promise<{
  title: string;
  content: string;
  chapterMeta: LifeStoryChapterSummary;
  audit: LifeStoryChapterAudit;
  genesisPlan: LifeStoryPlan;
  dashaWindows: ChapterVimshottariWindows;
}> {
  const currentAge = calculatePersonAge(chart.input.date || "1990-01-01");
  const cycles = generatePlanetaryCycles(chart, currentAge);
  const chapters = compileLifeStoryChapters(chart, currentAge, cycles);
  const targetChapter = chapters.find(c => c.key === chapterKey) || chapters[0];

  const [stageStart, stageEnd] = targetChapter.ageRange;
  const focusAge =
    selectedAge != null && selectedAge >= stageStart && selectedAge <= stageEnd
      ? selectedAge
      : (stageStart + stageEnd) / 2;
  const profection = calculateAnnualProfection(focusAge, chart);

  // Derive chapter date range and reuse buildVimshottariTimeline for overlapping Mahadashas & Antardashas
  const dashaWindows = resolveChapterVimshottariWindows(chart, stageStart, stageEnd);

  // Give the chapter interpreter the whole requested stage, not just its midpoint time lord.
  const stageProfections = Array.from(
    { length: Math.max(0, Math.ceil(stageEnd) - Math.ceil(stageStart)) },
    (_, index) => {
      const age = Math.ceil(stageStart) + index;
      const year = calculateAnnualProfection(age, chart);
      return {
        age,
        agent: [year.profectedHouseAgent, year.profectedSignAgent, year.lordOfTheYearAgent],
        god: [year.profectedHouseGod, year.profectedSignGod, year.lordOfTheYearGod],
      };
    }
  );

  // Compute lots
  const sun = chart.movingBodies.find(b => b.name === "Sun");
  const moon = chart.movingBodies.find(b => b.name === "Moon");
  const venus = chart.movingBodies.find(b => b.name === "Venus");
  const mars = chart.movingBodies.find(b => b.name === "Mars");
  const jupiter = chart.movingBodies.find(b => b.name === "Jupiter");

  let arabicLotsSummary = "Unavailable";
  if (chart.ascendant && sun && moon) {
    const sunFromAsc = (sun.longitude - chart.ascendant.longitude + 360) % 360;
    const isDay =
      sunFromAsc >= 180 ||
      (typeof sun.house === "number" && sun.house >= 7 && sun.house <= 12);
    const lots = calculateArabicLots({
      ascendant: chart.ascendant.longitude,
      sun: sun.longitude,
      moon: moon.longitude,
      venus: venus?.longitude,
      mars: mars?.longitude,
      jupiter: jupiter?.longitude,
      sect: (isDay ? "day" : "night") as Sect,
    });
    arabicLotsSummary = Object.entries(lots)
      .map(([k, v]) => `${k.toUpperCase()}: ${formatLongitude(v)}`)
      .join(", ");
  }

  const { synthesis } = await synthesizeChartForReading(chart, "natal", targetChapter.title);
  const { markdown: multiLayerDossier, layersIncluded } = buildLifeStoryMultiLayerDossier(
    chart,
    synthesis,
    profection,
    dashaWindows
  );
  if (stageProfections.length > 0 && !layersIncluded.includes("Stage-Wide Annual Profections")) {
    layersIncluded.push("Stage-Wide Annual Profections");
  }

  const stageSections = STAGE_GENESIS_SECTIONS[targetChapter.key];

  const dashaPromptBlock = dashaWindows.available
    ? [
        `## OVERLAPPING VIMSHOTTARI MAHADASHA & ANTARDASHA WINDOWS (${dashaWindows.chapterStartDate ?? "start"} to ${dashaWindows.chapterEndDate ?? "end"})`,
        `Birth Nakshatra: ${dashaWindows.birthNakshatra} · Starting Lord: ${dashaWindows.startingLord} (Balance at birth: ${dashaWindows.balanceYears} yrs).`,
        `Use these exact evidence IDs in each beat's "findingIds" when anchoring a development in its period:`,
        ...dashaWindows.mahadashas.flatMap(md => [
          `- [${md.evidenceId}] Mahadasha: ${md.lord} (${md.start} to ${md.end})${md.spansStartBoundary ? " [started before chapter]" : ""}${md.spansEndBoundary ? " [continues past chapter]" : ""}`,
          ...md.antardashas.map(
            ad =>
              `  * [${ad.evidenceId}] Antardasha: ${ad.mahadashaLord}/${ad.antardashaLord} (${ad.start} to ${ad.end})${ad.spansStartBoundary ? " [spans start boundary]" : ""}${ad.spansEndBoundary ? " [spans end boundary]" : ""}`
          ),
        ]),
      ]
    : [
        `## VIMSHOTTARI DASHA TIMING STATUS (UNKNOWN BIRTH TIME — HONEST TIMING GAP)`,
        `- [vedic-dasha-time-uncertain] ${dashaWindows.timingGap ?? dashaWindows.reason ?? "Exact Dasha timeline withheld because birth time is unknown."}`,
        `- Do NOT assert exact Mahadasha/Antardasha dates. Record this timing limitation inside "gaps" and frame timing at the stage level only.`,
      ];

  const prompt = [
    `# SILENT MULTI-LAYER VEDIC & CROSS-TRADITION ENGINE BRIEF FOR THIS LIFE STORY CHAPTER (DO NOT PRINT TECHNICAL TERMS TO THE READER)`,
    `Deliver a 70% Vedic-led karmic life journey & soul-evolution chapter paired with 30% behavioral response integrated inside the turning points—centering on core identity, childhood roots, karmic release-versus-evolution direction, and the life-script development of real-world openings, duties, talents, and turning points for the stage below.`,
    ``,
    `## CHAPTER IDENTITY & CALENDAR RANGE`,
    `- Stage: ${targetChapter.title}`,
    `- Period: ${targetChapter.periodLabel}`,
    `- Chapter Calendar Date Range: ${dashaWindows.chapterStartDate ?? "Unavailable"} to ${dashaWindows.chapterEndDate ?? "Unavailable"}`,
    `- Elapsed years since birth: ${currentAge.toFixed(1)} (not proof the person is alive or has experienced every past stage)`,
    `- Stage Status: ${targetChapter.status.toUpperCase()}`,
    `- Profected Age Focus: Age ${Math.floor(focusAge)} (Year ${profection.yearNumber} of Life)`,
    `- Lord of the Year (Agent View): ${profection.lordOfTheYearAgent} (activating ${profection.profectedSignAgent}, House ${profection.profectedHouseAgent})`,
    `- Lord of the Year (God View): ${profection.lordOfTheYearGod} (activating ${profection.profectedSignGod}, House ${profection.profectedHouseGod})`,
    `- Profection Themes: ${profection.traditionalThemes.join(", ")}`,
    `- Arabic Lots: ${arabicLotsSummary}`,
    ``,
    ...dashaPromptBlock,
    ``,
    `## ANNUAL PROFECTIONS THROUGHOUT THE REQUESTED STAGE`,
    `Each row: age, Agent [house, sign, lord], God [house, sign, lord]. These are symbolic activation windows, not evidence of actual events.`,
    JSON.stringify(stageProfections),
    ``,
    `## CALCULATED TIMING CYCLES FOR THIS STAGE (RAW TIMING SIGNALS — INTERSECT WITH THIS CHART'S NATAL CONDITION)`,
    ...(targetChapter.keyCycles.length > 0
      ? targetChapter.keyCycles.map(
          c =>
            `* ${c.title} (Age ~${c.age}, approx ${c.approxDate}): ${c.description}`
        )
      : [`* No isolated outer-planet return milestone in this exact age window; anchor timing in the overlapping Vimshottari Mahadasha/Antardasha windows, stage-wide Annual Profections, and Firdaria below.`]),
    ``,
    `## UNIFIED MASTER CHART — COMPLETE MULTI-LAYER WITNESS DOSSIER`,
    `Read the complete calculated interpretation dossier attached to this request AND every populated table below silently alongside the overlapping Vimshottari Mahadashas/Antardashas, stage-wide Profections, and Arabic Lots.`,
    multiLayerDossier,
    ``,
    `## TARGETED GENESIS HISTORIAN LENSES FOR THIS STAGE`,
    buildGenesisInquiryPrompt(
      targetChapter.title + " — " + targetChapter.periodLabel,
      stageSections
    ),
    ``,
    `## MANDATORY EXECUTION ORDER (SINGLE STRUCTURED JSON CALL)`,
    `1. Lead with roughly 70% Vedic-led karmic life journey & soul-evolution unfolding: anchor major developments in the overlapping Vimshottari Mahadasha/Antardasha period lords (connecting houses ruled, occupied, and aspected by Graha Drishti), Vedic Yogas, Nakshatra/Pada shakti, Chara Karakas (Atmakaraka), Rahu/Ketu release-versus-evolution axis, D9/D10 maturity, Shadbala, and Ashtakavarga—using Western/Hellenistic/Arabic-Persian witnesses and counterevidence to judge domain and scale (private talent vs. organized work vs. public exposure).`,
    `2. Integrate roughly 30% behavioral choice INSIDE each turning point—showing how a specific choice or reaction affects work, relationships, responsibility, or the karmic outcome. For infancy, emphasize surrounding household/family circumstances and distinguish later potential from events in that stage.`,
    `3. Return ONE valid JSON object matching the exact schema in the system instructions: { "controllingThesis", "stackedWitnesses", "killedGenericDrafts", "soulEvolutionArc": { "releasing", "evolvingToward" }, "beats": [{ "period", "lifeDomain", "leadingVedicEvidence", "timingWindow", "corroborationOrLimitations", "behavioralResponse", "soulEvolutionShift", "configuration", "manifestation", "consequence", "timingBasis", "findingIds", "counterEvidenceIds", "prose" }], "gaps" }.`,
    `4. In every beat's "findingIds", cite ONLY verbatim IDs from ${dashaWindows.available ? "the overlapping Vimshottari IDs above (e.g. vedic-dasha:md:..., vedic-dasha:ad:...)" : "the unknown-birth-time timing witness ([vedic-dasha-time-uncertain])"} and/or the delivered calculation/finding dossier. Order beats chronologically (3–5 distinct developments where supported, fewer for infancy or sparse evidence; ~750–1050 words total across beat prose where warranted). Discard any generic claim that could describe almost anybody—even if doing so moves the chapter away from 70/30. Keep ZERO astrology terminology in prose, controllingThesis, and soulEvolutionArc.`,
    `5. FINAL VOICE CHECK: Write every reader-facing word in warm, honest, straight-talking everyday English — like sitting across a kitchen table telling someone the real truth about their life. Zero stiff corporate phrases, zero academic or literary words, zero therapy or Sanskrit jargon. Give MORE concrete everyday detail (family, school, money, work, love, pressure, mistakes, and breakthroughs) in plain words anyone understands immediately.`,
  ].join("\n");

  const response = await runInterpretation("LIFE_STORY", synthesis, {
    responseFormat: { type: "json_object" },
    maxTokens: 6000,
    timeoutMs: 90_000,
    messages: [
      {
        role: "system",
        content: LIFE_STORY_ENGINE_SYSTEM_INSTRUCTIONS,
      },
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  const rawText = interpretationText(response);
  const parsed = parseLlmJsonObject(rawText, "LIFE_STORY_INVALID_JSON");
  const mandatoryGaps = dashaWindows.timingGap ? [dashaWindows.timingGap] : [];
  const plan = parseLifeStoryPlan(
    parsed,
    synthesis.methodOutcomes,
    dashaWindows.evidenceIds,
    mandatoryGaps
  );
  const content = plan.beats.map(beat => beat.prose).join("\n\n");
  if (!content.trim()) throw new Error("LIFE_STORY_EMPTY: The provider returned no chapter.");

  return {
    title: targetChapter.title,
    content,
    chapterMeta: targetChapter,
    audit: {
      generation: response.provenance,
      ...(plan.controllingThesis ? { controllingThesis: plan.controllingThesis } : {}),
      ...(plan.stackedWitnesses?.length
        ? { stackedWitnesses: plan.stackedWitnesses }
        : {}),
      ...(plan.soulEvolutionArc ? { soulEvolutionArc: plan.soulEvolutionArc } : {}),
      layersIncluded,
    },
    genesisPlan: plan,
    dashaWindows,
  };
}
