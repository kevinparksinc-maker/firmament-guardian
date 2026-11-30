#!/usr/bin/env python3
"""Apply to the Nov 30 Google Studio export, not the older GitHub checkout.
No ephemeris, catalog, coordinate, orb, or witness grouping changes.
Run: python3 scripts/repair_fixed_star_coverage.py /path/to/newer-app
"""
from pathlib import Path
import sys

root = Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
base = 'server/astrologyKnowledge/synthesis/'
changes = {}
def load(name):
    p = root / name
    if not p.is_file():
        raise SystemExit(f'Missing {name}. Sync/export the newer Studio source first; no files written.')
    changes[p] = p.read_text()
    return p

def replace(p, old, new):
    s = changes[p]
    if s.count(old) != 1:
        raise SystemExit(f'Unexpected source or already patched: {p.name}: {old[:100]!r}; no files written.')
    changes[p] = s.replace(old, new, 1)

f = load(base + 'fixedStarSynthesis.ts')
n = load(base + 'narrative.ts')
s = load('server/soulJourneyEngine.ts')
t = load('server/fixedStarActivation.test.ts')

# Require a local, identifiable planet/aspect/star relationship and its domain.
# Motif matching is a conservative structural check, not proof of understanding.
helper = r'''const COVERAGE_DOMAIN_CUES: Record<number, RegExp> = {
  1: /\b(?:selfhood|identity|personal direction|self-expression|independence)\b/i,
  2: /\b(?:resources|money|finances|income|material|possessions|earnings)\b/i,
  3: /\b(?:communication|learning|writing|siblings|daily drive|speaking)\b/i,
  4: /\b(?:home|family|roots|private foundation|upbringing)\b/i,
  5: /\b(?:creative|creativity|artistic|artistry|performance|performing|originality|play|children)\b/i,
  6: /\b(?:daily work|daily discipline|craft|routine|service|health|maintenance)\b/i,
  7: /\b(?:partnerships?|alliances?|contracts?|negotiations?|relationships?)\b/i,
  8: /\b(?:crisis|shared resources|shared stakes|intimacy|transformation|loss|vulnerability)\b/i,
  9: /\b(?:philosophy|beliefs|mentorship|education|cultural reach|higher learning|principles)\b/i,
  10: /\b(?:career|vocation|public authority|reputation|professional|public standing)\b/i,
  11: /\b(?:audiences?|networks?|friends|collective|community|shared aims)\b/i,
  12: /\b(?:solitude|private|inner life|subconscious|retreat|seclusion|inner sanctuary)\b/i,
};
const COVERAGE_ORDINALS = ['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const COVERAGE_ASPECT_WORDS: Record<string, string> = {
  conjunction: 'conjunct(?:ion)?', sextile: 'sextile(?:s)?',
  square: 'square(?:s)?', trine: 'trine(?:s)?',
  opposition: 'opposition|opposite|opposes',
};
function coverageEscape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function contactParagraphs(text: string, c: VerifiedFixedStarContact): string[] {
  const aspect = COVERAGE_ASPECT_WORDS[c.contactType];
  if (!aspect) return [];
  const body = coverageEscape(c.body);
  const star = coverageEscape(c.starName);
  const relation = new RegExp(`\\b(?:${body}|${star})(?:['’]s)?\\s+(?:(?:is|forms|in|a|an)\\s+)*(?:${aspect})(?:\\s+(?:to|with|the))*\\s+(?:${body}|${star})\\b`, 'gi');
  const domain = new RegExp(`\\b(?:house\\s+${c.bodyHouse}|H${c.bodyHouse}|(?:${COVERAGE_ORDINALS[c.bodyHouse]}|${c.bodyHouse}(?:st|nd|rd|th))\\s+house)\\b`, 'i');
  return text.split(/\n\s*\n/).filter(paragraph => {
    const links = [...paragraph.matchAll(relation)];
    const exactPair = links.some(m => new RegExp(`\\b${body}\\b`, 'i').test(m[0]) && new RegExp(`\\b${star}\\b`, 'i').test(m[0]));
    return exactPair && (domain.test(paragraph) || Boolean(COVERAGE_DOMAIN_CUES[c.bodyHouse]?.test(paragraph))) && /\b(?:you|your)\b/i.test(paragraph) && paragraph.trim().split(/\s+/).length >= 18;
  });
}

'''
replace(f, 'export function auditFixedStarNarrativeCoverage(', helper + 'export function auditFixedStarNarrativeCoverage(')
replace(f, '''      const text = `${sec.title}\\n${sec.text}`;
      const matchedMotifs = matchers
        .filter(m => m.regex.test(text))
        .map(m => m.label);''', '''      const linkedParagraphs = contactParagraphs(sec.text, c);
      const matchedMotifs = matchers
        .filter(m => linkedParagraphs.some(paragraph => m.regex.test(paragraph)))
        .map(m => m.label);''')
replace(f, 'g.omittedStars.includes(c.starName)', 'recordById.get(c.evidenceId)?.status === "omitted"')
replace(f, 'with ZERO raw star/planet/sign/house names in prose.', 'with each exact planet–aspect–star relationship named naturally in its own interpretive paragraph, plus the relevant life domain and concrete human meaning. Use recognizable wording such as “Mercury square Capella”. Do not treat an evidence ID or a generic keyword as interpretation.')
replace(f, 'without requiring or allowing raw star names', 'alongside the exact relationship and life domain')

