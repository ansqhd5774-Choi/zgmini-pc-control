# #6869 Batch590 — shared TSX component candidates

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. B589 eight component paths reconciled; eight new bodies retrieved, fixed SHA matches 8/8. Selected excerpts reviewed, no overlap.

| Path | Fixed SHA | Static classification |
|---|---|---|
| components/deferred-dashboard-charts.tsx | 9d24f3d21d7e1d74b97ffa2ecf415a18400f928d | lazy chart import, startup gate, intersection observer fallback and cleanup |
| components/earnings-provisional-summary.tsx | 04342586b593e66495b90f500b7336333d1f3d81 | stored provisional score admission, latest-row consistency and coverage display |
| components/economic-terrain.tsx | ed2d98cc563f3992a8fbd359ddc1351f6d2a1ce5 | domain score validation, date deduplication and period filtering |
| components/fomc-countdown.tsx | c67ad9c2595c54585e34635d6395c8e63c29e72c | countdown presentation using existing schedule helpers, timer cleanup and image fallback; excerpt only |
| components/investor-search-guide.tsx | b9c8f1867e854e00e246eb4c50e407d2f266bed6 | structured help content and accessible collapsible navigation presentation |
| components/iran-published-chart.tsx | b3660f86fd474197a98f48733203ddd5f3a81b25 | publication-time chart with daily/intraday provenance separation, missing-data discontinuity; excerpt only |
| components/korea-composite-plot.tsx | 2e3a3d02507b69296a1d7532186d4caf0f541331 | domain chart adapter, existing score selection and explicit null gap behavior |
| components/live-score-value.tsx | 42d550737b2c30ae02df6973e42052e08cd607e7 | score-change presentation using existing motion helper |

Reuse candidates: deferred viewport loading, observer and timer cleanup, score/phase/latest consistency checks, time-window filtering, explicit missing-data gaps and existing motion helper. Review candidates: calendar round-trip validation and duplicate-date conflict policy, score/coverage range checks and runtime shape admission, timestamp bounds before formatting. Preserve publication vs daily model provenance and domain scoring; no extraction or product UI modifications authorized. External image fallback is a presentation dependency, not a generic network execution skill. Static source evidence only; no browser/API invocation, tests or operational changes.

Component TSX evidence 16/88; total TSX 17/221 including one historical app file. Expanded fixed-scope evidence 3710/3914 (94.79%), remaining 204 TSX. TS/SQL/MJS/shell unchanged. Next B591: reconcile B589–590 paths and inspect next eight shared TSX components. Six-workstream design criteria remain separate; overall project not certified complete.
