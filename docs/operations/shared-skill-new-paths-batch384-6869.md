# Batch384 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. Three longer suites selectively reviewed (detail catalog, explorer pages, input observation shadow).

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| market-data-feed-fixture.mjs | 3d9f0d3e49b4ec83ffcf69ebc8dab49b16996533 | In-memory write/read collector fixture, separate stored-only public GET boundary. |
| market-detail-catalog.test.mjs | f611d7a8f6f9087228381c9517c63d56009e7b72 | Stable feature identity rather than positional matching, missing/ambiguous factors fail closed, raw zero preservation; longer suite test names. |
| market-detail-fund-flows-r54.test.mjs | 81c536f7c0d9846d5dbbc8f7446943aa85c8188c | Complete four-factor admission, legacy raw compatibility, incomplete group refuses partial reweighting. |
| market-explorer-pages.test.mjs | 8513d4d3d34d293cb816e42f69388101195a292f | Mocked server-rendered UI, zero preservation, domain isolation and missing/partial state display; selective excerpts and test names. |
| market-hover-axis-date-r1.test.mjs | 71726bc7514a1d30cf8345ed55a18446f3e347a2 | Cursor date clamping, overlap-only tick suppression, invalid input rejection and retained touch-state protection; source assertions. |
| market-improvement-readiness-r1.test.mjs | aa318ac66637c369f0f653e535ce9c905f6c0c14 | Weekly table parser fixture, missing categories fail closed, analysis-only tool source assertions. |
| market-input-await.test.mjs | 6628b1ae03c5026acb268a8cacb49ee7023a5e45 | Await stored input before candidate merge; retain other domains and resolved inputs on candidate failure. |
| market-input-observation-shadow-r1.test.mjs | 300fc4ab56b9459b347858dd85df8cfa1e535ba9 | Read-only observational provenance, exact reader-result identity, ambiguity and TTL witness handling; selective excerpts and test names. |

## Reuse and authority boundaries
- Candidates: isolated store fixtures, stable feature identity, complete-cohort admission, zero/missing separation, bounded hover placement, awaited input and failure-preserving merge, observational provenance without changing reader output.
- Financial figures are synthetic fixtures, not current market data. Domain-specific factor IDs, TTL and chart layouts are not global defaults. Dynamic compilation in historical tests was inspected, not executed. Source assertions and static render tests do not establish actual browser behavior; shadow provenance does not establish causal proof or operational authorization.
- Three longer suites selectively reviewed; unread bodies not certified. Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1747; Controller 292; total 2039; MJS 2023/3485 (58.05%); remaining 1462; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch385, next eight unregistered Product MJS.
