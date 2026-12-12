export const APP_DIRECTORY = [
  { href: "/chart", title: "Birth Chart", description: "Calculated wheel, North Indian chart, equal houses, planets, fixed stars and Hermetic Lots", group: "Your Chart" },
  { href: "/reading", title: "Personal Reading", description: "Chart synthesis, explanations, story mode and supporting evidence", group: "Knowledge" },
  { href: "/guide", title: "Canon & Celestial Guide", description: "Explore traditional chart evidence, Vedic and Western methods and celestial discoveries", group: "Knowledge" },
  { href: "/life-story", title: "Life Story & Karmic Evolution", description: "Chronological chapters, planetary cycles and human experience", group: "Timing" },
  { href: "/energy", title: "Current Energy", description: "Natal contacts, current sky and transit interpretation", group: "Timing" },
  { href: "/horary", title: "Horary Chamber", description: "Ask a question and examine the calculated moment chart", group: "Tools" },
  {
    href: "/profiles",
    title: "Saved profiles",
    description: "Open, switch, or manage your birth profiles",
    group: "Your Chart",
  },
  {
    href: "/history",
    title: "Saved charts & readings",
    description: "Revisit charts and readings saved to your account",
    group: "Your Chart",
  },
  {
    href: "/synastry",
    title: "Synastry",
    description: "Compare two birth charts side by side",
    group: "Your Chart",
  },
  {
    href: "/forecast",
    title: "Harmonic Flow Clock",
    description: "24-hour energy forecast in calculated 30-minute steps",
    group: "Timing",
  },
  {
    href: "/transit-sky",
    title: "Independent transit sky",
    description: "Cast an energy chart for any time and place",
    group: "Timing",
  },
  {
    href: "/sky",
    title: "Sky map",
    description: "Explore the interactive celestial sphere",
    group: "Tools",
  },
  {
    href: "/zodiac-readings",
    title: "Twelve Gates",
    description: "Explore zodiac sectors and their meanings",
    group: "Tools",
  },
  {
    href: "/sports-lab",
    title: "Sports Simulation Lab",
    description: "Matchup predictions with symbolic method scores and evidence",
    group: "Tools",
  },
] as const;

export function searchDirectory(query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return APP_DIRECTORY.filter(item =>
    terms.every(term =>
      `${item.title} ${item.description} ${item.group}`
        .toLowerCase()
        .includes(term)
    )
  );
}
