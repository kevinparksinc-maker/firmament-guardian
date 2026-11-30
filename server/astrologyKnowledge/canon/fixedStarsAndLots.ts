import {
  FIXED_STARS, findBodyLongitude,
  formatLongitude,
  normalizeLongitude,
  ZODIAC_SIGNS,
} from "../../../shared/hybrid";
import type { ChartResult } from "../../astronomy";
import { HOUSE_CANON_RECORDS } from "./housesAndFrames";
import type { FixedStarCanonRecord, LotCanonRecord } from "./types";

const FIXED_STAR_DOCTRINE: Record<
  string,
  Omit<FixedStarCanonRecord, "name" | "firmamentLockedLongitude">
> = {
  Aldebaran: {
    isRoyalStar: true,
    watcherDirection: "East (Vernal)",
    constellation: "Alpha Tauri (The Bull's Southern Eye)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude red giant star (α Tauri) marking the eye of Taurus along the ecliptic.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (45.00°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars (with Venusian sub-tone in medieval lists)",
    traditionalMeaning:
      "Royal Star and Watcher of the East: grants high courage, executive prominence, and public stewardship when paired with strict moral integrity.",
    giftWhenIntegrated:
      "Uncompromising honesty, pioneering leadership, and capacity to stand firm under intense public pressure.",
    nemesisOrTest:
      "Cutting ethical corners for speed or power; rise followed by sudden reversal if integrity is compromised.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 45°00′ (Taurus 15°00′) in the Firmament Hybrid Zodiac; evaluated within a 5° Royal Star contact orb (tightest within 1°–2°).",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Royal Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle:
        "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Brady, Fixed Stars (Royal Stars of Persia)",
      epistemicCategory: "TRADITION",
    },
  },

  Regulus: {
    isRoyalStar: true,
    watcherDirection: "North (Summer)",
    constellation: "Alpha Leonis (Cor Leonis — The Heart of the Lion)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude multiple star system (α Leonis) lying almost directly on the ecliptic plane (~0°27′ latitude).",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (135.00°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Jupiter",
    traditionalMeaning:
      "Royal Star and Watcher of the North (Cor Leonis): sovereignty, honors, nobility of spirit, and natural command.",
    giftWhenIntegrated:
      "Magnanimous authority, high visibility, and leadership that elevates rather than humiliates rivals.",
    nemesisOrTest:
      "Revenge, vindictiveness, or hubris; classical and Persian tradition warns that Regulus withdraws its crown the moment the native stoops to petty retaliation.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 135°00′ (Leo 15°00′) in the Firmament Hybrid Zodiac; evaluated within a 5° Royal Star contact orb (tightest within 1°–2°).",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Royal Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle:
        "Ptolemy, Tetrabiblos I.9; Rhetorius; Abu Ma'shar; William Lilly",
      epistemicCategory: "TRADITION",
    },
  },

  Antares: {
    isRoyalStar: true,
    watcherDirection: "West (Autumnal)",
    constellation: "Alpha Scorpii (Cor Scorpii — The Heart of the Scorpion)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude red supergiant (α Scorpii) opposite Aldebaran across the ecliptic axis.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (225.0167°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Jupiter",
    traditionalMeaning:
      "Royal Star and Watcher of the West: strategic intensity, fearlessness in crisis, and deep transformative conviction.",
    giftWhenIntegrated:
      "Unflinching courage in high-stakes environments, strategic depth, and loyalty that does not flinch at life-and-death thresholds.",
    nemesisOrTest:
      "Obsession, destructive compulsion, or manufacturing crisis when life becomes quiet.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 225°01′ (Scorpio 15°01′) in the Firmament Hybrid Zodiac; evaluated within a 5° Royal Star contact orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Royal Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson",
      epistemicCategory: "TRADITION",
    },
  },

  Fomalhaut: {
    isRoyalStar: true,
    watcherDirection: "South (Winter)",
    constellation: "Alpha Piscis Austrini (The Mouth of the Southern Fish)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude star (α Piscis Austrini) receiving the stream of Aquarius.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (315.00°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Venus and Mercury",
    traditionalMeaning:
      "Royal Star and Watcher of the South: charismatic idealism, poetic/spiritual vision, and enduring cultural or artistic imprint.",
    giftWhenIntegrated:
      "Translating transcendent vision, beauty, or spiritual conviction into work that outlives the self.",
    nemesisOrTest:
      "Corrupting a pure ideal for personal vanity, or drifting into ungrounded illusion disconnected from human accountability.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 315°00′ (Aquarius 15°00′) in the Firmament Hybrid Zodiac; evaluated within a 5° Royal Star contact orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Royal Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379",
      epistemicCategory: "TRADITION",
    },
  },

  Spica: {
    isRoyalStar: false,
    constellation: "Alpha Virginis (The Ear of Wheat in the Virgin's Hand)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude binary star (α Virginis) lying ~2° south of the ecliptic.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (179.10°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Venus and Mars (or Venus and Jupiter)",
    traditionalMeaning:
      "The preeminent fortunate non-Royal fixed star: unexpected grace, intellectual and artistic brilliance, and protection amidst difficulty.",
    giftWhenIntegrated:
      "Refined mastery of craft, scholarship, or art that brings honor and safe passage.",
    nemesisOrTest:
      "Relying on natural brilliance without ethical stewardship.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 179°06′ (Virgo 29°06′) in the Firmament Hybrid Zodiac; evaluated within 1°–2° conjunction orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy; Anonymous of 379; Al-Biruni; William Lilly",
      epistemicCategory: "TRADITION",
    },
  },

  Sirius: {
    isRoyalStar: false,
    constellation: "Alpha Canis Majoris (The Scorching One / Dog Star)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Brightest star in Earth's night sky (apparent magnitude −1.46); heliacal rising anchored the ancient Egyptian calendar.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (79.35°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Mars",
    traditionalMeaning:
      "Extraordinary ambition, guardianship, high public impact, and small actions producing outsized collective consequences.",
    giftWhenIntegrated:
      "Fierce devotion to a mission, protective guardianship, and historic reach.",
    nemesisOrTest:
      "Burnout from excessive heat, impatience, or letting fierce passion scorch close relationships.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 79°21′ (Gemini 19°21′) in the Firmament Hybrid Zodiac; evaluated within 1°–2° conjunction orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Manilius, Astronomica",
      epistemicCategory: "TRADITION",
    },
  },

  Algol: {
    isRoyalStar: false,
    constellation: "Beta Persei (Caput Medusae — The Gorgon's Head)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Eclipsing binary star system (β Persei) whose brightness visibly dims every 2 days, 20 hours, and 49 minutes.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (31.4333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Saturn and Jupiter",
    traditionalMeaning:
      "Confrontation with raw, unvarnished intensity, visceral outrage, and situations demanding that one 'not lose one's head' under extreme pressure.",
    giftWhenIntegrated:
      "Apotropaic (protective) ferocity: the capacity to face terrifying realities and protect the vulnerable without blinking.",
    nemesisOrTest:
      "Being consumed by rage, panic, or extremis when provoked.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 31°26′ (Taurus 01°26′) in the Firmament Hybrid Zodiac; evaluated within 1°–2° conjunction orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; William Lilly; Robson",
      epistemicCategory: "TRADITION",
    },
  },

  Rigel: {
    isRoyalStar: false,
    constellation: "Beta Orionis (The Left Foot of Orion)",
    astronomicalFact: {
      category: "FACT",
      statement: "Blue supergiant (β Orionis), usually the brightest star in Orion.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (52.10°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Saturn (or Mars)",
    traditionalMeaning:
      "Technical mastery, education, inventive skill, and rapid advancement that requires continual effort to maintain.",
    giftWhenIntegrated:
      "Bringing practical knowledge, engineering, or teaching skill to bear on complex problems.",
    nemesisOrTest:
      "Overextending authority without maintaining the underlying structure.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 52°06′ (Taurus 22°06′) in the Firmament Hybrid Zodiac; evaluated within 1°–2° conjunction orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379",
      epistemicCategory: "TRADITION",
    },
  },

  Polaris: {
    isRoyalStar: false,
    constellation: "Alpha Ursae Minoris (The Pole Star)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Current northern pole star (α Ursae Minoris) standing near the north celestial pole.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (63.8333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Saturn and Venus",
    traditionalMeaning:
      "Unwavering orientation, true north, endurance, and serving as a directional anchor while others are disoriented.",
    giftWhenIntegrated:
      "Steady moral and strategic compass that others rely upon in uncertain waters.",
    nemesisOrTest:
      "Rigidity, isolation at the top, or refusing to adapt when circumstances shift.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 63°50′ (Gemini 03°50′) in the Firmament Hybrid Zodiac; evaluated within 1°–2° conjunction orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "medieval",
      sourceTitle: "Ptolemy; Robson, Fixed Stars and Constellations",
      epistemicCategory: "TRADITION",
    },
  },

  Hamal: {
    isRoyalStar: false,
    constellation: "Alpha Arietis (The Forehead of the Ram)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Brightest star in Aries (α Arietis), marking the horn/forehead of the Ram.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (12.9333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Saturn",
    traditionalMeaning:
      "Fierce independence, headstrong determination, and refusal to submit to arbitrary authority.",
    giftWhenIntegrated:
      "Self-directed courage and willingness to pioneer a hard path alone.",
    nemesisOrTest:
      "Stubbornness, head-on collisions with authority, or acting before weighing the cost.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 12°56′ (Aries 12°56′) in the Firmament Hybrid Zodiac; evaluated within 1°–2° conjunction orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson",
      epistemicCategory: "TRADITION",
    },
  },

  Pleiades: {
    isRoyalStar: false,
    constellation: "M45 Tauri (The Seven Sisters / Alcyone Reference Point)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Open star cluster in Taurus (anchored at Alcyone, η Tauri), one of the earliest recorded naked-eye asterisms near the ecliptic.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (35.20°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of the Moon and Mars",
    traditionalMeaning:
      "Deep emotional sensitivity, prophetic or visionary perception, artistic poignancy, and mourning transformed into collective empathy.",
    giftWhenIntegrated:
      "Heightened inner sight, compassionate artistry, and the ability to give voice to unspoken grief or longing.",
    nemesisOrTest:
      "Judgmental sharpness, emotional overwhelm, or losing perspective through chronic sorrow or grievance.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 35°12′ (Taurus 05°12′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Betelgeuse: {
    isRoyalStar: false,
    constellation: "Alpha Orionis (The Right Shoulder of Orion)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude red supergiant (α Orionis) marking the raised shoulder of Orion.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (63.9667°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Mercury",
    traditionalMeaning:
      "Unconstrained ambition, decisive command, material fortune, and rapid rise through energetic execution and visible leadership.",
    giftWhenIntegrated:
      "Bold executive drive, swift strategic coordination, and earning honors through tangible results.",
    nemesisOrTest:
      "Impulsive overreach, impatience with restraint, or escalating conflict when thwarted.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 63°58′ (Gemini 03°58′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson",
      epistemicCategory: "TRADITION",
    },
  },

  Bellatrix: {
    isRoyalStar: false,
    constellation: "Gamma Orionis (The Female Warrior / Left Shoulder of Orion)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Second-magnitude blue-white giant star (γ Orionis) marking Orion's left shoulder.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (56.1667°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Mercury",
    traditionalMeaning:
      "Courage forged through adversity, rapid decision-making, martial eloquence, and success won only by confronting shadow or resistance directly.",
    giftWhenIntegrated:
      "Fearless strategic candor, resilience under fire, and hard-won authority.",
    nemesisOrTest:
      "Reckless provocation, combative defensiveness, or victory undone by pride.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 56°10′ (Taurus 26°10′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Alnitak: {
    isRoyalStar: false,
    constellation: "Zeta Orionis (Eastern Star of Orion's Belt)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Triple star system (ζ Orionis) forming the eastern anchor of Orion's Belt near the celestial equator.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (59.90°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Saturn",
    traditionalMeaning:
      "Disciplined stewardship, administrative stamina, and building structured enterprises that endure through measured authority.",
    giftWhenIntegrated:
      "Patient command, architectural planning, and steady follow-through on ambitious commitments.",
    nemesisOrTest:
      "Overburdening oneself with duty, austerity, or stubborn attachment to hierarchy.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 59°54′ (Taurus 29°54′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9 (Orion Belt); Robson; Ebertin",
      epistemicCategory: "TRADITION",
    },
  },

  Alnilam: {
    isRoyalStar: false,
    constellation: "Epsilon Orionis (Central Star of Orion's Belt — String of Pearls)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Luminous blue supergiant (ε Orionis) forming the central jewel of Orion's Belt.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (58.6833°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Saturn",
    traditionalMeaning:
      "Public honors, sudden spotlight, and high-profile responsibility that tests whether achievement is built for fleeting applause or lasting value.",
    giftWhenIntegrated:
      "Radiant composure in public office and uniting disparate efforts into a coherent whole.",
    nemesisOrTest:
      "Fleeting recognition, burnout from relentless visibility, or confusing status with substance.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 58°41′ (Taurus 28°41′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9 (Orion Belt); Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Mintaka: {
    isRoyalStar: false,
    constellation: "Delta Orionis (Western Star of Orion's Belt)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Multiple star system (δ Orionis) lying almost directly on the celestial equator as the western star of Orion's Belt.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (57.5833°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Saturn (with Mercurial precision)",
    traditionalMeaning:
      "Resourceful fortune, keen organizational perception, and navigating complex structures with alert timing.",
    giftWhenIntegrated:
      "Clear-eyed diplomacy, disciplined resource stewardship, and reliable judgment in pivotal negotiations.",
    nemesisOrTest:
      "Over-caution, hyper-control, or hesitating at decisive thresholds.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 57°35′ (Taurus 27°35′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9 (Orion Belt); Robson",
      epistemicCategory: "TRADITION",
    },
  },

  Castor: {
    isRoyalStar: false,
    constellation: "Alpha Geminorum (The Mortal Twin)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Sextuple star system (α Geminorum) marking the head of the mortal twin in Gemini.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (85.45°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mercury",
    traditionalMeaning:
      "Razor-sharp intellect, storytelling, literary or communicative distinction, and sudden swings between brilliance and vulnerability.",
    giftWhenIntegrated:
      "Inventive articulation, subtle wit, and translating complex ideas into compelling cultural form.",
    nemesisOrTest:
      "Nervous over-extension, verbal sharpness that wounds, or abrupt reversals after rapid ascent.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 85°27′ (Gemini 25°27′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Pollux: {
    isRoyalStar: false,
    constellation: "Beta Geminorum (The Immortal Twin)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Brightest star in Gemini (β Geminorum), an orange giant marking the immortal twin.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (88.4333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars",
    traditionalMeaning:
      "Hard-edged candor, fearless endurance through trials, investigative realism, and learning truth through direct experience rather than theory.",
    giftWhenIntegrated:
      "Unflinching honesty, resilience under harsh criticism, and athletic or strategic tenacity.",
    nemesisOrTest:
      "Harshness, cynicism, or seeking confrontation when patience would prevail.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 88°26′ (Gemini 28°26′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Procyon: {
    isRoyalStar: false,
    constellation: "Alpha Canis Minoris (The Star Before the Dog)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude binary star (α Canis Minoris) rising just ahead of Sirius in the night sky.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (90.9833°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mercury and Mars",
    traditionalMeaning:
      "Swift initiative, decisive breakthroughs, and sudden elevation that demands disciplined consolidation so gains do not evaporate quickly.",
    giftWhenIntegrated:
      "Quick-witted resourcefulness, courage to seize fleeting openings, and energetic execution.",
    nemesisOrTest:
      "Haste, impatience, or treating a fast breakthrough as permanent without building roots.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 90°59′ (Cancer 00°59′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Capella: {
    isRoyalStar: false,
    constellation: "Alpha Aurigae (The She-Goat / Charioteer's Star)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude quadruple star system (α Aurigae), the brightest star in Auriga.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (57.0667°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Mercury",
    traditionalMeaning:
      "Fierce love of independence, intellectual curiosity, inventive agility, and honor won through self-directed freedom rather than conformity.",
    giftWhenIntegrated:
      "Independent thinking, resourceful adaptability, and protecting autonomy for oneself and others.",
    nemesisOrTest:
      "Restlessness, contrarian resistance to helpful guidance, or scattering focus across too many pursuits.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 57°04′ (Taurus 27°04′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Arcturus: {
    isRoyalStar: false,
    constellation: "Alpha Boötis (The Bear-Watcher / Path-Finder)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Brightest star in the northern celestial hemisphere (α Boötis), a first-magnitude orange giant.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (179.45°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Mars",
    traditionalMeaning:
      "Pathfinding leadership, opening uncharted frontiers, protective guardianship, and enduring renown earned through principled initiative.",
    giftWhenIntegrated:
      "Pioneering a new standard or direction that guides others across unfamiliar territory.",
    nemesisOrTest:
      "Headstrong stubbornness, belligerent righteousness, or refusing to pace bold leaps.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 179°27′ (Virgo 29°27′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Vega: {
    isRoyalStar: false,
    constellation: "Alpha Lyrae (The Falling Eagle / Harp of Orpheus)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude star (α Lyrae), brightest star of Lyra and historic northern pole anchor.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (260.5333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Venus and Mercury",
    traditionalMeaning:
      "Artistic enchantment, magnetic charisma, musical or aesthetic refinement, and persuasive cultural grace.",
    giftWhenIntegrated:
      "Captivating creative presence, refined aesthetic mastery, and harmonizing audiences through artistry.",
    nemesisOrTest:
      "Vanity, theatrical aloofness, or using charm to evade practical accountability.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 260°32′ (Sagittarius 20°32′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Deneb: {
    isRoyalStar: false,
    constellation: "Alpha Cygni (Deneb Adige — The Tail of the Swan)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude blue-white supergiant (α Cygni), one of the most intrinsically luminous naked-eye stars.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (310.5333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Venus and Mercury",
    traditionalMeaning:
      "Elevated artistic idealism, visionary breadth, quick learning, and guiding others through poetic, spiritual, or cultural imagination.",
    giftWhenIntegrated:
      "Sweeping creative vision, inspiring grace, and translating lofty ideals into accessible art or teaching.",
    nemesisOrTest:
      "Detachment from mundane details or disillusionment when reality falls short of the ideal.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 310°32′ (Aquarius 10°32′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Altair: {
    isRoyalStar: false,
    constellation: "Alpha Aquilae (The Flying Eagle)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "First-magnitude fast-rotating star (α Aquilae) marking the neck of the Eagle.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (276.9999°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Jupiter",
    traditionalMeaning:
      "Bold daring, eagle-eyed ambition, willingness to take decisive risks, and sudden ascent through fearless initiative.",
    giftWhenIntegrated:
      "High-altitude vision, decisive courage in high-stakes moments, and rallying others to bold standards.",
    nemesisOrTest:
      "Overconfidence, rash risk-taking, or mistaking adrenaline for sound strategy.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 277°00′ (Capricorn 07°00′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Canopus: {
    isRoyalStar: false,
    constellation: "Alpha Carinae (The Rudder / Navigator of the Ship Argo)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Second-brightest star in Earth's night sky (α Carinae), historic southern navigation beacon.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (80.1667°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Saturn and Jupiter",
    traditionalMeaning:
      "Long-range navigation, steadiness through vast journeys, principled stewardship, and steering complex collective ventures to safe harbor.",
    giftWhenIntegrated:
      "Strategic foresight, calm command across long horizons, and preserving integrity during protracted voyages.",
    nemesisOrTest:
      "Excessive conservatism, stubborn adherence to outdated maps, or heavy personal austerity.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 80°10′ (Gemini 20°10′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Alhena: {
    isRoyalStar: false,
    constellation: "Gamma Geminorum (The Proudly Marching One / Foot of the Twin)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Second-magnitude subgiant star (γ Geminorum) marking the foot of Pollux in Gemini.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (74.3167°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mercury and Venus",
    traditionalMeaning:
      "Dedicated mission, artistic and rhetorical elegance, and carrying a deeply felt cause or craft step by step with grace.",
    giftWhenIntegrated:
      "Expressive skill, peace-making diplomacy, and devotion to a meaningful artistic or humanitarian path.",
    nemesisOrTest:
      "Over-identifying with a cause at the expense of bodily rest or boundaries.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 74°19′ (Gemini 14°19′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Denebola: {
    isRoyalStar: false,
    constellation: "Beta Leonis (The Tail of the Lion)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Second-magnitude star (β Leonis) marking the tail of Leo.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (146.8333°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Saturn and Venus",
    traditionalMeaning:
      "Unconventional perspective, standing outside mainstream consensus, swift judgment, and public notoriety or reformist distinction.",
    giftWhenIntegrated:
      "Original independent vision, principled dissent, and serving the collective from an unorthodox vantage.",
    nemesisOrTest:
      "Public controversy, alienation from institutions, or impulsive decisions inviting sudden criticism.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 146°50′ (Leo 26°50′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Anonymous of 379; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Zubenelgenubi: {
    isRoyalStar: false,
    constellation: "Alpha Librae (The Southern Scale / Claws of the Scorpion)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Binary star system (α Librae) lying almost directly on the ecliptic, marking the southern pan of Libra's scales.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (200.30°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Saturn and Mars",
    traditionalMeaning:
      "Karmic balancing of scales, intense commitment to social justice or reform, and personal cost when fighting systemic inequity.",
    giftWhenIntegrated:
      "Principled advocacy, unflinching fairness, and dedicating personal effort to collective repair.",
    nemesisOrTest:
      "Martyrdom, vindictive score-settling, or carrying disproportionate burdens for others' debts.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 200°18′ (Libra 20°18′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Nunki: {
    isRoyalStar: false,
    constellation: "Sigma Sagittarii (The Star of the Proclamation of the Sea)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Second-magnitude blue-white star (σ Sagittarii) near the ecliptic in the vane of Sagittarius's arrow.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (287.60°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Jupiter and Mercury",
    traditionalMeaning:
      "Authoritative voice, prophetic or diplomatic proclamation, truthfulness, and broad cultural or spiritual reach.",
    giftWhenIntegrated:
      "Articulate conviction, generous optimism, and speaking with credibility that travels far beyond one's circle.",
    nemesisOrTest:
      "Dogmatic certainty or overpromising before verifying practical ground.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 287°36′ (Capricorn 17°36′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "babylonian",
      sourceTitle: "Babylonian MUL.APIN (Enki/Eridu star); Ptolemy; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },

  Markab: {
    isRoyalStar: false,
    constellation: "Alpha Pegasi (The Saddle of Pegasus)",
    astronomicalFact: {
      category: "FACT",
      statement:
        "Second-magnitude star (α Pegasi) forming the southwestern corner of the Great Square of Pegasus.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Stellar Catalog / Firmament Locked Hybrid Frame (328.70°)",
        epistemicCategory: "FACT",
      },
    },
    ptolemaicPlanetaryNature: "Of the nature of Mars and Mercury",
    traditionalMeaning:
      "Steadfast intellectual anchor, grounded reliability under pressure, and protecting hard-won honors against sudden recklessness.",
    giftWhenIntegrated:
      "Dependable judgment, steady mental anchor for others, and durable practical achievement.",
    nemesisOrTest:
      "Stubborn pride, fiery impatience, or letting avoidable impulsiveness jeopardize long-built stability.",
    firmamentOrbRule: {
      category: "FIRMAMENT_CANON",
      statement:
        "Locked at 328°42′ (Aquarius 28°42′) in the Firmament Hybrid Zodiac; evaluated within a 2° major-aspect orb.",
      provenance: {
        tradition: "firmament",
        sourceTitle: "Firmament Fixed Star Doctrine",
        epistemicCategory: "FIRMAMENT_CANON",
      },
    },
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Ptolemy, Tetrabiblos I.9; Robson; Brady",
      epistemicCategory: "TRADITION",
    },
  },
};