replace(n, 'and never name stars, planets, signs, or houses in reader-facing prose.', 'and name each active star, planet and aspect naturally alongside the relevant life domain. Use short direct phrases like “Mercury square Capella” followed by its distinct gift, challenge and lived expression.')
replace(n, 'Keep all astrology terminology out of the reader-facing text, including the titles. Never name planets, zodiac signs, houses, degrees, aspects, fixed stars, lunar mansions or stations, bounds, faces, or Lots.', 'Keep headings natural. In prose, name exact active fixed-star relationships where they support the interpretation; explain them in everyday language and avoid unnecessary technical jargon.')
replace(n, 'keep ALL astrology terminology (including planets, signs, houses, stars, and numerology jargon) out of titles and prose', 'keep titles natural and explain each named planet–aspect–star contact in its relevant life domain using everyday language')
replace(n, 'Keep ALL astrology jargon out of titles and prose (zero star names, planet names, zodiac signs, or house names including spelled-out ordinal houses).', 'Keep titles natural; name each omitted planet–aspect–star relationship in its life-domain paragraph, then explain its gift and test in plain language.')
replace(n, 'const cleanFull = scrubNonHoraryAstrologyJargon(rawProse);', 'const cleanFull = scrubLeaks(rawProse);')
replace(n, 'const cleanText = scrubNonHoraryAstrologyJargon(\n        chunk', 'const cleanText = scrubLeaks(\n        chunk')
replace(n, 'text: cleanText || scrubNonHoraryAstrologyJargon(chunk),', 'text: cleanText || scrubLeaks(chunk),')
replace(n, '''    // Re-run audit with populated findingIds so explicitlyCitedContactCount reflects verified section citations
    if (configIntelligence) {
      fixedStarCoverageAudit = auditFixedStarNarrativeCoverage(
        generatedSections,
        configIntelligence.fixedStarSynthesisPlan
      );
    }''', '''    // Keep the original audit: inferred section links are not explicit model citations.''')

replace(s, 'import { scrubNonHoraryAstrologyJargon }', 'import { scrubLeaks, scrubNonHoraryAstrologyJargon }')
replace(s, '(ZERO astrology terminology; KEEP readable calendar years and age ranges in Chapter 5!)', '(name active planet–aspect–star relationships in natural language; KEEP readable calendar years and age ranges in Chapter 5!)')
replace(s, 'Put ALL technical astrology terms, evidence IDs, and layer keys STRICTLY inside', 'Put evidence IDs, layer keys and unnecessary technical jargon STRICTLY inside')
start = '- Keep ALL astrology terminology OUT of reader-facing prose and titles:'
line = next((line for line in changes[s].splitlines() if line.startswith(start)), None)
if line is None: raise SystemExit('Unexpected Soul Journey prompt; no files written.')
replace(s, line, '- Keep titles and summaries natural. In chapter prose, name each active planet–aspect–star relationship alongside its relevant life domain, distinct gift and challenge; explain it in plain language. Avoid other technical jargon.')
replace(s, 'no raw star names in prose, no bullet lists', 'name the exact planet–aspect–star relationship and explain its life domain; no bullet lists')
replace(s, 'NEVER name raw stars/planets/signs/houses in reader prose', 'name each active planet–aspect–star relationship naturally in its relevant domain paragraph')
replace(s, 'Keep ALL astrology terminology and ALL banned clichés out of reader-facing text', 'Keep unnecessary jargon and ALL banned clichés out of reader-facing text, but name active fixed-star relationships naturally')
replace(s, 'Keep ALL astrology jargon out of reader-facing text (zero raw star names, planet names, zodiac signs, or house names)', 'Name each omitted planet–aspect–star relationship in its relevant domain paragraph and explain it in plain language')
replace(s, 'const prose = scrubNonHoraryAstrologyJargon(asText(item.prose));', 'const prose = scrubLeaks(asText(item.prose));')

replace(t, '// Audit MUST PASS when cohesive domain-grouped prose expresses every active star\'s individual symbolic meaning (with zero raw star names!)', '// Generic motifs and even matching IDs cannot prove the specific relationships were interpreted.')
replace(t, '''    expect(fullAudit.passed).toBe(true);
    expect(fullAudit.interpretedContactCount).toBe(37);
    expect(fullAudit.omittedContactCount).toBe(0);
    expect(fullAudit.interpretedGroupCount).toBe(7);
    expect(fullAudit.coveragePercent).toBe(100);''', '''    expect(fullAudit.passed).toBe(false);
    expect(fullAudit.interpretedContactCount).toBe(0);
    expect(fullAudit.omittedContactCount).toBe(37);

    const relationalAudit = auditFixedStarNarrativeCoverage([{
      id: "specific", title: "Creative distinction",
      text: "Uranus square Antares puts your creative originality under high-stakes pressure; you can use bold experiments to improve your work rather than manufacture a crisis.",
      findingIds: [],
    }], plan);
    expect(relationalAudit.interpretedContactCount).toBe(1);
    expect(relationalAudit.contacts.find(c => c.body === "Uranus" && c.starName === "Antares")?.status).toBe("interpreted");
    expect(relationalAudit.contacts.find(c => c.body === "Moon" && c.starName === "Antares")?.status).toBe("omitted");''')

for path, content in changes.items():
    path.write_text(content)
    print('Patched', path.relative_to(root))
print('Structural coverage only: review semantic quality and run the full test/build suite.')
