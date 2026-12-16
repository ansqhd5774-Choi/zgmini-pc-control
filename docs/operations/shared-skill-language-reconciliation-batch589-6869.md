# #6869 Batch589 — shared TSX component candidates

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Eight new TSX bodies retrieved, fixed SHA matches 8/8; selected excerpts reviewed. Component TSX scope 88 paths. No overlap with historical app/asset-bubble/asset-bubble-panel.tsx.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/chart-axis-labels.tsx | 4917fcb96d5fcc5fa53d40a5b5d415b2b20bc004 | presentation-only fixed chart axis labels, percent position mapping |
| components/chart-extremum-point.tsx | 607b7e857944c65a90d0e7649c1371a23cd11be9 | SVG extrema rendering via existing placement/leader helpers, non-intercepting pointer behavior |
| components/chart-inspection-observer.tsx | 9920e022653dae570b8542eb46677c0a10b49290 | post-commit observation, isolated external store, equality suppression and unsubscribe |
| components/collection-health-indicator.tsx | 0558a8facefc0cabf700f862f62e682ff018090e | public aggregate schema admission, count consistency, timestamp presentation, request cancellation excerpt |
| components/community-chat.tsx | a2bd143c1f0873806e521e02110f3e988e40c9fc | domain chat UI, short-lived CAPTCHA cache and browser storage fallback; not authentication authority |
| components/dashboard-secondary-plots.tsx | 2550b2e522e309ae5ae1399fe00d23439636717f | shared chart renderers, benchmark and domain scaling |
| components/dashboard-side-rails.tsx | 920d4e39c0d3170e3a7199d7390e1c46baa964bd | dashboard sidebar and stored favorites normalization, domain UI orchestration |
| components/dashboard-summary-chart.tsx | 620f6d7537b8eaffd4751321c40524c6d53eaf3d | chart provenance split, time-axis formatting and sampling helpers |

Reuse candidates: isolated chart inspection state, post-commit event delivery, exact public-schema admission and aggregate consistency checks, bounded sample selection, date formatting, existing extrema helper delegation. Keep UI components separate from operational execution. Review candidates: preserve optional functional metadata boundary, test token expiry/one-time-use and browser storage threat model within existing chat policy, check chart axis semantics and unique SVG gradient identifiers for multiple instances. No credential values or user data accessed. No browser/API calls, UI changes, tests or operational changes. Findings are static candidates, not confirmed defects.

Component TSX evidence 8/88; total TSX 9/221 including one historical app file. Expanded fixed-scope evidence 3702/3914 (94.58%), remaining 212 TSX. TS/SQL/MJS/shell scope unchanged. Next B590: reconcile B589 paths and inspect next shared components; consolidate design criteria independently of UI inventory. Overall project not certified complete.