export const FIXED_STAR_CANON_RECORDS: FixedStarCanonRecord[] = FIXED_STARS.map(
  ([name, lon]) => {
    const doctrine = FIXED_STAR_DOCTRINE[name];
    if (!doctrine) {
      throw new Error(`Missing canonical FIXED_STAR_DOCTRINE entry for ${name}`);
    }
    return {
      name,
      firmamentLockedLongitude: lon,
      ...doctrine,
    };
  }
);

/**
 * Hermetic & Arabic Lots (Paulus Alexandrinus, Introductory Matters ch. 23;
 * Olympiodorus; Abu Ma'shar, Great Introduction Book VI; Al-Biruni).
 * Preserves both Day/Night reversal formulas and classical variant formulas explicitly.
 */
export const LOT_CANON_RECORDS: Record<string, LotCanonRecord> = {
  fortune: {
    id: "fortune",
    name: "Lot of Fortune (Pars Fortunae / Tyche)",
    dayFormula: "Ascendant + Moon − Sun",
    nightFormula: "Ascendant + Sun − Moon",
    associatedPlanet: "Moon",
    traditionalMeaning:
      "The primary Lunar Lot of the body, health, material circumstances, livelihood, and what happens to the native through the environment rather than pure willpower.",
    psychologicalMeaning:
      "How life lands in your body and material reality—where tangible ease or physical friction meets you automatically.",
    horaryAndNatalUse:
      "In natal charts, shows the concrete vessel of fortune and bodily well-being; in horary, co-signifies the querent's treasure, resources, and immediate material advantage.",
    provenance: {
      tradition: "hellenistic",
      sourceTitle:
        "Nechepso & Petosiris; Vettius Valens, Anthology II; Paulus Alexandrinus ch. 23; Abu Ma'shar",
      epistemicCategory: "TRADITION",
      disputedOrVariantNote:
        "Valens, Paulus, Dorotheus, and Abu Ma'shar reverse the formula at night (Asc + Sun − Moon); Ptolemy (Tetrabiblos III.10) kept the diurnal formula (Asc + Moon − Sun) for both day and night. Firmament uses sect-reversal as primary and notes the Ptolemaic variant.",
    },
  },

  spirit: {
    id: "spirit",
    name: "Lot of Spirit (Pars Spiritus / Daimon)",
    dayFormula: "Ascendant + Sun − Moon",
    nightFormula: "Ascendant + Moon − Sun",
    associatedPlanet: "Sun",
    traditionalMeaning:
      "The primary Solar Lot of conscious intention, vocation, deliberate agency, soul-direction, and what the native initiates by choice.",
    psychologicalMeaning:
      "Where your deliberate willpower, ethics, and career authorship steer your life.",
    horaryAndNatalUse:
      "Evaluated alongside the Lot of Fortune to distinguish what happens to you (Fortune) from what you consciously choose and build (Spirit).",
    provenance: {
      tradition: "hellenistic",
      sourceTitle: "Vettius Valens, Anthology II & IV; Paulus Alexandrinus ch. 23; Abu Ma'shar",
      epistemicCategory: "TRADITION",
    },
  },

  eros: {
    id: "eros",
    name: "Lot of Eros (Love, Desire & Magnetic Appetite)",
    dayFormula: "Ascendant + Venus − Lot of Spirit",
    nightFormula: "Ascendant + Lot of Spirit − Venus",
    associatedPlanet: "Venus",
    traditionalMeaning:
      "Hermetic Lot of Venus: voluntary affection, erotic magnetism, friendship, and what the heart actively desires and courts.",
    psychologicalMeaning:
      "What draws your heart and desire when you feel free to choose what you love.",
    horaryAndNatalUse:
      "Illuminates romantic motivation, relational appetite, and creative longing.",
    provenance: {
      tradition: "hermetic",
      sourceTitle:
        "Paulus Alexandrinus, Introductory Matters ch. 23 (Panaretos); Olympiodorus",
      epistemicCategory: "TRADITION",
      disputedOrVariantNote:
        "Paulus Alexandrinus uses Asc + Venus − Spirit (reversed at night); Firmicus Maternus and some medieval tables use Asc + Venus − Fortune. Both are documented.",
    },
  },

  necessity: {
    id: "necessity",
    name: "Lot of Necessity (Ananke / Constraint & Obligation)",
    dayFormula: "Ascendant + Lot of Fortune − Mercury",
    nightFormula: "Ascendant + Mercury − Lot of Fortune",
    associatedPlanet: "Mercury",
    traditionalMeaning:
      "Hermetic Lot of Mercury: binding obligations, contracts, subordination, rivalries, and the non-negotiable pressures that must be navigated.",
    psychologicalMeaning:
      "Where you encounter non-negotiable terms, mental pressure, or situations requiring strategic problem-solving.",
    horaryAndNatalUse:
      "Used in questions of binding agreements, debts, constraints, and unavoidable tests.",
    provenance: {
      tradition: "hermetic",
      sourceTitle: "Paulus Alexandrinus, Introductory Matters ch. 23",
      epistemicCategory: "TRADITION",
      disputedOrVariantNote:
        "Paulus uses Asc + Fortune − Mercury (reversed at night); Firmicus Maternus uses Asc + Fortune − Spirit.",
    },
  },

  courage: {
    id: "courage",
    name: "Lot of Courage (Tolma / Boldness)",
    dayFormula: "Ascendant + Lot of Fortune − Mars",
    nightFormula: "Ascendant + Mars − Lot of Fortune",
    associatedPlanet: "Mars",
    traditionalMeaning:
      "Hermetic Lot of Mars: boldness, decisive action, confrontation, and how the native mobilizes martial force.",
    psychologicalMeaning:
      "Where you summon nerve, cut through fear, and stand up for yourself.",
    horaryAndNatalUse:
      "Evaluated in questions of conflict, competition, surgery, or bold enterprise.",
    provenance: {
      tradition: "hermetic",
      sourceTitle: "Paulus Alexandrinus, Introductory Matters ch. 23",
      epistemicCategory: "TRADITION",
    },
  },

  victory: {
    id: "victory",
    name: "Lot of Victory (Nike / Faith & Good Outcome)",
    dayFormula: "Ascendant + Jupiter − Lot of Spirit",
    nightFormula: "Ascendant + Lot of Spirit − Jupiter",
    associatedPlanet: "Jupiter",
    traditionalMeaning:
      "Hermetic Lot of Jupiter: trust, alliance, fortunate patronage, success of enterprises, and philosophical uplift.",
    psychologicalMeaning:
      "Where confidence, mentorship, and earned goodwill carry your efforts across the finish line.",
    horaryAndNatalUse:
      "Indicates where support, relief, and constructive resolution enter the chart.",
    provenance: {
      tradition: "hermetic",
      sourceTitle: "Paulus Alexandrinus, Introductory Matters ch. 23",
      epistemicCategory: "TRADITION",
    },
  },

  nemesis: {
    id: "nemesis",
    name: "Lot of Nemesis (Saturnian Reckoning & Hidden Burden)",
    dayFormula: "Ascendant + Lot of Fortune − Saturn",
    nightFormula: "Ascendant + Saturn − Lot of Fortune",
    associatedPlanet: "Saturn",
    traditionalMeaning:
      "Hermetic Lot of Saturn: hidden burdens, chronic tests, reckoning with time/limits, and what demands humble accountability.",
    psychologicalMeaning:
      "The quiet weight or fear of failure that matures into deep wisdom once faced squarely.",
    horaryAndNatalUse:
      "Identifies the source of delay, exhaustion, or structural reckoning.",
    provenance: {
      tradition: "hermetic",
      sourceTitle: "Paulus Alexandrinus, Introductory Matters ch. 23",
      epistemicCategory: "TRADITION",
    },
  },
};

