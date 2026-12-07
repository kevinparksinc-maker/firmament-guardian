import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { calculateChart } from "./astronomy";
import {
  ALL_SUPPORTED_BODY_NATURES,
  buildFrameRelationship,
  translationFor,
} from "./astrologyCore";
import { calculateHoraryChart, type HoraryInput } from "./horary";
import { calculateTraditionalHorary } from "./horaryTraditional";
import { translateHoraryToGroqRequest } from "./services/groqHoraryService";
import { FIXED_STARS } from "../shared/hybrid";
import { polarPoint } from "../client/src/lib/chartGeometry";
import { HoraryOrrery } from "../client/src/components/HoraryOrrery";

const MALFORMED_PATTERNS = [
  "the body's distinctive function",
  "acts through its distinctive function",
  "distinctive effects in daily life",
  "an unclassified field",
  "an unclassified channel",
  "traditional fixed-star nature",
  "fixed-star emphasis requiring contextual interpretation",
];

const baseInput: HoraryInput = {
  question: "Will the contract negotiation close cleanly this month?",
  subject: "querent",
  topicHouse: 7,
  location: "New York, NY, USA",
  latitude: 40.7128,
  longitude: -74.006,
  timezone: "America/New_York",
  date: "2026-06-15",
  time: "14:20",
};

const natalProfile = {
  location: "Dallas, TX, USA",
  latitude: 32.7767,
  longitude: -96.797,
  timezone: "America/Chicago",
  date: "1986-11-20",
  time: "10:06",
};

describe("Horary Integrity Upgrade — 1. Evidence Repair", () => {
  it("produces zero malformed fallback descriptions across every body, minor body, angle, node, and all 30 fixed stars in a full chart", async () => {
    const chart = await calculateChart({
      ...natalProfile,
      transitLocation: baseInput.location,
      transitLatitude: baseInput.latitude,
      transitLongitude: baseInput.longitude,
      transitTimezone: baseInput.timezone,
      transitDate: baseInput.date,
      transitTime: baseInput.time,
      worldview: "agent-vs-god",
      readingScope: "combined",
    });

    const rows = [
      ...chart.movingBodies,
      ...(chart.minorBodies ?? []),
      ...(chart.ascendant ? [chart.ascendant] : []),
      ...(chart.descendant ? [chart.descendant] : []),
      ...(chart.midheaven ? [chart.midheaven] : []),
      ...(chart.imumCoeli ? [chart.imumCoeli] : []),
      chart.northNode,
      chart.southNode,
      ...chart.frozenStars,
      ...chart.godPlacements,
      ...chart.transits,
    ];

    expect(rows.length).toBeGreaterThan(50);

    for (const row of rows) {
      expect(row.frameRelationship, `Missing frameRelationship for ${row.name}`).toBeDefined();
      expect(row.frameRelationship?.supported, `Expected ${row.name} to be supported`).toBe(true);
      const combined = `${row.frameRelationship!.translation} ${row.frameRelationship!.synthesis}`;
      for (const bad of MALFORMED_PATTERNS) {
        expect(combined, `Malformed fallback "${bad}" found in ${row.name}`).not.toContain(bad);
      }
    }
  });

  it("supports all 30 fixed stars, angles, nodes, minor bodies, and Arabic Lots with distinct semantics", () => {
    const requiredBodies = [
      "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto",
      "Ascendant", "Descendant", "Midheaven", "Imum Coeli",
      "North Node", "South Node",
      "Chiron", "Ceres", "Pallas", "Juno", "Vesta",
      "Lot of Fortune", "Lot of Spirit", "Lot of Eros", "Lot of Necessity",
      "Lot of Courage", "Lot of Victory", "Lot of Nemesis",
      ...FIXED_STARS.map(([name]) => name),
    ];

    for (const body of requiredBodies) {
      const result = translationFor(body, 4, 10);
      expect(result.supported, `${body} should have canonical semantics`).toBe(true);
      expect(ALL_SUPPORTED_BODY_NATURES[body]).toBeDefined();
      for (const bad of MALFORMED_PATTERNS) {
        expect(result.translation).not.toContain(bad);
        expect(result.synthesis).not.toContain(bad);
      }
    }
  });

  it("explicitly flags unsupported bodies and invalid house indices instead of fabricating symbolism", () => {
    const unknownBody = buildFrameRelationship(3, 9, "HypotheticalBodyX");
    expect(unknownBody.supported).toBe(false);
    expect(unknownBody.translation).toContain("no canonical semantic profile");
    expect(unknownBody.translation).not.toContain("distinctive function");

    const invalidHouse = translationFor("Sun", 0, 13);
    expect(invalidHouse.supported).toBe(false);
    expect(invalidHouse.translation).toContain("Unsupported house-frame translation");
  });
});

