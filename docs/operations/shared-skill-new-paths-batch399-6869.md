# Batch399 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer suites selectively reviewed; five shorter sources reviewed in full.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| pc-writer-employment-r6-pit-coverage.test.mjs | fbbf2e07bcfec08dfc1783de647deb4a77c78f4b | Read-only point-in-time coverage, matching versus conflicting revisions, future availability exclusion, WAL snapshot consistency and hash preservation; selected assertions. |
| phase1-fetch-runtime.test.mjs | 8b6ea5a5bcd3e8912c3427530faf1a510c060738 | Correct native fetch receiver, runtime fallback, preparation/invocation/network stage classification and secret-safe diagnostics. |
| phase1-korea.test.mjs | 1bee01380c80e34dd3134ef9dfa46fb04e47e52e | Strict numeric/calendar parsing, duplicate conflict exclusion, metadata versus observation separation, bounded cycle ranges and validated history. |
| phase1-kosis-candidates.test.mjs | 4938f90fd160dc6e5e12f64bb62b05cc6b25a3a4 | Bounded candidate traversal, minimum history validation, explicit exhaustion and no selection on insufficient evidence. |
| phase1-kosis-korean-period.test.mjs | 96b06f9bb7bd4caa269e51d725212dd49b714e63 | Confirmed localized label normalization, raw-code preservation and rejection of unconfirmed labels. |
| phase1-kosis-period-diagnostics.test.mjs | c3622448006cde8034718382b6fd6b9b623c6620 | Bounded Unicode diagnostics, control stripping for display only, non-string masking and credential exclusion. |
| phase1-kosis-period-fallback.test.mjs | 734b04b5bf60faddbb2d76a7145973d3069a123c | Ordered supported-period fallback, early success stop, no-data versus authentication failure separation. |
| phase1-kosis-periods.test.mjs | fa0173589121d3234de56bc252029c7c433ab7a2 | Metadata-driven period selection, explicit empty metadata handling and validated history before candidate acceptance. |

## Reuse and authority boundaries
- Candidates: read-only PIT snapshot audit, native fetch receiver binding, stage-specific safe diagnostics, strict observation validation, bounded metadata-driven candidate selection, localized label allowlists and safe diagnostic rendering.
- Synthetic fixtures do not establish official API success; provider period labels, error codes and priorities remain dedicated contracts. Sanitized display codes must not grant selection eligibility. No live API, PC/database access, browser, credential access or operational change. Tests executed 0. Unread assertions and dependencies not certified.

## Inventory
- Product 1867; Controller 292; total 2159; MJS 2143/3485 (61.49%); remaining 1342; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch400, next eight unregistered Product MJS.