export type FixedStarAspectType =
  | "conjunction"
  | "sextile"
  | "square"
  | "trine"
  | "opposition";

export const MAJOR_ASPECTS = [
  ["conjunction", 0],
  ["sextile", 60],
  ["square", 90],
  ["trine", 120],
  ["opposition", 180],
] as const;

export const FIXED_STAR_ASPECT_MANIFESTATION: Record<FixedStarAspectType, string> = {
  conjunction: "direct fusion and unmistakable amplification of the star's theme through the planet",
  sextile: "constructive opportunity and skillful, conscious expression when deliberately engaged",
  square: "high-tension dynamic friction, relentless drive, and decisive real-world tests",
  trine: "natural fluency, effortless channel, and harmonizing support across related arenas",
  opposition: "high-visibility polarity, external mirrors, and tension navigated through audiences or partners",
};

export function majorLongitudeContact(first: number, second: number, maxOrb: number) {
  const distance = Math.abs(normalizeLongitude(first) - normalizeLongitude(second));
  const separation = Math.min(distance, 360 - distance);
  for (const [aspect, angle] of MAJOR_ASPECTS) {
    const orb = Math.abs(separation - angle);
    if (orb <= maxOrb) return { aspect: aspect as FixedStarAspectType, orbDeg: Number(orb.toFixed(2)) };
  }
  return undefined;
}