describe("Horary Integrity Upgrade — 2. Orrery Geometry & Explanation", () => {
  it("projects zodiac longitudes counterclockwise with Aries at top, Cancer left, Libra bottom, Capricorn right", () => {
    const top = polarPoint(0, 100, 200);
    const left = polarPoint(90, 100, 200);
    const bottom = polarPoint(180, 100, 200);
    const right = polarPoint(270, 100, 200);

    expect(top.x).toBeCloseTo(200, 4);
    expect(top.y).toBeCloseTo(100, 4);
    expect(left.x).toBeCloseTo(100, 4);
    expect(left.y).toBeCloseTo(200, 4);
    expect(bottom.x).toBeCloseTo(200, 4);
    expect(bottom.y).toBeCloseTo(300, 4);
    expect(right.x).toBeCloseTo(300, 4);
    expect(right.y).toBeCloseTo(200, 4);
  });

  it("explains shared celestial coordinates and distinct house boundaries in HoraryOrrery with counterclockwise sign coordinates", async () => {
    const chart = await calculateHoraryChart({ ...baseInput, natal: natalProfile });
    const html = renderToStaticMarkup(
      React.createElement(HoraryOrrery, {
        natal: chart.natalChart,
        transit: chart.transitChart,
        god: chart.godChart,
        questionHouses: chart.houses,
      })
    );

    expect(html).toContain("All three rings share the same celestial coordinate system, but they do not share the same house boundaries");
    expect(html).toContain("0° Aries at the top");
    expect(html).toContain("Cancer on the left");
    expect(html).toContain("Libra at the bottom");
    expect(html).toContain("Capricorn on the right");

    // Extract ARI (15°), CAN (105°), LIB (195°), CAP (285°) label coordinates from the rendered SVG
    const coords = (label: string) => {
      const m = html.match(new RegExp(`<text x="([^"]+)" y="([^"]+)"[^>]*>${label}</text>`));
      expect(m, `Missing ${label} text node`).not.toBeNull();
      return { x: Number(m![1]), y: Number(m![2]) };
    };
    const ari = coords("ARI");
    const can = coords("CAN");
    const lib = coords("LIB");
    const cap = coords("CAP");
    // Center is (330, 330): ARI near top (y < 100), CAN on left (x < 100), LIB near bottom (y > 560), CAP on right (x > 560)
    expect(ari.y).toBeLessThan(100);
    expect(can.x).toBeLessThan(100);
    expect(lib.y).toBeGreaterThan(560);
    expect(cap.x).toBeGreaterThan(560);
  });
});

