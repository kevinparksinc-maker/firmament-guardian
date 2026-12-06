# The Absolute — Application Integration & Pre-Launch Ledger

Authoritative integration and readiness audit covering every route, astronomical and traditional calculation engine, knowledge system, evidence-transport pipeline, UI surface, security gate, and archive path.

## 1. Astronomical & Calculation Core

- **Engine**: `server/astronomy.ts` — Fixed-firmament Cartesian XYZ calculation anchored to `0° Aries` without precession, obliquity tilt, tropical/sidereal drift, or J2000 re-centering.
- **Houses & Angles**: Sunrise-anchored Ascendant (`15°/hr` solar motion) with Equal House cusps, plus topocentric lunar parallax adjustment for Agent View and fixed 0° Aries houses for God View.
- **Aspects & Orbs**: Major aspects only for Energy Read (`shared/energyScoring.ts`, `shared/chartRules.ts`), harmonious conjunction classification, and dual transit-to-natal + independent-sky comparison (`calculateIndependentEnergyRead`).
- **Fixed Stars**: 30 fixed-star catalog (`shared/energyStarsAndLots.ts` & `server/astronomy.ts`) with active vs. passive rules (`5°` orb for Royal Watchers, `2°` orb for non-Royal fixed stars); active stars support rather than dominate prose, passive stars stay in the evidence ledger.
- **Chinese 28 Xiu**: `shared/lunar-mansion-framework.ts` — 180°-anchored counterclockwise custom projection starting from Jiao (Spica at `180°`).
- **Vedic Subsystems**: `server/vedic.ts` & `server/astrologyKnowledge/canon/` — Nakshatras & Padas, Vedic Yogas, Chara Karakas, Graha & Rasi Drishti, Divisional Charts (`D1`, `D2`, `D3`, `D9`, `D10`), Shadbala & Bhava Bala, SAV & BAV (`337` checksum), and Vimshottari Mahadasha/Antardasha.

## 2. 23-Layer Knowledge Registry Status

Tracked via `server/lifeStoryEngine.ts` (`runAstrologyEngineAudit`) and `server/astrologyKnowledge/registry.ts`:

