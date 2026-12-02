import { chineseMansionAtLongitude } from "../../shared/lunar-mansion-framework";
import {
  CHINESE_MANSIONS,
  CUSTOM_XIU_REFLECTIONS,
} from "../astrologyKnowledge/canon/chineseMansions28";
import type { PlacementAdapter } from "./types";

export const chineseXiu: PlacementAdapter = context => {
  const lon = context.row?.longitude;
  if (!Number.isFinite(lon)) {
    return {
      method: "chineseXiu",
      label: "Chinese 28 Xiu (Custom Projection)",
      status: "no-result",
      relation: "unavailable",
      result: [],
      sourceTrace: [],
      reason:
        "No finite canonical longitude was supplied for Chinese 28 Xiu projection.",
    };
  }
  const projected = chineseMansionAtLongitude(lon);
  const record = CHINESE_MANSIONS[projected.mansionIndex];
  const reflection =
    CUSTOM_XIU_REFLECTIONS[projected.mansionIndex] ??
    "Reflective imagery derived from the mansion name.";
  const slug = context.body.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const starNote =
    record && record.determinativeStar !== projected.determinativeStar
      ? `${projected.determinativeStar} (Han table) / ${record.determinativeStar} (classical register)`
      : projected.determinativeStar;
  return {
    method: "chineseXiu",
    label: "Chinese 28 Xiu (Custom Projection)",
    status: "included",
    relation: "contextual",
    evidenceIds: [`chinese-xiu-${slug}`],
    result: [
      `${context.body} at ${context.row.display} (${lon.toFixed(2)}°) maps to Xiu #${record?.index ?? projected.mansionIndex + 1} ${projected.mansion}${record?.hanzi ? ` (${record.hanzi})` : ""} in the ${record?.quadrant ?? "FOUR_SYMBOLS"} quadrant (determinative star: ${starNote}). Custom symbolic reflection: ${reflection}.`,
    ],
    sourceTrace: [
      "Firmament 28 Xiu Custom Proportional Projection (Jiǎo/Spica = 180°, counterclockwise, normalized Han widths) · 28-xiu-four-symbols",
    ],
    reason:
      "Custom symbolic association using normalized Han widths anchored at Jiǎo/Spica (180°), not verified historical equatorial natal doctrine.",
  };
};