export function findFixedStarContactsForLongitude(longitude: number) {
  return FIXED_STAR_CANON_RECORDS.flatMap(star => {
    const maxOrbDeg = star.isRoyalStar ? 5 : 2;
    const contact = majorLongitudeContact(longitude, star.firmamentLockedLongitude, maxOrbDeg);
    return contact ? [{ star, maxOrbDeg, ...contact }] : [];
  }).sort((a, b) => a.orbDeg - b.orbDeg);
}

export interface ActiveFixedStarConfiguration {
  classification: "active";
  evidenceId: string;
  body: string;
  bodyDisplay: string;
  bodySign: string;
  bodyHouse: number;
  starName: string;
  starLongitude: number;
  starDisplay: string;
  starSign: string;
  starHouse: number;
  constellation: string;
  aspect: FixedStarAspectType;
  aspectNature: string;
  orbDeg: number;
  maxOrbDeg: number;
  isRoyalStar: boolean;
  ptolemaicPlanetaryNature: string;
  traditionalMeaning: string;
  giftWhenIntegrated: string;
  nemesisOrTest: string;
  provenance: string;
}

export interface PassiveFixedStarPlacement {
  classification: "passive";
  evidenceId: string;
  starName: string;
  starLongitude: number;
  starDisplay: string;
  starSign: string;
  starHouse: number;
  constellation: string;
  isRoyalStar: boolean;
  activationOrbDegrees: number;
  ptolemaicPlanetaryNature: string;
  traditionalMeaning: string;
  provenance: string;
  exclusionReason: string;
}