| # | Knowledge System | Calculation & Storage | Transport & Interpretation | Status |
|---|---|---|---|---|
| 1 | Planetary positions, signs, degrees & houses | `server/astronomy.ts` | Full `ChartResult` & `CompletePlacementsTable` | Implemented & Verified |
| 2 | Essential & accidental dignities | `server/astrologyKnowledge/canon/` | Synthesized in `readingBridge.ts` & placement synthesis | Implemented & Verified |
| 3 | Planetary condition & sect | `server/astrologyCore.ts` & canon | Diurnal/nocturnal sect, combustion, retrogradation | Implemented & Verified |
| 4 | House rulerships & dispositorship | `server/astrologyKnowledge/canon/` | Ruler delivery chains & lord-in-house synthesis | Implemented & Verified |
| 5 | Planetary receptions | `server/astrologyKnowledge/canon/` | Mutual & mixed reception witness tracking | Implemented & Verified |
| 6 | Major aspects | `shared/chartRules.ts` & `server/astronomy.ts` | Conjunctions, sextiles, squares, trines, oppositions | Implemented & Verified |
| 7 | Elemental decans, faces & bounds | `server/astrologyKnowledge/canon/` | 36 decans & Egyptian/Ptolemaic bounds | Implemented & Verified |
| 8 | Vedic Nakshatras & Padas | `server/vedic.ts` & `server/astronomy.ts` | 27 Nakshatras, 4 padas each, ruler & overlay | Implemented & Verified |
| 9 | Arabic Lunar Mansions (Manazil) | `server/astronomy.ts` & `shared/lunar-mansion-framework.ts` | 28 Manazil mapped onto placements & horary | Implemented & Verified |
| 10 | Chinese Lunar Mansions (28 Xiu) | `shared/lunar-mansion-framework.ts` | 180°-anchored counterclockwise Han-width projection | Implemented & Verified |
| 11 | Vedic Yogas | `server/vedic.ts` | Raja, Dhana, Pancha Mahapurusha, Viparita, Kemadruma | Implemented & Verified |
| 12 | Graha & Rasi Drishti | `server/vedic.ts` | Planetary & sign-based special aspects | Implemented & Verified |
| 13 | Divisional Charts (Vargas) | `server/vedic.ts` & `registry.ts` | `D1` Rasi, `D2` Hora, `D3` Drekkana, `D9` Navamsa, `D10` Dasamsa | Implemented & Verified |
| 14 | Chara Karakas | `server/vedic.ts` | Jaimini 7-planet temporary significators | Implemented & Verified |
| 15 | Shadbala & Bhava Bala | `server/vedic.ts` & `ChartStrengthOverview.tsx` | Sixfold planetary strength & 12-house strength | Implemented & Verified |
| 16 | Ashtakavarga (BAV & SAV) | `server/vedic.ts` | 337 total bindu checksum & transit bindu filter | Implemented & Verified |
| 17 | Purusharthas (Dharma, Artha, Kama, Moksha) | `server/astrologyKnowledge/synthesis/` | Trikona house axis distribution | Implemented & Verified |
| 18 | Vimshottari Mahadasha & Antardasha | `server/vedic.ts` | Moon Nakshatra dasha balance & timeline | Implemented & Verified |
| 19 | Seven Hermetic Lots | `shared/energyStarsAndLots.ts` | Fortune, Spirit, Eros, Necessity, Courage, Victory, Nemesis | Implemented & Verified |
| 20 | Active & Passive Fixed Stars | `shared/energyStarsAndLots.ts` | 30-star catalog; Royal `5°` / non-Royal `2°` active rules | Implemented & Verified |
| 21 | Planetary Day & Hour | `server/horary.ts` & `server/astronomy.ts` | Chaldean order lord of day & hour | Implemented & Verified |
| 22 | Numerology & Birth Code | `server/astrologyKnowledge/synthesis/` | Life Path, expression, and natal cycle intersection | Implemented & Verified |
| 23 | Doctrine of Absence, Concentration & Compensation | `server/astrologyKnowledge/synthesis/compensationEngine.ts` | Empty-element, sign/house concentration & dispositor compensation | Implemented & Verified |

## 3. Unified Evidence Transport & Interpreter Pipeline

- **Authoritative Pipeline**: `server/astrologyKnowledge/synthesis/interpretationPipeline.ts` (`runInterpretation`) routes every AI generation surface through `CREATOR_MASTER_PROMPT` (`server/master-interpreter.ts`), `UNIVERSAL_COMMUNICATION_POLICY` (`communicationPolicy.ts`), and post-generation checks.
- **Context & Evidence Completeness**: `evidenceTransport.ts` and `buildFocusedPlacementPacket` preserve full method ledgers (`omittedJudgments: 0`, `omittedCalculations: 0`), zero silent truncation, and preserve selected worldview (`agent`, `god`, `agent-vs-god`) and reading scope (`natal`, `transit`, `combined`).
- **Energy & Placement Pathways**:
  - `server/energyReading.ts`: Uses `runInterpretation("ENERGY_READING", ...)` and `runInterpretation("ENERGY_SYNTHESIS_REPAIR", ...)` with major-aspect + harmonious conjunction scoring.
  - `server/horary.ts` & `server/services/groqHoraryService.ts`: Unified on `runInterpretation("HORARY_READING", ...)` with non-secret `synthesisErrorCode` error classification (`HorarySynthesisErrorCode`).
  - `server/soulJourneyEngine.ts`, `server/lifeStoryEngine.ts`, `server/interpretation.ts`: Grounded in calculated witnesses, preserving reader-facing plain English without astrology jargon leakage.

