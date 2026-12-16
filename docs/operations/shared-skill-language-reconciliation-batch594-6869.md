# #6869 Batch594 — reusable UI interaction primitives

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–593 cumulative 40 distinct component paths reconciled; eight new bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/ui/carousel.tsx | 0e05a77ea155fde6af5d9a4848b1d3953df6ea5a | Embla adapter, context, keyboard controls and subscription lifecycle |
| components/ui/chart.tsx | 9813c584e125847d88e9e7e7f9edff7e9ba45a97 | Recharts context, responsive initial dimensions and scoped theme CSS |
| components/ui/checkbox.tsx | f5a7e433f3795b82a00c5c06a1fc6decf116a84a | Radix checkbox wrapper, checked/disabled/invalid presentation |
| components/ui/collapsible.tsx | 2f7a4e7fc64a8874373c1584646a63f28cd63c47 | thin Radix disclosure adapter |
| components/ui/combobox.tsx | 2415bd801031a16bbcee8343058825feecfaea69 | Base UI selection adapter, composed input/clear/trigger and popup positioning |
| components/ui/command.tsx | 8fe3ccb406be52d28961b0c0220e87ecd19596ca | cmdk search/selection presentation and dialog composition, not command execution authority |
| components/ui/context-menu.tsx | 5aaca76552cf0468b1def03c9e2c42f1f0b60734 | Radix nested menu and state-driven focus styling |
| components/ui/dialog.tsx | 84bdef4bb307087da1bfaf3cadf7be5dbda73f24 | Radix modal composition, portal/overlay and accessible close label |

Reuse candidates: dependency-backed keyboard navigation, typed context, responsive chart layout, composed selection controls and modal lifecycle. Review candidates: carousel registers reInit and select but visible effect cleanup removes select only; verify reInit listener cleanup and orientation-specific keyboard semantics against installed dependency and tests. Chart style generation uses dangerouslySetInnerHTML with interpolated identifiers/configuration; verify trusted input provenance and CSS-safe constraints before reuse, not a confirmed injection incident. Preserve accessibility labels, focus semantics, actual permission checks and dependency versions. No arbitrary command execution, UI changes, dependency updates, browser/API calls, or tests.

Component TSX evidence 48/88; total TSX 49/221 including one historical app file. Expanded fixed-scope evidence 3742/3914 (95.61%), remaining 172 TSX. TS/SQL/MJS/shell unchanged. Next B595: reconcile B589–594 paths and inspect next shared primitives; six-workstream design criteria remain separate. Overall project not certified complete.