describe("Horary Integrity Upgrade — 3. Traditional Horary Doctrines & Complete Evidence", () => {
  const signs = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
  const rulers = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
  const houses = signs.map((sign, i) => ({ house: i + 1, longitude: i * 30, sign, ruler: rulers[i] }));

  it("detects frustration, refranation, collection without direct aspect, cazimi, Via Combusta, and accurate cadent houses", () => {
    const placements = [
      { name: "Sun", longitude: 120, house: 5, speed: 0.95, sign: "Leo" },
      { name: "Moon", longitude: 205, house: 8, speed: 13.0, sign: "Libra" }, // Via Combusta + House 8 (succedent, NOT cadent)
      { name: "Mercury", longitude: 120.1, house: 5, speed: 1.4, sign: "Leo" }, // Cazimi (0.1° from Sun)
      { name: "Venus", longitude: 50, house: 3, speed: 1.2, sign: "Taurus" }, // House 3 (cadent)
      { name: "Mars", longitude: 0, house: 1, speed: 0.6, sign: "Aries" },
      { name: "Jupiter", longitude: 250, house: 9, speed: 0.1, sign: "Sagittarius" },
      { name: "Saturn", longitude: 280, house: 1, speed: 0.03, sign: "Capricorn" }, // Saturn in 1st
    ];

    // Frustration & Refranation scenario
    const withInterruptions = calculateTraditionalHorary({
      ascendant: { name: "Ascendant", longitude: 0, house: 1 },
      houses,
      placements,
      querentRuler: "Mars",
      subjectRuler: "Mars",
      topicRuler: "Venus",
      questionRuler: "Mars",
      referenceUtc: "2026-01-01T00:00:00.000Z",
      lookahead: {
        windowDays: 90,
        moonWindowDays: 3,
        upcomingAspects: [
          // Slower significator (Mars) hits Jupiter BEFORE faster (Venus) reaches Mars -> frustration
          { first: "Mars", second: "Jupiter", aspect: "trine", exactAtUtc: "2026-01-03T00:00:00.000Z", exactAtLocal: "Jan 3, 2026" },
          { first: "Mars", second: "Venus", aspect: "sextile", exactAtUtc: "2026-01-06T00:00:00.000Z", exactAtLocal: "Jan 6, 2026" },
        ],
        stations: [
          // Venus stations before Jan 6 perfection -> refranation
          { planet: "Venus", turns: "retrograde", atUtc: "2026-01-04T00:00:00.000Z", atLocal: "Jan 4, 2026" },
        ],
      },
    });

    expect(withInterruptions.perfection.some(p => p.type === "frustration")).toBe(true);
    expect(withInterruptions.perfection.some(p => p.type === "refranation")).toBe(true);
    expect(withInterruptions.radicality.status).toBe("caution");
    expect(withInterruptions.radicality.considerations.some(c => c.includes("Saturn is in the 1st house"))).toBe(true);
    expect(withInterruptions.radicality.considerations.some(c => c.includes("Via Combusta"))).toBe(true);

    const moonDig = withInterruptions.dignities.find(d => d.planet === "Moon")!;
    expect(moonDig.debilities).not.toContain("cadent house");
    const venusDig = withInterruptions.dignities.find(d => d.planet === "Venus")!;
    expect(venusDig.debilities).toContain("cadent house");
    const mercDig = withInterruptions.dignities.find(d => d.planet === "Mercury")!;
    expect(mercDig.accidental.some(a => a.includes("cazimi"))).toBe(true);
    expect(mercDig.debilities).not.toContain("combust");

    // Collection of light WITHOUT any direct aspect between Mars and Venus
    const withCollectionOnly = calculateTraditionalHorary({
      ascendant: { name: "Ascendant", longitude: 0, house: 1 },
      houses,
      placements,
      querentRuler: "Mars",
      subjectRuler: "Mars",
      topicRuler: "Venus",
      questionRuler: "Mars",
      referenceUtc: "2026-01-01T00:00:00.000Z",
      lookahead: {
        windowDays: 90,
        moonWindowDays: 3,
        upcomingAspects: [
          { first: "Mars", second: "Saturn", aspect: "square", exactAtUtc: "2026-01-04T00:00:00.000Z", exactAtLocal: "Jan 4, 2026" },
          { first: "Venus", second: "Saturn", aspect: "trine", exactAtUtc: "2026-01-05T00:00:00.000Z", exactAtLocal: "Jan 5, 2026" },
        ],
        stations: [],
      },
    });
    expect(withCollectionOnly.perfection.some(p => p.type === "collection")).toBe(true);
  });

  it("gives the synthesizer full structured Horary evidence both with and without a natal profile while keeping the question chart primary", async () => {
    const withoutNatal = await calculateHoraryChart(baseInput);
    const withNatal = await calculateHoraryChart({ ...baseInput, natal: natalProfile });

    for (const chart of [withoutNatal, withNatal]) {
      expect(chart.questionChart).toBeDefined();
      expect(chart.questionChart!.utc).toBe(chart.askedAt);
      for (const bad of MALFORMED_PATTERNS) {
        expect(chart.evidenceText).not.toContain(bad);
        expect(chart.judgmentEvidenceText).not.toContain(bad);
      }
      const req = translateHoraryToGroqRequest(chart);
      expect(req.radicality).toBeDefined();
      expect(req.significators.dignities.length).toBeGreaterThan(0);
      expect(req.threeWheels.transitMoment.applyingAspects).toBeDefined();
      expect(req.threeWheels.transitMoment.separatingAspects).toBeDefined();
      expect(req.threeWheels.transitMoment.interruptions).toBeDefined();
      expect(req.threeWheels.transitMoment.fixedStars).toBeDefined();
      expect(req.threeWheels.transitMoment.timing).toBeDefined();
    }

    expect(translateHoraryToGroqRequest(withoutNatal).threeWheels.natalFoundation?.present).toBe(false);
    expect(translateHoraryToGroqRequest(withNatal).threeWheels.natalFoundation?.present).toBe(true);
  });
});