## 4. Application Routes & Interactive Surfaces

| Route | View / Page | Backend Endpoint(s) | Empty / Unauthenticated Behavior |
|---|---|---|---|
| `/` | `Home` (Observatory & Profile Builder) | `hybrid.calculate`, `interpretation.*` | Renders natal profile builder & sample chart loader |
| `/reading`, `/reading/depth`, `/reading/evidence` | Complete Reading, Soul Journey, Chapters | `interpretation.generate`, `masterSynthesize`, `soulJourney`, `chapter` | Profile required (redirects cleanly to `/`) |
| `/energy`, `/energy/contacts`, `/energy/real-life`, `/energy/consultation`, `/forecast` | Energy Read, Contact Ledger, Harmonic Clock, Chat | `interpretation.energyReading`, `focusedPlacement`, `hybrid.harmonicForecast`, `chatWithChart` | Profile required; inline placement focus stays inline without kicking user to chat |
| `/horary` | Traditional Horary Chamber | `horary.open`, `horary.followUp` | Works standalone without natal profile |
| `/zodiac-readings` | Twelve Gates Zodiac Readings | `zodiacHorary.read` | Works standalone |
| `/synastry` | Dual-Chart Synastry Observatory | `hybrid.calculate`, `ai.generateSynastryBreakdown` | Works standalone with prompt/sample picker |
| `/transit-sky` | Independent Transit Sky | `hybrid.calculate`, `interpretation.independentSkyReading` | Works standalone |
| `/life-story` | Life Story & Genesis Timeline | `lifeStory.calculateCycles`, `generateChapter`, `audit` | Works standalone |
| `/sky` | Interactive Celestial Observatory | `hybrid.calculate` | Works standalone |
| `/explore` | Tool Directory & Navigation Hub | Static directory + navigation | Works standalone |
| `/sports-lab` | Matchup Simulation Lab | `simulationLab.predict` | Works standalone |
| `/profiles` | Saved Browser Profiles | Device localStorage per account key | Works standalone |
| `/history` | Private Sky Archive | `history.charts`, `history.readings` + `SavedHistoryDetails` | Sign-in prompt when unauthenticated |
| `/account` | Account Sign-In / Registration | `auth.availability`, `me`, `login`, `register`, `logout` | Displays connection status cleanly |
| `/admin/prompts` | Prompt & Policy Audit Dashboard | `system.promptAuditStatus`, `promptAudit`, `unlockPromptAudit` | Production passcode-protected; link hidden from non-admins |
| `/privacy`, `/terms` | Legal Privacy Notice & Terms of Use | Static legal documentation | Publicly accessible, linked in global footer |

## 5. Production Security, Dev Workflow & Archive Hygiene

- **HTTP & Origin Security (`server/_core/index.ts`, `security.ts`)**: Baseline security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, CSP in production) and `sameOriginGuard` using trusted host headers.
- **Rate & AI Cost Protection (`server/_core/trpc.ts`)**: `aiProcedure` enforces per-user/IP rate limits on live HTTP requests for all 21 AI mutation/query routes while allowing synthetic server test callers.
- **Owner-Only Developer Tools**:
  - Workspace ZIP archive routes (`/api/download-zip`, `/api/download-zip/status`, `/the-absolute-astrology.zip`, `/download-project.zip`) and `GuardianNavigation` / `GitHubSyncStatus` sync mutations (`githubSyncStatus`, `syncWithGitHub`, `pushToGitHub`) are available in local development (`NODE_ENV !== "production"`) and strictly restricted to authenticated `admin` accounts in production.
  - Admin prompt audit first-run passcode claiming (`server/promptAudit.ts`) is disabled for non-admins in `production`.
- **Archive Exclusions (`server/_core/sourceArchive.ts`)**: Excludes `.env*`, credentials, keys, `.git`, `node_modules`, `dist`, and build artifacts.
