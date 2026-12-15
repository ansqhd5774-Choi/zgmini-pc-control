# Batch408 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two Contents reads returned matching Blob SHA 8/8; fixed tree Blob SHA matched 8/8. Selected test names, imports and assertion excerpts reviewed for all eight; no full assertion/dependency certification.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| release-calendar-bls-annual-r1.test.mjs | 2daf5f15f13d4a40576075ccfe620b3f95ba5938 | Annual completeness, official source identity, timezone conversion, corrected future dates. |
| release-calendar-collector-r1.test.mjs | 4dbeae920209bcc959bc82442cd44d8bbc146a88 | Bounded requests, failed-source history retention, cache and running-cycle suppression. |
| release-calendar-fomc-annual.test.mjs | 8ddbb3610ee16e2db6f6cb80466464e3aa49ee77 | Published annual meetings, no invented clocks, strategy-only distinction, bounded month replay and cooldown. |
| release-calendar-history-timing.test.mjs | b8dae511c84118c78a97a541362196ca085db396 | Existing identity-only clock recovery, conflict rejection, timezone conversion, freshness preservation and idempotence. |
| release-calendar-treasury-history-r1.test.mjs | b981924fd0ef0d7ebaeb04f017be6010ac286918 | Independent weekly/annual collection, partial fallback, prior history preservation and private raw storage. |
| release-calendar-treasury-local-failure-code-r1.test.mjs | ce4804102cf3dcec6ce17fd494c87ec94b83722c | Bounded private diagnostic codes, public output isolation, attempt-bound cache and secret suppression. |
| remaining-market-shadow-r1.test.mjs | 559eeafe0122792bb56355b3d0af69b59e6d6633 | Coverage readiness, verified aliases, bounded local backfill, production isolation. |
| rendered-html.test.mjs | 17ca9e95fbcde47b53624d3e548e15b6cccb2311 | Workers-rendered SEO and HTML assertions, preserved disclosure content and backlinks. |

## Reuse and authority boundaries
- Candidates: completeness checks, bounded collection, identity-bound timing replay, source isolation, private diagnostics, shadow readiness and HTML contract testing.
- Provider-specific dates, coverage thresholds, weights, publication and private storage policies remain dedicated contracts. Static inspection only; tests executed 0; no operational changes.

## Inventory
- Product 1939; Controller 292; total 2231; MJS 2215/3485 (63.56%); remaining 1270; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch409, next eight unregistered Product MJS.
