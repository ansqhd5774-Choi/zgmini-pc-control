# #6869 Batch592 — shared UI primitives and domain adapters

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–591 cumulative 24 distinct component paths reconciled; eight new bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/site-information.tsx | 55681d108eaa19add449c5bdb9c793f2d186adef | typed informational layout and section composition, product navigation |
| components/stagflation-latest-summary.tsx | 9640661759a922a7a34910353ea9230ec7028452 | provisional score admission with methodology, phase, mode and input count constraints |
| components/theme-sentiment-dashboard-chart.tsx | a059594e888ebb6bff69bba3acf8867f837e982c | existing sector chart reuse via stored theme-series adapter, preserve provisional metadata |
| components/ui/accordion.tsx | 91e3a250ce6ee0797b0258454d774800650adcc8 | typed Radix accordion wrapper and state-driven presentation |
| components/ui/alert-dialog.tsx | dad327341382f200b84d5f833eb1b7a74b0e7469 | typed Radix dialog, portal/overlay and responsive variants; excerpt only |
| components/ui/alert.tsx | f99164ed4b320790482f514342dab5e72f284aca | alert role, typed style variants and slot composition |
| components/ui/aspect-ratio.tsx | 57e38fa96f9c0cb767d7b8de0d6dbc171d1b921a | thin existing Radix aspect-ratio adapter |
| components/ui/attachment.tsx | 5bdd1ce7db5800eb55198cd0291a1e47dc67fb0d | typed presentation state, size/orientation and media variants; excerpt only, not upload executor |

Reuse candidates: methodology-aware admission, existing chart composition, typed component slots and variants, accessible primitive delegation. Prefer existing dependency-backed UI primitives rather than reimplementing behavior. Keep UI alerts/dialogs separate from actual execution authorization; attachment state is not evidence of upload success. Review candidates: validate month strings before formatting provisional summary, preserve confirmed/provisional semantics and component accessibility under prop overrides, verify dependency/version/license and actual consumers before extraction. No runtime defects established. No UI changes, API calls, tests or operating changes.

Component TSX evidence 32/88; total TSX 33/221 including one historical app file. Expanded fixed-scope evidence 3726/3914 (95.20%), remaining 188 TSX. TS/SQL/MJS/shell unchanged. Next B593: reconcile B589–592 paths and inspect next shared TSX primitives; six-workstream design criteria remain separate. Overall project not certified complete.
