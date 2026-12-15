# Batch351 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded. Selective static review of longer suites.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| dashboard-continuous-sparklines-r1.test.mjs | 94e6d38ef47fb551daba5f4b32d2a28685f978f1 | Observed-only sparkline geometry, selected period propagation, zero preservation, symmetric insets and linear segments without fabricated points. |
| dashboard-deferred-ui-browser-r1.mjs | 09275be20a5df4ff8ffeb1429a7c5f798bad6ba0 | Mocked responsive and session-specific deferred UI, chart inspection, saved breadth display, retired route exclusion, module request observation and error checks. |
| dashboard-economic-title-navigation-r1.test.mjs | 87b6529c52cafb77cf6fdaf17d838184ed17a6a6 | Static twelve-route native navigation, interaction separation, focus affordance and responsive grid rules. |
| dashboard-favorite-card-hierarchy-r49.test.mjs | 3e636f9a692d8377a9eff87768fd1f8d0312469e | Static title/value/state/date hierarchy, validated value formatting and scoped semantic tone styling. |
| dashboard-favorite-preview-r48.test.mjs | b14b9516a713ee8622f018b2b287fbe8f9ce0357 | Stored-ready preview and observation date contract, saved-source filtered GET reads with abort signal, explicit sample-score labeling. |
| dashboard-favorites-chat-rails-r47.test.mjs | 841da5330f9491469ce11b9c22d12d5ba0830e52 | Single existing chat component, saved-only favorites, narrow-screen mutually exclusive rails, Escape/focus/inert and scoped layout. |
| dashboard-fear-yaxis-responsive-r1.test.mjs | d747b856975aef20341bcb38bb28a5c1cf6b0f9b | Static responsive axis orientation, fixed tick sets and compact typography contract. |
| dashboard-history-browser-r5.mjs | 7668c7cff90f1f4f3ea71faa3c20e79746a821d7 | Mocked multi-viewport history, deferred renderer mount, six period controls, twelve synchronized trends, actual extrema, updated/zero scores and overflow checks. |

## Reuse and authority boundaries
- Candidates: observed-only geometry, shared period selection, deferred rendering, native navigation and focus contracts, stored-only previews, responsive interaction isolation and mock-based visual regression design.
- Sparkline fixtures distinguish actual zero from missing, retain source rows without mutation and do not fabricate a line from one point. Connecting observed vertices is display geometry, not proof of uninterrupted observation coverage or PIT validity. Fixed SVG coordinates and tick sets are local design contracts.
- Browser suites launch Chromium with configurable preview base, mocked APIs and synthetic account/market fixtures, record module requests and screenshots, and exercise responsive layouts. No browser was launched. Mocked endpoint responses, error checks and viewport assertions are not production availability, real-account authorization, performance or accessibility certification. Any future execution requires existing authorized isolated preview, network and artifact scope; no Browser Use or new tooling proposed.
- Route/navigation and responsive CSS checks inspect strings/regex across local files; not runtime link or layout proof. Favorite previews separate stored READY values from example scores and missing data; no inference of actual user's holdings. Existing read paths only, no new Writer or score formula.
- Side rail fixture asserts one chat component and mutually exclusive narrow-screen overlays, focus restoration and inert states; static source checks do not prove live keyboard behavior or privacy. Axis font and width assertions alone do not prove legibility.
- Selective static review; tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1483; Controller 292; total 1775; MJS 1759/3485 (50.47%); remaining 1726; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch352, next eight unregistered Product MJS.
