import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { calculateHoraryChart, type HoraryInput } from "./horary";
import {
  buildHoraryEvidenceMap,
  linkReadingToEvidence,
} from "../shared/horaryEvidenceMap";
import { HoraryOrrery } from "../client/src/components/HoraryOrrery";
import { HoraryReadingExperience } from "../client/src/components/HoraryReadingExperience";

const BASE_MOMENT = {
  location: "Las Vegas, Nevada",
  latitude: 36.1699,
  longitude: -115.1398,
  timezone: "America/Los_Angeles",
  date: "2026-11-04",
  time: "12:00",
};

const SAMPLE_NATAL = {
  location: "Dallas, Texas",
  latitude: 32.7767,
  longitude: -96.797,
  timezone: "America/Chicago",
  date: "1986-11-20",
  time: "10:06",
};

const SAMPLE_READING = [
  "## The Answer\n\nYou have real momentum here, though one clear hurdle asks you to slow down and verify the terms before committing.",
  "## What Is Happening\n\nRecent conversations already set the background in motion, while personal instincts are pulling you to move quickly despite lingering caution.",
  "## What Happens Next\n\nOver the next stage, an applying opening brings the two sides back into focus once a short delay clears.",
  "## What This Means for You\n\nKeep your integrity front and center, stick to the facts, and act once the terms are plain.",
].join("\n\n");

