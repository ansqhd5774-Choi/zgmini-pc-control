# #6869 Batch581 — remaining app TS and five API contracts

Fixed Product commit 584c3aec41edb91ca0b3a51c467fcddc9efa9022, tree ddf902ad35713fd876843f0aacd2e61fb542e91d. Eight new source bodies retrieved; fixed SHA matches 8/8. Returned bodies reviewed; no overlap with prior batches. No runtime invocation.

| Path | Fixed SHA | Static classification |
|---|---|---|
| app/api/api-connection-health/route.ts | d583e063b8dd27d3bddd2dabe7a75e3889cfbebc | public sanitized aggregate adapter; private telemetry boundary delegated to existing callee |
| app/api/asset-bubble-detail/route.ts | 1aa5582c220fadc083624076fc2b7a29248b653e | stored public projection GET; no collection/calculation declared, fixed projection key |
| app/api/collection-health/route.ts | 935a34888e4ecb7486913240c3783cea566b85b4 | fixed health reader delegation |
| app/api/community/messages/route.ts | 7aa94f9c7773235d377eae623ca3dc7c758a601a | GET/POST community adapter; authentication and mutation checks remain in shared callee |
| app/api/community/reports/route.ts | a19294858a410742b3afd07daea965c640d3aa82 | POST community reporting adapter; mutation-capable, preserve existing authorization |
| app/companies/ionq/filing-snapshot.ts | 6202fa46f880db464e4fae70261bc1868b8ede93 | fixed dated public filing fixture and unit-sensitive formatting; not live source or independently verified facts |
| app/earnings-recession/earnings-bea-s6-source.ts | 8bedbf0e9838b3a9140ff8d0a3b0f3a980f51440 | stored observation adapter with version/status/array admission; returned row cast is not comprehensive runtime validation |
| app/guide/fear-greed/route.ts | 84297a407fab311b1f0bbd36375d265d3150cfd0 | fixed permanent redirect, domain routing reference |

Reuse candidates: stored projection reader delegation, sanitized aggregate projection, version/status admission, unit-aware presentation formatting. Do not treat HTTP method or comments as independent effect proof; retain community authorization boundary and fixed domain identifiers. Candidate validation improvements: verify typed row fields at untrusted boundaries where contract requires them; keep source-period and independent diagnostic calculations separate. No production API access, DB mutation, tests or operational changes.

App non-API TS 10/10, API TS 5/57. Expanded fixed-scope source evidence 3633/3914 (92.82%), remaining 281 (TS 52, TSX 220, SQL 9). MJS/shell 3561/3561 unchanged. Next B582: API route contracts in fixed path order, and six-workstream evidence reconciliation. Overall project not certified complete.
