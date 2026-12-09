import { describe, expect, it } from "vitest";
import { calculateChart } from "../astronomy";
import { PLACEMENT_METHODS } from "./registry";
import { buildPlacementPacket } from "./orchestrator";

describe("homepage placement synthesis", () => {
  it("builds a complete, traceable Sun packet instead of a generic caption", async () => {
    const chart = await calculateChart({
      location: "Dallas, Texas, USA",
      latitude: 32.7767,
      longitude: -96.797,
      timezone: "America/Chicago",
      date: "1986-11-20",
      time: "10:06",
      worldview: "agent",
      readingScope: "combined",
      birthTimeKnown: true,
      transitLocation: "Dallas, Texas, USA",
      transitLatitude: 32.7767,
      transitLongitude: -96.797,
      transitTimezone: "America/Chicago",
      transitDate: "2026-11-07",
      transitTime: "12:00",
    });
    const packet = buildPlacementPacket(chart, "Sun", "What does this exact Sun placement mean?");
    expect(packet.contributions).toHaveLength(PLACEMENT_METHODS.length);
    expect(packet.contributions.every(item => item.status)).toBe(true);
    expect(packet.prompt).toContain("PLACEMENT: Sun");
    expect(packet.prompt).toContain("METHOD: Vedic / Jyotish");
    expect(packet.prompt).toContain("METHOD: Genesis Astro / Pattern / Yoga");
    expect(packet.prompt).toContain("METHOD: Sefer Yetzirah / Kabbalah");
    expect(packet.prompt).toContain("Record all material relevant calculated witnesses");
    expect(packet.prompt).toContain("ALLOWED_EVIDENCE_IDS");
    expect(packet.contributions.some(item => item.method === "western" && item.result.length > 0)).toBe(true);
  });

  it("calculates Chiron, Ceres, Pallas, Juno, and Vesta alongside the 10 major planets and synthesizes all major and minor bodies", async () => {
    const chart = await calculateChart({
      location: "Dallas, Texas, USA",
      latitude: 32.7767,
      longitude: -96.797,
      timezone: "America/Chicago",
      date: "1986-11-20",
      time: "10:06",
      worldview: "agent",
      readingScope: "combined",
      birthTimeKnown: true,
      transitLocation: "Dallas, Texas, USA",
      transitLatitude: 32.7767,
      transitLongitude: -96.797,
      transitTimezone: "America/Chicago",
      transitDate: "2026-11-07",
      transitTime: "12:00",
    });

    expect(chart.movingBodies).toHaveLength(10);
    expect(chart.minorBodies?.map(body => body.name)).toEqual([
      "Chiron",
      "Ceres",
      "Pallas",
      "Juno",
      "Vesta",
    ]);

    for (const row of chart.minorBodies ?? []) {
      expect(Number.isFinite(row.longitude)).toBe(true);
      expect(row.longitude).toBeGreaterThanOrEqual(0);
      expect(row.longitude).toBeLessThan(360);
      expect(row.display).toMatch(/\d+°/);
      expect(row.house).toBeGreaterThanOrEqual(1);
      expect(row.house).toBeLessThanOrEqual(12);
      expect(row.overlay?.nakshatra).toBeTruthy();
      expect(row.xyz).toBeTruthy();
    }

    const expandedBodies = [
      "Mercury",
      "Venus",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
      "Pluto",
      "Chiron",
      "Ceres",
      "Pallas",
      "Juno",
      "Vesta",
    ];

    for (const body of expandedBodies) {
      const packet = buildPlacementPacket(chart, body);
      expect(packet.body).toBe(body);
      expect(packet.contributions).toHaveLength(PLACEMENT_METHODS.length);
      expect(packet.includedMethods.length).toBeGreaterThan(0);
      expect(packet.prompt).toContain(`PLACEMENT: ${body}`);
    }

    // Back-compat: charts missing minorBodies still synthesize minor bodies via on-the-fly calculation
    const staleChart = { ...chart, minorBodies: undefined };
    const chironPacket = buildPlacementPacket(staleChart, "Chiron");
    expect(chironPacket.body).toBe("Chiron");
    expect(chironPacket.includedMethods.length).toBeGreaterThan(0);

    // Clear birth-time message when angles are absent
    const chartWithoutAngles = { ...chart, ascendant: null, descendant: null };
    expect(() => buildPlacementPacket(chartWithoutAngles, "Descendant")).toThrow(/exact birth time/i);
  });
});
