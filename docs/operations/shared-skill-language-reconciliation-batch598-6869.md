# #6869 Batch598 — shared scrolling, layout and notification primitives

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–597 cumulative 72 distinct component paths reconciled; eight new bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/ui/scroll-area.tsx | 73c4eb1cdcd4a699b150a9ddc3e87bfb90b63d09 | Radix scroll viewport and orientation-aware scrollbar |
| components/ui/select.tsx | c0dc7120b4f78008ae5efc6d1c8b7ec8205c35d5 | Radix selection adapter, bounded popup and focus/invalid styles |
| components/ui/separator.tsx | cd873e3631b571060f166897b7b62e033e87c18f | semantic or decorative separator and orientation |
| components/ui/sheet.tsx | cb53bb28b6850745c9519e8e7462e05f85a50c93 | directional dialog panel, overlay and accessible close control |
| components/ui/sidebar.tsx | f5f6c5aefc88ffa2e999e284b299472215c05161 | responsive sidebar context, controlled/uncontrolled state, preference cookie and shortcut; excerpt only |
| components/ui/skeleton.tsx | 3ec6be770b846170b8e7f8916e5f165e2d1730df | loading placeholder presentation |
| components/ui/slider.tsx | 46ebc4b4df1e9baf1f3997a4b6c08ef80c84a9c9 | Radix range control, thumb count derived from values and orientation styles |
| components/ui/sonner.tsx | 9b20afe2e10fd9b94d1abc1ae732054b2fb9821c | theme-aware toast presentation via existing dependency |

Reuse candidates: existing scroll and selection primitives, responsive panels, controlled/uncontrolled UI state, loading placeholders, range controls and theme-aware notifications. Review candidates: sidebar shortcut conflicts with editable fields and cookie preference policy, slider fallback thumb count versus underlying default value contract, reduced-motion and accessible announcement behavior for loading and notifications. Verify actual consumers and dependency contracts before extraction. A toast, loading state or preference cookie is not evidence of execution success or authorization. No runtime defect confirmed. No UI changes, API calls, dependency updates, tests or operating changes.

Component TSX evidence 80/88; total TSX 81/221 including one historical app file. Expanded fixed-scope evidence 3774/3914 (96.42%), remaining 140 TSX. TS/SQL/MJS/shell unchanged. Next B599: reconcile B589–598 and complete remaining eight component TSX paths. Six design workstreams remain separate; overall project not certified complete.