export interface ClassifiedChartFixedStars {
  /**
   * Active Fixed-Star Configurations: every catalogued fixed star forming a qualifying
   * major aspect (conjunction, sextile, square, trine, opposition) to a natal planet
   * within established orb rules (5° Royal Stars, 2° other catalogued stars).
   * Activation determines inclusion across all synthesis engines.
   */
  activeConfigurations: ActiveFixedStarConfiguration[];
  /**
   * Passive Fixed-Star Placements: catalogued fixed stars occupying a natal house with
   * ZERO qualifying major aspects to any natal planet (applies equally to Royal Stars).
   * Displayed in chart fixed-star details only; excluded from synthesized readings.
   */
  passivePlacements: PassiveFixedStarPlacement[];
  /** Star names that have at least one active natal planetary aspect. */
  activeStarNames: string[];
  /** Star names that are passive placements only. */
  passiveStarNames: string[];
}

/**
 * Single authoritative Fixed-Star classification engine for Firmament.
 * Preserves existing fixed-star locked coordinates and established major-aspect orb rules
 * (5° Royal Stars, 2° other canonical stars; conjunction/sextile/square/trine/opposition).
 *
 * Activation determines inclusion. Corroboration determines interpretive emphasis.
 */
export function classifyChartFixedStars(chart: ChartResult): ClassifiedChartFixedStars {
  const natalPlanets = (chart.movingBodies ?? []).filter(
    b => b != null && Number.isFinite(b.longitude)
  );
  const frozenByName = new Map((chart.frozenStars ?? []).map(fs => [fs.name, fs]));
  const ascLon =
    chart.ascendant && Number.isFinite(chart.ascendant.longitude)
      ? normalizeLongitude(chart.ascendant.longitude)
      : undefined;

  const resolveStarHouse = (starName: string, starLon: number): number => {
    const frozen = frozenByName.get(starName);
    if (frozen && typeof frozen.house === "number" && frozen.house >= 1 && frozen.house <= 12) {
      return frozen.house;
    }
    if (chart.agentViewAvailable && ascLon != null) {
      return (Math.floor(normalizeLongitude(starLon - ascLon) / 30) % 12) + 1;
    }
    return (Math.floor(normalizeLongitude(starLon) / 30) % 12) + 1;
  };

  const activeConfigurations: ActiveFixedStarConfiguration[] = [];
  const passivePlacements: PassiveFixedStarPlacement[] = [];
  const activeStarSet = new Set<string>();
  const seenContactKeys = new Set<string>();

  for (const star of FIXED_STAR_CANON_RECORDS) {
    const starLon = normalizeLongitude(star.firmamentLockedLongitude);
    const starSign = ZODIAC_SIGNS[Math.floor(starLon / 30) % 12];
    const starHouse = resolveStarHouse(star.name, starLon);
    const maxOrbDeg = star.isRoyalStar ? 5 : 2;
    let starActivatedByPlanet = false;

    for (const planet of natalPlanets) {
      const contact = majorLongitudeContact(planet.longitude, starLon, maxOrbDeg);
      if (!contact) continue;
      starActivatedByPlanet = true;
      activeStarSet.add(star.name);
      const key = `${planet.name.toLowerCase()}::${star.name.toLowerCase()}::${contact.aspect}`;
      if (seenContactKeys.has(key)) continue;
      seenContactKeys.add(key);

      const planetLon = normalizeLongitude(planet.longitude);
      const bodySign = ZODIAC_SIGNS[Math.floor(planetLon / 30) % 12];
      activeConfigurations.push({
        classification: "active",
        evidenceId: `fixed-star-${planet.name.toLowerCase().replace(/\s+/g, "-")}-${star.name.toLowerCase().replace(/\s+/g, "-")}-${contact.aspect}`,
        body: planet.name,
        bodyDisplay: planet.display,
        bodySign,
        bodyHouse: planet.house,
        starName: star.name,
        starLongitude: starLon,
        starDisplay: formatLongitude(starLon),
        starSign,
        starHouse,
        constellation: star.constellation,
        aspect: contact.aspect,
        aspectNature: FIXED_STAR_ASPECT_MANIFESTATION[contact.aspect],
        orbDeg: contact.orbDeg,
        maxOrbDeg,
        isRoyalStar: star.isRoyalStar,
        ptolemaicPlanetaryNature: star.ptolemaicPlanetaryNature,
        traditionalMeaning: star.traditionalMeaning,
        giftWhenIntegrated: star.giftWhenIntegrated,
        nemesisOrTest: star.nemesisOrTest,
        provenance: star.provenance.sourceTitle,
      });
    }

    if (!starActivatedByPlanet) {
      passivePlacements.push({
        classification: "passive",
        evidenceId: `fixed-star-passive-${star.name.toLowerCase().replace(/\s+/g, "-")}`,
        starName: star.name,
        starLongitude: starLon,
        starDisplay: formatLongitude(starLon),
        starSign,
        starHouse,
        constellation: star.constellation,
        isRoyalStar: star.isRoyalStar,
        activationOrbDegrees: maxOrbDeg,
        ptolemaicPlanetaryNature: star.ptolemaicPlanetaryNature,
        traditionalMeaning: star.traditionalMeaning,
        provenance: star.provenance.sourceTitle,
        exclusionReason: `No qualifying major aspect (conjunction, sextile, square, trine, or opposition within ${maxOrbDeg}°) to any natal planet; passive house placement displayed in chart fixed-star details only and excluded from synthesized reading.`,
      });
    }
  }

  // Sort active configurations by exactness (tightest orb first, conjunctions slightly favored on exact ties)
  const aspectOrder: Record<FixedStarAspectType, number> = {
    conjunction: 0,
    opposition: 1,
    square: 2,
    trine: 3,
    sextile: 4,
  };
  activeConfigurations.sort(
    (a, b) =>
      a.orbDeg - b.orbDeg ||
      aspectOrder[a.aspect] - aspectOrder[b.aspect] ||
      (b.isRoyalStar ? 1 : 0) - (a.isRoyalStar ? 1 : 0)
  );

  return {
    activeConfigurations,
    passivePlacements,
    activeStarNames: Array.from(activeStarSet),
    passiveStarNames: passivePlacements.map(p => p.starName),
  };
}

