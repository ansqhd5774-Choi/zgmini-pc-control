# Batch393 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Four longer suites selectively reviewed (mini chart UI, public producers R1, SEC earnings provider, SEC fund flow provider).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-score-mini-chart-ui.test.mjs | f2640df3b4b860f9f064e5912f760764eab7bdc0 | Exact-boundary chart window delegation and numeric time-axis geometry; fixed score scale, actual observations and responsive layout test names. |
| market-score-monthly-one-year-window.test.mjs | 4958cd085faed34a793eee220f475c6ec827ba3b | UTC completed-month boundaries, independent display/storage windows and current-month replacement source assertions. |
| market-score-public-domain-producers-r1.test.mjs | 0e663df7c8634b1ab3733ea2f0763830e1e01ef9 | Latest-at-or-before and same-row factor contracts; fixed weights, missing-factor rejection, future-row exclusion and gap preservation test names. |
| market-score-public-domain-producers-r2.test.mjs | 0729b9ff3593f31523570546e2aa39be3161ada5 | Independent component month selection, explicit weights, staleness rejection and missing-component null without renormalization. |
| market-score-sec-earnings-e1-r2-provider.test.mjs | 6035868fc28cbf5f2b5802ac52e42c4ce6cc0a0a | Mature financial frame selection, synthetic issuer/share-class fixtures and CIK deduplication test names; independent provider contract. |
| market-score-sec-fund-flow-r1-provider.test.mjs | 8a06b3f12300c6a6ea58a63ba7a5cd75ec9121c3 | Official dated workbook discovery, exact series and unit contracts, aligned monthly observations, conflicting links and outage handling test names. |
| market-score-sec-fund-flow-r1-wiring.test.mjs | e0868f24eacb31f85f9159869de1bd53519ea911 | Static source checks separating normalized collection from stored-data calculation and pinning official host. |
| market-score-ui-wiring-r1.test.mjs | a6b044acfb64201ce3c7228c9c45b7f935dab79f | Static UI wiring, fixed domain order, truthful partial states, diagnostic/public score separation and dedicated detail links. |

## Reuse and authority boundaries
- Candidates: exact time-window boundaries, independent storage/display horizons, point-in-time factor alignment, explicit missing/stale states, issuer identity deduplication, official-source discovery and unit validation, collection/calculation separation, static UI regression contracts.
- Historical weights, windows, host lists, official workbook examples and fixture data are domain-specific, not current verified data or global defaults. Source assertions are not browser or runtime evidence. No permission to change UI, formulas, provider access or publication behavior.
- Four longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1819; Controller 292; total 2111; MJS 2095/3485 (60.11%); remaining 1390; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch394, next eight unregistered Product MJS.
