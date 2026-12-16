# #6869 Batch595 — UI form and navigation primitives

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–594 cumulative 48 component paths reconciled; eight new bodies retrieved, SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/ui/direction.tsx | 22e165774bd595fbf41d0c45efef1cf996897983 | Radix direction provider and compatibility alias |
| components/ui/drawer.tsx | ad08671442203fe345093f364696bdf43528e0b7 | Vaul directional drawer, portal and overlay composition |
| components/ui/dropdown-menu.tsx | ae1fcf62f1e3b648554789b8fe02943d92bf00fc | Radix dropdown, bounded scrolling and state styles |
| components/ui/empty.tsx | ce4b0095f6d19d2eae2e465060e9060b0c210856 | composable empty-state presentation |
| components/ui/field.tsx | ec849dae4d3dd06a973ba22e4b2248a25cf18148 | semantic fieldset/legend and responsive form groups |
| components/ui/form.tsx | f371fea1bc35380d28678c6cf53df8f65deb2776 | react-hook-form context, field subscriptions and accessibility ID linkage |
| components/ui/hover-card.tsx | 91e869c0d3091cbeddf5cb0266e82ddf56f829a6 | Radix hover-card portal and positioning |
| components/ui/input-group.tsx | a7652d936fffd9c5bca4b88e6b9715bf559e667d | composed input state, alignment and addon focus delegation |

Reuse candidates: semantic form grouping, accessible error linkage, dependency-backed directional panels and menus, empty-state composition, input focus delegation. Prefer existing components rather than duplication. Review candidates: form context defaults are truthy empty objects, so missing-provider guard may not detect absent field context; check item context and provider order. Input addon click assumes HTMLElement and nearest input; verify SVG targets, textarea and interactive descendants. EmptyDescription accepts paragraph props but renders div; check intended semantics. These are static review candidates, not confirmed runtime incidents. No UI changes, API invocation, dependency updates or tests.

Component TSX evidence 56/88; total TSX 57/221 including one historical app file. Expanded fixed-scope evidence 3750/3914 (95.81%), remaining 164 TSX. TS/SQL/MJS/shell unchanged. Next B596: reconcile B589–595 paths and inspect next shared primitives. Overall six-workstream design completion not certified.
