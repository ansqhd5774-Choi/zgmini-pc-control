# #6869 Batch593 — reusable UI primitives

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–592 cumulative 32 distinct component paths reconciled; eight new bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/ui/avatar.tsx | ea658505703a577fe93341e5e1a0b478c27245f7 | Radix image/fallback composition, size and group variants |
| components/ui/badge.tsx | 6eb2a057aae0e23a74368cc4daf9657210e9a740 | typed visual variants, optional Slot composition |
| components/ui/breadcrumb.tsx | 004bb63a4c92229e612b6126d79fb7b078aa7565 | navigation landmarks, current-page semantics, decorative separator |
| components/ui/bubble.tsx | 792146e61d80ef595d032d5d09a3d572d50f1374 | message presentation variants and alignment; excerpt only |
| components/ui/button-group.tsx | cd550d7afca6562548afe3f595b352406f7f3951 | grouped controls, orientation and visible focus stacking |
| components/ui/button.tsx | 4d38506cee5430d95a59ec6a2a0cef2b79217e7a | common button variant/size, disabled and focus styles, Slot composition |
| components/ui/calendar.tsx | 5d31419b130a18c52320f5a21546a9236123b6bf | DayPicker adapter, locale formatter, responsive and RTL styling; excerpt only |
| components/ui/card.tsx | acf57dc5a534792273b8fb86227e92e001f3dc53 | composable layout slots, header/action placement |

Reuse candidates: existing typed style variants, slot composition, semantic navigation and grouped controls, dependency-backed calendar and avatar fallback. Reference existing primitives rather than copy them into a new library. Review candidates: native button type defaults in form contexts, caller overrides of accessibility semantics, effective orientation defaults, calendar locale/timezone expectations, actual consumers and dependency/license provenance. Visual disabled state is not authorization or execution evidence. These are static review candidates, not confirmed defects. No UI, dependencies, runtime, workflow or permissions changed; tests executed 0.

Component TSX evidence 40/88; total TSX 41/221 including one historical app file. Expanded fixed-scope evidence 3734/3914 (95.40%), remaining 180 TSX. TS/SQL/MJS/shell unchanged. Next B594: reconcile B589–593 paths and inspect next eight shared primitives; six design workstreams remain separate. Overall project not certified complete.
