# Vedic Canon — acquisition and coverage ledger (2026-12-07)

## Imported source files (verified identical Git blob hashes)
- Brihat Jataka, Varahamihira, English translation N. Chidambaram Aiyar, second edition 1905. Archive: https://archive.org/details/brihatjataka00varaiala . Upstream digitization: https://github.com/maximally0/jyotisha-corpus/blob/main/texts/TXT-brihat-jataka-iyer1905/full.txt . Local: texts/Brihat_Jataka_1905_OCR.txt . Git blob cdb668ffcf24953a63209733eed1990a9aef407b; 552994 JavaScript string code units.
- Saravali, Kalyana Varma, 1907 Sanskrit edition. Archive: https://archive.org/details/saravali00kalyuoft . Upstream digitization: https://github.com/maximally0/jyotisha-corpus/blob/main/texts/TXT-saravali-1907/full.txt . Local: texts/Saravali_1907_Sanskrit_OCR.txt . Git blob da300a1aa57b0a47ea3f8b1459ac6de759154891; 351981 JavaScript string code units.

Upstream attribution: maximally0/jyotisha-corpus; source OCR files public-domain historical editions as stated in upstream https://github.com/maximally0/jyotisha-corpus/blob/main/LEGAL.md and DATA_LICENSE. No modifications to OCR text. These are entire upstream files, NOT proof that every verse or printed page is present or accurate. Especially Sanskrit OCR contains significant errors. Compare against the scans before translation.

## Research rules
research/Brihat_Jataka_Rule_Candidates.json: 193 records from upstream data/rules.json, CC BY 4.0; credit maximally0/jyotisha-corpus; https://creativecommons.org/licenses/by/4.0/ . All source_quote strings matched the imported 1905 text after Unicode and whitespace normalization. This checks textual occurrence, NOT semantic accuracy, canonical verse numbering or applicability. The records are research-only, and may contain historical medical, fatalistic or discriminatory claims; do not activate in personal readings. Changes and provenance are recorded in the JSON.

## Remaining books
- Phaladipika: 28 Sanskrit chapter links at https://sa.wikisource.org/wiki/फलदीपिका . tools/fetch_phaladipika.py is an unexecuted acquisition utility. Run only with network access, retain attribution/license, inspect all chapters. Source count and verse coverage not yet verified.
- Brihat Parashara Hora Shastra: Sanskrit edition discovery https://sanskritdocuments.org/jyotisha/ and https://jatakaveda.com/library/parashara-jaimini/ . The former has personal research restrictions on its transcription; use an appropriately licensed edition or transcribe original historical scans. Multiple recensions exist.
- Jataka Parijata: https://jatakaveda.com/library/parashara-jaimini/ and Sanskrit source catalog; edition/rights and full acquisition pending.
- Uttara Kalamrita and Horasara: source edition, licensing, acquisition and completeness pending.
- Existing Phaladeepika_Canon_01.txt and Original_Language_Sources.md are partial reference materials.

## Completion and integration gates
1. Archive full original sources and record edition, license, provenance, chapter/verse coverage, hashes, omissions and variants.
2. Validate OCR against page scans; translate original Sanskrit independently and mark uncertain readings. Keep original source and translation separate.
3. Extract atomic conditional doctrines with exceptions, strength, dignity, lordship, timing, and conflicting authorities. Check verse references and each rule's semantic fidelity.
4. Integrate reviewed records only into existing shared interpreter pipeline; preserve custom fixed-firmament projection and Equal House calculations. Require evidence for every condition and mark unsupported cases.
5. Test birth, focused, energy, Dasha and Orrery routes; publish coverage and regression results. Horary doctrines require separately appropriate source and conditions.

This commit sequence adds archival and research material only. It does not change calculation or runtime interpretation code, and it is not a completed seven-book corpus or a deployment. Direct external downloads were unavailable in the current file environment; the two book-length texts were acquired through GitHub.