export function calculateChartHermeticLots(
  chart: ChartResult,
  isDayChart: boolean
): Array<{
  lot: LotCanonRecord;
  longitude: number;
  display: string;
  sign: string;
  house: number;
  houseInterpretation: string;
}> {
  if (!chart.ascendant || !Number.isFinite(chart.ascendant.longitude)) {
    return [];
  }
  const asc = normalizeLongitude(chart.ascendant.longitude);
  const bodyLon = (name: string) => findBodyLongitude(chart.movingBodies, name);

  const sun = bodyLon("Sun");
  const moon = bodyLon("Moon");
  if (sun == null || moon == null) return [];

  const fortune = isDayChart
    ? normalizeLongitude(asc + moon - sun)
    : normalizeLongitude(asc + sun - moon);
  const spirit = isDayChart
    ? normalizeLongitude(asc + sun - moon)
    : normalizeLongitude(asc + moon - sun);

  const venus = bodyLon("Venus");
  const mercury = bodyLon("Mercury");
  const mars = bodyLon("Mars");
  const jupiter = bodyLon("Jupiter");
  const saturn = bodyLon("Saturn");

  const computed: Array<[string, number | undefined]> = [
    ["fortune", fortune],
    ["spirit", spirit],
    [
      "eros",
      venus != null
        ? isDayChart
          ? normalizeLongitude(asc + venus - spirit)
          : normalizeLongitude(asc + spirit - venus)
        : undefined,
    ],
    [
      "necessity",
      mercury != null
        ? isDayChart
          ? normalizeLongitude(asc + fortune - mercury)
          : normalizeLongitude(asc + mercury - fortune)
        : undefined,
    ],
    [
      "courage",
      mars != null
        ? isDayChart
          ? normalizeLongitude(asc + fortune - mars)
          : normalizeLongitude(asc + mars - fortune)
        : undefined,
    ],
    [
      "victory",
      jupiter != null
        ? isDayChart
          ? normalizeLongitude(asc + jupiter - spirit)
          : normalizeLongitude(asc + spirit - jupiter)
        : undefined,
    ],
    [
      "nemesis",
      saturn != null
        ? isDayChart
          ? normalizeLongitude(asc + fortune - saturn)
          : normalizeLongitude(asc + saturn - fortune)
        : undefined,
    ],
  ];

  const houseForLon = (lon: number) => {
    if (chart.agentViewAvailable && chart.ascendant) {
      return (Math.floor(normalizeLongitude(lon - asc) / 30) % 12) + 1;
    }
    return (Math.floor(normalizeLongitude(lon) / 30) % 12) + 1;
  };

  return computed
    .filter((entry): entry is [string, number] => entry[1] != null)
    .map(([id, longitude]) => {
      const lot = LOT_CANON_RECORDS[id];
      const sign = ZODIAC_SIGNS[Math.floor(longitude / 30)];
      const house = houseForLon(longitude);
      const houseRec = HOUSE_CANON_RECORDS[house];
      const houseInterpretation = houseRec
        ? `${lot.name} falls in ${sign} in House ${house} (${houseRec.traditionalTitle}), anchoring ${lot.psychologicalMeaning.toLowerCase()} within ${houseRec.coreTopics[0].toLowerCase()}.`
        : `${lot.name} falls in ${sign} in House ${house}.`;
      return {
        lot,
        longitude: Number(longitude.toFixed(4)),
        display: formatLongitude(longitude),
        sign,
        house,
        houseInterpretation,
      };
    });
}
