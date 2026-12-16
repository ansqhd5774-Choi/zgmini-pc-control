# #6869 Batch597 — shared navigation and layout primitives

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–596 cumulative 64 distinct component paths reconciled; eight new bodies retrieved, SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/ui/message.tsx | 53437e8db2b0fad1da06a7499e54ddaf116295c2 | message layout slots, alignment and content wrapping |
| components/ui/native-select.tsx | 3058398399ad6c029ad527052475b360b114715b | native selection adapter, disabled/invalid styles and decorative icon |
| components/ui/navigation-menu.tsx | 0a673f513c97fbeaae0872403b7582ab2ba7e3c3 | Radix navigation adapter, optional viewport and state styles; excerpt only |
| components/ui/pagination.tsx | 1dcfb0cc050c5f2bdd930522d627313d03d3690c | semantic pagination navigation, active page and existing button variants |
| components/ui/popover.tsx | 30058c4ec284ca9cad1ed1162d084ce3cd94e2b0 | Radix popover, portal, anchoring and content composition |
| components/ui/progress.tsx | b3ae25089ad549b7f13125e482f99b43dd895bd2 | Radix progress adapter with visual percent transform |
| components/ui/radio-group.tsx | fe514536ed771f7adef0a6b9e4d1aeadc2c95481 | Radix exclusive selection and focus/invalid styling |
| components/ui/resizable.tsx | a76832a10b4c5c2a137e25c16478567ba86daf0d | dependency-backed resizable panel layout and orientation-aware separator |

Reuse candidates: existing selection adapters, semantic pagination, composable message layout, anchored popover, resizable panel and shared styles. Review candidates: progress transform assumes max=100 although root props permit a custom max; verify normalization, null/indeterminate and range behavior before reuse. PopoverTitle accepts h2 props but renders div; verify heading/label semantics. Pagination labels and disabled/boundary handling require caller contract checks. UI progress is not evidence of actual job completion. Preserve existing dependency contracts and accessibility; no new operational skill, UI changes, API calls, dependency updates or tests. Findings are static candidates, not confirmed runtime defects.

Component TSX evidence 72/88; total TSX 73/221 including one historical app file. Expanded fixed-scope evidence 3766/3914 (96.22%), remaining 148 TSX. TS/SQL/MJS/shell unchanged. Next B598: reconcile B589–597 paths and inspect next eight shared components. Six design workstreams remain separate; overall project not certified complete.
