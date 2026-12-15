# Batch360 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| economic-terrain-design-r3.test.mjs | c1a58b7655ef11c667dc6da07ed33e70707eef9b | Five proportional stability bands, explicit thresholds, centered header, score-position marker and responsive source assertions. |
| economic-terrain-legibility-r2.test.mjs | 9ef161608ea8fc98ba3d6c23865349df73738bf5 | Font-size floors, HTML chart annotation overlay, centered labels and narrow-screen CSS checks. |
| economic-terrain-mobile-detail-r6.test.mjs | 0651677421fe61f4b1b276a3f9a5bf3d760c3e84 | Scoped mobile expanded-detail layout, duplicate header suppression and retained stored history/period controls. |
| economic-terrain-mobile-r5.test.mjs | 93100b8631b84485b23a5fdf86507ed7619b639d | Single-line mobile row/grid alignment with score scale, proportional band labels and default collapsed state. |
| economic-terrain-r1.test.mjs | 2a22a32fee34291341a9430c1d9ee587c76786b0 | Mocked static React rendering, twelve collapsed rows, ready-only score sorting, unavailable-last ordering, fixed bands and insufficient-history refusal. |
| economic-terrain-ticks-r4.test.mjs | 8d744666373a928371c2ad30b60af4ae5998beea | Six boundary ticks above five proportional bands, shared alignment and scoped mobile spacing assertions. |
| economic-trend-chart-r60.test.mjs | 55b934b8412739ac30181537f07a9fbda982af52 | Null/zero preservation, invalid scores and dates, date deduplication, latest published date window, explicit score precedence and last-valid marker selection. |
| economic12-four-issues-r4.test.mjs | 1882bf9c8e7f4b968a3c6b449cfeaf227ee5952c | Economic versus risk domain isolation, shared score thresholds, mismatched history comparison refusal, score-only disclosure and scoped return CTA. |

## Reuse and authority boundaries
- Candidates: proportional band geometry, score-to-position mapping, shared axis/row alignment, HTML annotation layers, mocked static rendering, available-only sorting, gap-aware normalization, source-specific history anchors and domain isolation.
- R2–R6 CSS tests inspect historical source markers and declarations, including differing revision-specific font sizes and spacing. They do not prove effective cascade, actual mobile legibility, accessibility, visual parity or rendered dimensions. Do not adopt compact font sizes or clipped charts as generic standards. Multiple distinct paths overlap the same terrain component; not independent reusable skills.
- R1 static React fixture depends on transpilation, injected mocks and dynamic Function. No dynamic code execution or SSR performed. Fixture scores and ordering are not actual market observations or deployed state.
- Score-band thresholds and colors are domain/design-specific, not universally calibrated financial risk categories. Preserve economic versus diagnostic inflation contracts and avoid inventing raw observations from evaluation scores.
- R60 preserves explicit null over a numeric legacy value and real zero; latest published date including missing rows differs from last valid observation. Its same-date last-row behavior is contract-specific and must not replace conflict-refusal rules elsewhere. No extrapolation or PIT claim.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1555; Controller 292; total 1847; MJS 1831/3485 (52.54%); remaining 1654; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch361, next eight unregistered Product MJS.
