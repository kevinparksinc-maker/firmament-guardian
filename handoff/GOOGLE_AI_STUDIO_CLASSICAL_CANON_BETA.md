# The Absolute 2.0 — Google AI Studio handoff and private beta

## Import
Repository: https://github.com/kevinparksinc-maker/the-Absolute2.0
Target branch: main (after the classical-canon-local-synthesis change is merged).
Use this repository as the source of truth; do not overwrite it with an older export. Configure server-side model credentials through secrets/environment settings, not in GitHub or client bundles.

## Included
- docs/vedic-canon/texts: full imported OCR files for Brihat Jataka (1905 English) and Saravali (1907 Sanskrit), with source and coverage ledger.
- docs/vedic-canon/research: 193 research candidates, NOT approved as runtime rules.
- server/astrologyKnowledge/canon/classicalBhavaPhala.ts: 54 initial executable source-attributed house-result rules, including explicit classical cross-references.
- Existing methodRules.ts: matches local natal occupancy and requires actual house and planet evidence IDs before attaching the rule. Do not apply natal rules to transit houses or God View sectors.
- registry.ts: source registration.
- master-interpreter.ts: local-Canon-first, classical results before narrative synthesis, plain-language delivery.
- classicalBhavaPhala.test.ts: initial unit tests.

## Engineering requirements
1. Install dependencies using the repository's established package manager. Run npm run check, npm test, npm run build (or the equivalent package-manager commands). Resolve actual errors without replacing the calculation framework. The prior session could not clone the repo or execute these checks; no CI run was present.
2. Trace Birth Chart, focused planet/house/aspect, Energy Read, Dasha, and Orrery through the shared interpretation path. Verify which routes actually receive the new evidence. Do not claim coverage until tested. Horary requires its own appropriate doctrine and must retain its existing judgment.
3. Test a known Venus in local house 10 chart: the evidence should include Brihat Jataka XX.8 referring to XX.7, with both planet-venus and house-10 IDs. Verify mixed/adverse evidence is retained. A missing local horizon, unrelated transit, or missing match must not fabricate a doctrine. Check all 12 houses including empty houses, source references, focus retention, and reading consistency.
4. Keep astronomical calculations and established Equal House/fixed-firmament framework unchanged. No additional runtime web searches or astrology knowledge API calls for locally supported rules. Audit existing runtime external calls before removing any; preserve necessary calculation and model provider integrations. AI synthesizes supplied facts and applicable local doctrines only. Keep full source and evidence accessible, but do not pass entire books to the model for each reading.
5. Preserve independent placement, planet, aspect, house, life-domain, and timing stories and integrate them into a coherent whole-chart story. Do not invent events or force historical claims to match an individual. The archive must preserve source history; narrative must distinguish symbolic doctrine and lived experience.
6. Finish the remaining classical source acquisition, licensing, OCR/translation review and rule extraction incrementally. 54 rules are not complete coverage. The Sanskrit Phaladipika retrieval utility is unexecuted. Do not load unreviewed research candidates directly into runtime.
7. Smoke-test on Android/mobile, especially Orrery navigation, loading/error recovery, repeated readings, and session persistence. Check authentication, personal data handling, server-side secret protection and model rate limits before issuing a private beta URL. Never expose credentials or tester birth data in the public repository.
8. Report actual test results, route coverage, unresolved problems and the deployed commit. Do not claim production readiness just because the build compiles.

## Private beta: two testers
Invite each tester to enter their own birth details with consent; allow approximate or unknown time to be clearly marked and restrict time-dependent interpretation appropriately. Explain the app presents traditional symbolic teachings, not verified predictions. Ask them to explore independently without telling them which traits they should recognize. Do not require sensitive disclosure or publish their data.

Give each tester the same questions:
- Which specific readings fit your experience? Give an example if comfortable.
- Which readings did not fit or felt too general?
- Did the app explain why a reading was produced in language you understood?
- Did the planet, aspect and house stories connect coherently to the overall reading?
- Did any statement seem overly certain, confusing, offensive, repetitive or unsupported?
- Did anything crash, hang, reload, or fail to save? Which device/page/action?
- What would make you return to the app?

Record voluntary feedback separately under anonymous tester IDs, with build commit and route (not birth data or names in GitHub). Two participants are usability and qualitative feedback, not statistical validation of astrology. Fix functional blockers before wider release.
