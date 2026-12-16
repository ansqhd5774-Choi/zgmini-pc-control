# #6869 Batch596 — shared input and messaging primitives

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–595 cumulative 56 component paths reconciled; eight new bodies retrieved, SHA matches 8/8. Selected excerpts reviewed, no overlap. Preliminary check for B596 returned 404 (not yet created); prior ledger retrieval succeeded on retry.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/ui/input-otp.tsx | 6a556afacd71996bf0e385ff2b04869fb2ee4523 | dependency-backed OTP input and slot presentation; not credential verification |
| components/ui/input.tsx | f1124aea14eee062fc2f4c55dad5f0d9de0ccc1a | native input adapter and shared focus/invalid styles |
| components/ui/item.tsx | d5dbb1a9c2e70456e45a39887a4b7cc56d484a45 | list grouping, composable item/media variants |
| components/ui/kbd.tsx | 2459224fbc531f6306b73aaeb22e9022d9985332 | keyboard shortcut presentation |
| components/ui/label.tsx | 1ac80f701ebfe9dc02d632c08cafade732e46625 | Radix label adapter and disabled presentation |
| components/ui/marker.tsx | cfa76c6c014ab342befcbf7571eb932917406522 | composable visual marker and decorative icon |
| components/ui/menubar.tsx | 4af16a428377f81cbb3f66adfe518308e0b690d8 | Radix menu composition and focus/state styles |
| components/ui/message-scroller.tsx | 0b05011259c026a357380c3834bce0ead8565d22 | dependency-backed message viewport, scroll anchors and content-visibility optimization |

Reuse candidates: existing typed input wrappers, accessible labels, composable list and menu presentation, scroll anchors and viewport optimization. Review candidates: OTP slot bounds and missing provider behavior; item-group list semantics and caller-supplied item roles; message scrolling accessibility, focus and reduced-motion behavior; dependency provenance and installed version before reuse. No OTP values accessed, no authentication performed, and UI control state is not evidence of server authorization. No confirmed runtime defect, UI change, dependency update, API invocation or test execution.

Component TSX evidence 64/88; total TSX 65/221 including one historical app file. Expanded fixed-scope evidence 3758/3914 (96.01%), remaining 156 TSX. TS/SQL/MJS/shell unchanged. Next B597: reconcile B589–596 paths and inspect next eight component paths. Six design workstreams remain separate; overall project not certified complete.
