# Batch352 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit/tree: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two source reads matched 8/8; pinned tree SHA recorded.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| dashboard-inflation-detail-route-r3.test.mjs | 568dc65c413222d2ea9823cb846d0c526c7ee7f3 | Stored-only GET projection, exact key/SELECT mock, zero preservation, stale rejection and seven-route static parity. |
| dashboard-market-split-layout-r1.test.mjs | 0f1292ee17bda6a6ad1c7506766fbb9c48d63a5b | Static container-responsive split layout, independent panel headings and mobile-scoped tooltip stacking. |
| dashboard-provisional-summary-hidden.test.mjs | f8ff0650aa96f98617ef0d5fe4216f08c34c7b02 | Static removal of duplicate provisional summaries while retaining selected risk data path and native links. |
| dashboard-risk-inflation-r2-parity-r42.test.mjs | 926698d57b762c87144f5b69324c751d32c03a67 | Shared stored R2 endpoint across dashboard/detail, READY score admission, no unrelated diagnostic or arrow fallback. |
| dashboard-risk-provisional-display-r50.test.mjs | 57ac5179f94da26c101d54b020bb47cb367ed0c2 | Scoped provisional selection for two risk streams, history and coverage consistency checks, confirmed fallback and arrow suppression. |
| dashboard-secondary-two-panel-r1.test.mjs | b2a49c5a7ea9e61116292fdb029f8039c60abe9a | Static deferred sector/theme chart layout, removed dashboard/menu entry without deleting standalone route, responsive stacking. |
| data-sources-design-r1.test.mjs | 8ddbfbbee14f7ebec9cb504afaaabe64874b0f7e | Static source disclosure and canonical route, originating versus distributing agency, observation/release/update dates, missing/provisional and redistribution distinction. |
| debt-risk-full-parity-r1.test.mjs | 8d081c373ab111b02c2795165b1cf8c766287f0a | Static five approved indicator IDs and pending candidates, stored endpoint, previous-value and trend display, responsive table/card parity and isolated favorites. |

## Reuse and authority boundaries
- Candidates: stored-only GET and freshness rejection, exact endpoint parity, scoped provisional selection and confirmed fallback, responsive container isolation, source and redistribution disclosure, raw versus score presentation.
- Inflation GET fixture uses injected store/mock SELECT and synthetic clock; preserves actual zero and rejects stale scores. Seven-route source assertions are not evidence of all routes, current D1 contents, deployment or runtime read-only enforcement. No live endpoint call.
- Dashboard/detail inflation must use the same approved stored R2 projection, not unrelated Price diagnostic. Provisional selector applies only to two specified risks and rejects inconsistent phase/history/coverage fixtures; never generalize as permission to promote provisional output or suppress provenance. Static summary removal and arrow rules are local presentation decisions, not data deletion or formula change.
- Container and secondary panel assertions use CSS/source strings, not actual browser layout or accessibility proof. Retaining standalone outbreak route despite menu removal is distinct from removing functionality. Fixed breakpoint and tooltip styles are local contracts.
- Source page test checks wording and route metadata only; it does not establish indexing, actual provider availability, attribution accuracy or redistribution rights. Observation, publication and update clocks are distinct; missing is not zero.
- Debt test checks approved IDs, pending candidates, stored route and static responsive markup; pending labels are not approved sources or scored factors. Missing prior values remain unknown. No actual viewport or runtime verification.
- Tests executed 0. No PC/provider/D1/CI/subprocess execution, credential access, operational changes or global skill promotion.

## Inventory
- Product 1491; Controller 292; total 1783; MJS 1767/3485 (50.70%); remaining 1718; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch353, next eight unregistered Product MJS.