describe("Interactive Orrery Evidence Visualization Upgrade", () => {
  it("produces distinct question-specific house and significator highlights across relationship, finance, career, family, and personal questions", async () => {
    const scenarios: Array<{ label: string; input: HoraryInput; expectedHouse: number }> = [
      {
        label: "relationships",
        input: { ...BASE_MOMENT, question: "Will my partner and I reconcile this season?", subject: "querent", topicHouse: 7 },
        expectedHouse: 7,
      },
      {
        label: "finances",
        input: { ...BASE_MOMENT, question: "Will the money owed to me arrive this month?", subject: "querent", topicHouse: 2 },
        expectedHouse: 2,
      },
      {
        label: "career",
        input: { ...BASE_MOMENT, question: "Will I receive the leadership promotion I applied for?", subject: "querent", topicHouse: 10 },
        expectedHouse: 10,
      },
      {
        label: "family",
        input: { ...BASE_MOMENT, question: "Will my mother's house sale close smoothly?", subject: "other", subjectHouse: 4, topicHouse: 4 },
        expectedHouse: 7, // 4th from the 4th = House 7
      },
      {
        label: "personal",
        input: { ...BASE_MOMENT, question: "What does my personal creative project need to succeed?", subject: "querent", topicHouse: 5 },
        expectedHouse: 5,
      },
    ];

    const primaryHouseSignatures = new Set<string>();
    const primaryPlanetSignatures = new Set<string>();

    for (const scenario of scenarios) {
      const chart = await calculateHoraryChart(scenario.input);
      expect(chart.evidenceMap).toBeDefined();
      const map = chart.evidenceMap!;

      expect(chart.actualTopicHouse).toBe(scenario.expectedHouse);
      expect(map.primaryHouseNumbers).toContain(1);
      expect(map.primaryHouseNumbers).toContain(scenario.expectedHouse);
      expect(map.primaryPlanetNames).toContain(chart.querentRuler);
      expect(map.primaryPlanetNames).toContain(chart.topicRuler);
      expect(map.primaryPlanetNames).toContain("Moon");

      // Not every house or planet is illuminated as primary
      expect(map.primaryHouseNumbers.length).toBeLessThanOrEqual(3);
      const backgroundItems = map.items.filter(i => i.tier === "background");
      expect(backgroundItems.length).toBeGreaterThan(0);

      // Every highlighted witness matches an actual calculated item in the chart
      const placementNames = new Set(chart.placements.map(p => p.name));
      for (const item of map.items) {
        if (item.kind === "planet") {
          expect(placementNames.has(item.planetName!)).toBe(true);
        }
        if (item.kind === "house") {
          expect(item.houseNumber).toBeGreaterThanOrEqual(1);
          expect(item.houseNumber).toBeLessThanOrEqual(12);
        }
        if (item.kind === "fixed_star") {
          const matched = chart.traditional.fixedStars.find(
            s => s.star === item.starName && s.planet === item.planetName && s.aspect === item.aspectMeta?.aspect
          );
          expect(matched).toBeDefined();
        }
      }

      primaryHouseSignatures.add(map.primaryHouseNumbers.join(","));
      primaryPlanetSignatures.add([...map.primaryPlanetNames].sort().join(","));
    }

    // Distinct questions illuminate distinct house configurations
    expect(primaryHouseSignatures.size).toBe(5);
    expect(primaryPlanetSignatures.size).toBeGreaterThanOrEqual(3);
  });

  it("enforces canonical fixed-star rules: five major aspects only, Royal Stars <= 5 deg, Non-Royal Stars <= 2 deg", async () => {
    const chart = await calculateHoraryChart({
      ...BASE_MOMENT,
      question: "Will this leadership role move forward?",
      subject: "querent",
      topicHouse: 10,
    });

    const allowedAspects = new Set(["conjunction", "sextile", "square", "trine", "opposition"]);
    const royalStars = new Set(["Aldebaran", "Regulus", "Antares", "Fomalhaut"]);

    for (const star of chart.traditional.fixedStars) {
      expect(allowedAspects.has(star.aspect)).toBe(true);
      const expectedMax = royalStars.has(star.star) ? 5 : 2;
      expect(star.maxOrb).toBe(expectedMax);
      expect(star.isRoyalStar).toBe(royalStars.has(star.star));
      expect(star.orb).toBeLessThanOrEqual(expectedMax);
    }
  });

  it("keeps natal contacts strictly absent when no natal profile is supplied and present when supplied", async () => {
    const withoutNatal = await calculateHoraryChart({
      ...BASE_MOMENT,
      question: "Will the partnership agreement hold?",
      subject: "querent",
      topicHouse: 7,
    });
    const withNatal = await calculateHoraryChart({
      ...BASE_MOMENT,
      question: "Will the partnership agreement hold?",
      subject: "querent",
      topicHouse: 7,
      natal: SAMPLE_NATAL,
    });

    expect(withoutNatal.evidenceMap!.hasNatal).toBe(false);
    expect(withoutNatal.evidenceMap!.items.some(i => i.kind === "natal_contact")).toBe(false);
    expect(
      withoutNatal.evidenceMap!.uncalculatedNotes.some(note =>
        note.toLowerCase().includes("not calculated")
      )
    ).toBe(true);

    expect(withNatal.evidenceMap!.hasNatal).toBe(true);
    const natalContacts = withNatal.evidenceMap!.items.filter(i => i.kind === "natal_contact");
    expect(natalContacts.length).toBeGreaterThan(0);
    for (const item of natalContacts) {
      expect(item.sourceLayer).toBe("natal_supplement");
    }

    // Question-moment primary houses and significators remain identical regardless of natal profile
    expect(withNatal.evidenceMap!.primaryHouseNumbers).toEqual(withoutNatal.evidenceMap!.primaryHouseNumbers);
    expect(withNatal.evidenceMap!.primaryPlanetNames).toEqual(withoutNatal.evidenceMap!.primaryPlanetNames);
  });

  it("links every interpretation paragraph strictly to verified witness IDs from the calculated evidence map", async () => {
    const chart = await calculateHoraryChart({
      ...BASE_MOMENT,
      question: "Will the career move work out this quarter?",
      subject: "querent",
      topicHouse: 10,
      natal: SAMPLE_NATAL,
    });
    const map = chart.evidenceMap ?? buildHoraryEvidenceMap(chart);
    const validIds = new Set(map.items.map(i => i.id));
    const sections = linkReadingToEvidence(SAMPLE_READING, map);

    expect(sections).toHaveLength(4);
    for (const section of sections) {
      expect(section.paragraphs.length).toBeGreaterThan(0);
      for (const p of section.paragraphs) {
        expect(p.witnessIds.length).toBeGreaterThan(0);
        for (const id of p.witnessIds) {
          expect(validIds.has(id)).toBe(true);
        }
      }
    }
  });

  it("renders the 7-step Horary reading sequence with the illuminated 3-layer Orrery above the written answer and preserves JSON round-trip state", async () => {
    const chart = await calculateHoraryChart({
      ...BASE_MOMENT,
      question: "Will the financial deal close on fair terms?",
      subject: "querent",
      topicHouse: 2,
      natal: SAMPLE_NATAL,
    });

    // Simulate save + reopen JSON round-trip
    const reopenedChart = JSON.parse(JSON.stringify(chart));
    expect(reopenedChart.evidenceMap.primaryHouseNumbers).toEqual(chart.evidenceMap!.primaryHouseNumbers);
    expect(reopenedChart.evidenceMap.items.length).toBe(chart.evidenceMap!.items.length);

    const html = renderToStaticMarkup(
      React.createElement(HoraryReadingExperience, {
        chart: reopenedChart,
        reading: SAMPLE_READING,
        filterMode: "relevant",
        onFilterModeChange: () => {},
        selectedWitnessId: "planet:transit:moon",
        onSelectWitness: () => {},
        activeParagraphId: null,
        onSelectParagraph: () => {},
      })
    );

    const idxQuestion = html.indexOf("01. Question Under Examination");
    const idxOrrery = html.indexOf("Three-Layer Celestial Evidence Map");
    const idxAnswer = html.indexOf("03. Direct Answer");
    const idxInterpretation = html.indexOf("04. Synthesized Interpretation");
    const idxHierarchy = html.indexOf("05. Evidence Hierarchy");
    const idxTiming = html.indexOf("06. Timing");
    const idxTechnical = html.indexOf("07. Complete Technical Evidence");

    expect(idxQuestion).toBeGreaterThan(-1);
    expect(idxOrrery).toBeGreaterThan(idxQuestion);
    expect(idxAnswer).toBeGreaterThan(idxOrrery);
    expect(idxInterpretation).toBeGreaterThan(idxAnswer);
    expect(idxHierarchy).toBeGreaterThan(idxInterpretation);
    expect(idxTiming).toBeGreaterThan(idxHierarchy);
    expect(idxTechnical).toBeGreaterThan(idxTiming);

    // Visual language legend & interactive controls present
    expect(html).toContain("Visual evidence legend");
    expect(html).toContain("Question-relevant");
    expect(html).toContain("All placements");
    expect(html).toContain("Primary");
    expect(html).toContain("Supporting");
    expect(html).toContain("Contradictory");
    expect(html).toContain("Natal-to-present");
    expect(html).toContain("Fixed stars");
    expect(html).toContain("Evidence inspector");
    expect(html).toContain("POLARIS");

    // Verify standalone HoraryOrrery still renders cleanly with visual legend & filters
    const orreryHtml = renderToStaticMarkup(
      React.createElement(HoraryOrrery, {
        natal: chart.natalChart,
        transit: chart.transitChart,
        god: chart.godChart,
        questionHouses: chart.houses,
        chart,
      })
    );
    expect(orreryHtml).toContain("All three rings share the same celestial coordinate system");
    expect(orreryHtml).toContain("orrery-arrow-green");
    expect(orreryHtml).toContain("orrery-arrow-red");
  });
});
