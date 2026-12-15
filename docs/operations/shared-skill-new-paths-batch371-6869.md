# Batch371 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; fixed tree Blob SHA matched 8/8. One longer file selectively reviewed using source excerpts and test names.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| ionq-filing-snapshot.test.mjs | 0ac95e0da8ba66c2ab08ec9829d3a4b4dc45c5ce | Dated issuer filing fixture, consolidated versus parent attribution, explicit units and periods, mocked rendering and issuer-scoped fallback test names; selective review. |
| ionq-financial-ratios.test.mjs | 18660418f7215c5c9a7d99c1f40318cf164b7c6f | Signed ratios, denominator validation, period/unit/filing alignment, matching derived-source sets, closing shares distinct from cover shares. |
| iran-balanced-diplomacy-r35.test.mjs | d78db96115965cb580bf339898f0b95e8678f634 | Reported versus verified stages, conditional/negated text rejection, order-independent event deduplication, policy version guard. |
| iran-continuous-news-r2.test.mjs | 76d7adbc31d47478328a20a00c2980058336b325 | RSS/Atom publication-date preservation, URL and DTD rejection, correction/version reanalysis, last-success retention and checkpoint integrity. |
| iran-continuous-news.test.mjs | 02303a49e0a7b56ac7749442aefba86bdce15b7d | Recent relevant URL deduplication, conditional-report exclusion, stored receipts and no repeat fetch of completed articles. |
| iran-daily-chart.test.mjs | 99f8ccd3e8c88130e03fa1c70f0bbb8f97bb1f7e | Calendar state carry explicitly marked, no invented pre-event observations or empty-history curve, immutable source history. |
| iran-detail-svg-overlap-r70.test.mjs | c42b217eb345fcec0adb71af068d19da3def3fda | Scoped responsive SVG aspect-ratio budget and container overflow source assertions. |
| iran-display-sensitivity.test.mjs | e6d80273d525d68ab3365782e68f2d0319e1677d | Display-only score transform, chart consistency, immutable raw inputs, legacy compatibility and valid zero. |

## Reuse and authority boundaries
- Candidates: exact filing provenance and denominator guards, source/date validation, versioned correction reanalysis, order-independent deduplication, checkpoint integrity, explicit chart carry flags, immutable display transforms and scoped geometry.
- Fixture financial values and news titles are not independently verified facts. Reported events are not independently verified implementation; domain-specific classification weights and display sensitivity are not global defaults. Carried chart state is not a new observation. Mock stores and fetchers are not production evidence.
- Longer filing snapshot suite selectively reviewed; unread bodies not certified. Dynamic evaluation and temporary-store cleanup patterns require separate security review before reuse. Source CSS assertions do not certify actual layout.
- Tests executed 0. No PC/provider/D1/CI/subprocess/browser execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1643; Controller 292; total 1935; MJS 1919/3485 (55.06%); remaining 1566; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch372, next eight unregistered Product MJS.
