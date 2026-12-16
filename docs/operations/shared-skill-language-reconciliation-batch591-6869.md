# #6869 Batch591 — shared market UI components

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589–590 cumulative 16 distinct component paths reconciled; eight new bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/market-explorer-shell.tsx | c299c4481476de4834fe54c428bdd8f4461bc366 | reusable typed page layout and domain presentation |
| components/market-explorer.tsx | 3e69433003e83a8e1e1e99bb56ef040394bf4997 | stored domain score admission, history filtering and presentation |
| components/market-hover-axis-date.tsx | 6da4d198f058b0c52f5b8a049cc3ee004eda6385 | shared hover/held-date selection, placement and overlapping tick suppression via existing helpers |
| components/risk-detail-side-rails.tsx | 8895f04a76a3e5673734d729ce9ec48bc63a7dcd | responsive navigation, media subscription cleanup, Escape focus restoration and inert hidden panels |
| components/score-arrow-provider.tsx | d2a2361c63e04c47c5735281cf3b4730ebd5fa81 | shared stored-score context and clock lifecycle, existing arrow helpers |
| components/sector-sentiment-chart.tsx | 31d49ae5a3196cd64ea5104ac3d5dad611852c85 | domain chart, existing extrema/hover/tooltip helpers, null-value contract; excerpt only |
| components/site-footer.tsx | fbb7fa7bc72cf8f0b123111bf5d0260c4b62bda0 | static legal/source attribution and navigation presentation, external badge dependencies |
| components/site-header.tsx | ba8bebe100e55c65ba98c40d80e812c7147c44c8 | shared navigation, path normalization and ResizeObserver fallback/cleanup |

Reuse candidates: hover placement and collision prevention, responsive subscriptions, keyboard focus restoration, shared context lifecycle and observer fallback. Prefer existing chart helpers over duplicate implementations; preserve domain-specific score bands, null semantics, accessibility and source attribution. Review candidates: strict calendar validity in explorer history, held-date invalid input behavior, shared responsive subscription duplication and multi-instance global CSS property ownership. These are static candidates, not confirmed runtime defects. No browser/API access, UI modification, test execution or operational changes.

Component TSX evidence 24/88; total TSX 25/221 including one historical app file. Expanded fixed-scope evidence 3718/3914 (94.99%), remaining 196 TSX. TS/SQL/MJS/shell unchanged. Next B592: reconcile B589–591 paths and inspect next shared TSX components. Six-workstream design criteria remain separate; overall project not certified complete.
