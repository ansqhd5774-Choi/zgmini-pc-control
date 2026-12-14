# #6869 Shared skill survey — Batch226

## Scope and fixed evidence

- Control repository: `ansqhd5774-Choi/zgmini-pc-control`.
- Control branch: `codex/shared-skill-library-20261212`.
- Previous branch HEAD / Batch225 final correction commit: `a4c3827faa9a4d0f36021991f3548e44f7b351d7`.
- Previous Batch225 final ledger blob: `574d56720fa516e0bb85fee7758fde38161e9285`.
- Product source repository: `ansqhd5774-Choi/zgmini`.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous cumulative count: 1,039 / 3,485 = 29.81%, Controller 292 / Product 747.
- Eight complete Product test-contract files were inspected. Each file was fetched twice from the pinned Product commit; repeated Blob SHA values matched 8/8.
- Static source/test-contract analysis only. No tests/scripts were executed; no provider/API/database calls, PC access, production changes, publication, installation, workflow or schedule/configuration changes.
- Denominator remains the inherited 3,485 historical survey units, not a live repository file count.

## Index and duplicate reconciliation

- Re-fetched Batch225 final ledger blob `574d56720fa516e0bb85fee7758fde38161e9285`; branch HEAD before Batch226: `a4c3827faa9a4d0f36021991f3548e44f7b351d7`.
- Re-fetched B75 Product baseline and B76–B164 consolidated index. Product baseline contains 124 paths. Consolidated index blob: `88bf0d514330f701bf518785629468a825225d48`. Checkpoint blob: `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Retrieved all 228 #6869 issue comments. Selected exact-path comparisons against returned comment bodies: 0.
- Product source tree at pinned commit: 3,057 entries; recursive listing `truncated=false`.
- All eight selected paths exist in the pinned Product tree and are absent from B75 Product baseline, B76–B164 consolidated index and all 228 returned issue-comment bodies. Exact-path duplicates: 0.
- Two-fetch source SHA verification: 8/8 matched; partial/failed selected reads: 0.

## Full-source review register

| # | Product path | Blob SHA | Bytes | Static behavior / reusable contract | Boundary / reuse note |
|---|---|---|---:|---|---|
| 1 | `tests/theme-biotech-optional-r1.test.mjs` | `319ee8d5775052f698534a149cf59dc5cf3b641a` | 5,714 | Adds a biotechnology theme only from an explicitly approved and reconciled 252-point derived sidecar. Requires eight live themes, aligned time series and matching provisional points; validates source lineage, methodology, local bars, derived-license and upstream-rights flags. Optional-theme failure or unavailable DB read does not block already published themes. | An owner-authorized validation can disclose unsettled anonymous upstream rights but must not claim they are verified. A provisional or private sidecar is not public merely because its shape is valid. |
| 2 | `tests/theme-biotech-public-r7.test.mjs` | `97c7f68dea87ad0df649418c4c7dcecb5e98e41b` | 12,942 | Requires explicit opt-in and prior publisher authority for biotech R2; bounds the collection window; private cycle writes immutable local outputs only; versioned publisher touches only the biotech key and preserves the previous seven themes/R1. Reader accepts only the biotech addition, verifies readback and avoids reposting unchanged scores. | Private computation, candidate storage, publication authority and public D1 publication are distinct. An unchanged result is not a new write; source drift or absent authority blocks publication. |
| 3 | `tests/theme-biotech-shadow-r5.test.mjs` | `6b43b12203a5a130bb97edcfade46802876f8bd2` | 5,106 | Produces a 252-point private shadow comparison from IBB/XBI vs SPY without changing the prior public record; detects raw SHA tampering, saves immutable derived output and treats an identical rerun as existing-identical. Read path queries only the existing biotech public key. | Shadow output cannot be treated as public or as a provider result. Keep raw-source SHA binding, prior public record immutability and zero public/provider writes in the shadow stage. |
| 4 | `tests/theme-data-center-power-publish-r3.test.mjs` | `9f72da780a544beb2977c8e7c831d609ce11c1f3` | 8,296 | Adds a data-center power theme through an isolated tenth-key publication flow. Reader explicitly represents anonymous and commercial rights as unverified unless evidence supports them; private mode makes no D1/public writes; explicit publisher approval is required to read the verified candidate and publish the tenth key. CAS/readback preserves the original nine keys and rejects rewritten history. | Do not silently infer publisher approval, account standing, anonymous scope or commercial rights. Optional ninth/tenth theme handling must not block existing themes or mutate their keys. |
| 5 | `tests/theme-data-center-power-r6-gate.test.mjs` | `a5f90c14c55b24be3a1249a51ac7522cb20f5fd8` | 6,919 | Gates deployment on connected-main/source SHA, production check, complete core and candidate availability. R6 changes only the tenth scheduled runner and leaves original R5 private bytes intact; Desktop one-click flow requires an explicit human publisher response; task identity comes from verified Task XML rather than launcher location. | Source drift, incomplete core, absent tenth input or missing production check block publication. No broad task or existing theme state changes are allowed. |
| 6 | `tests/theme-data-center-power-reader-r1.test.mjs` | `f675051258e97cc85631d6f555e6cc191ec8bbc7` | 2,850 | Public reader accepts an additional theme only when rights, source lineage and all 252 matching sessions are verified. It reads the dedicated public-feed key and appends one theme to the stored nine-theme base; missing or denied evidence leaves the base unchanged. | Account/redistribution evidence is mandatory. Do not append a theme from a candidate alone or from partial, mismatched or stale history. |
| 7 | `tests/theme-data-center-power-task-r5.test.mjs` | `97ab1e507af49d782ae9760a3eb588c2aaecd1c2` | 3,786 | Mirrors an existing scheduled task while preserving trigger identity/settings, changing only the new URI/action. Verifies exact runner path, Desktop interactive principal and execution limit; refuses trigger/settings/action drift, password principal and unsafe paths. Generated CMD is ASCII CRLF, private-only and logs beside itself; installer uses immutable source and avoids broad task modifications. | Existing task XML is the source of truth. A mismatched schedule or principal requires manual review; generated command must not include publication flags or modify unrelated scheduled tasks. |
| 8 | `tests/theme-publication-recovery.test.mjs` | `050d0c98e989322a3bb989c1dd75697ab8be8531` | 3,113 | Reconstructs delayed optional-theme history only from verified matching stored history; refuses missing/conflicting seed data and does not invent boundary points. Provisional points remain visible while delayed themes stop at their last real observation. Recovery claims only its own publisher slot and preserves source, lease and CAS guards. | Last real observation, provisional current point and delayed theme history remain distinct. Recovery must not fabricate dates or bypass exclusive ownership, source pin and compare-and-set requirements. |

## Cross-file conclusions and reuse boundaries

1. **Optional themes need an isolated evidence-to-publication pipeline.** Private shadow, immutable candidate, owner approval, rights verification, publisher opt-in, dedicated public key and exact readback are independent gates.
2. **A 252-point series is a structural requirement, not proof of source rights.** Matching dates and methodology are necessary alongside local raw-byte hash, upstream license/redistribution evidence and publisher authorization.
3. **Prior public theme state must be preserved.** Biotech and data-center additions use separate keys/slots; failure or staleness of optional themes must not block, rewrite or downgrade already published themes.
4. **Rights uncertainty must remain explicit.** Anonymous source scope, account standing, derived license and commercial/redistribution rights cannot be inferred from a successful collection or a structurally valid candidate.
5. **Deployment and scheduled-task changes are narrow and source-pinned.** Verify exact main/source SHA, production check, Task XML, runner path, principal, trigger and action; change only the designated optional-theme runner.
6. **Delayed/provisional history must retain its real observation boundary.** Do not interpolate or synthesize absent points; recovery requires verified seed identity and the same source/lease/CAS controls as ordinary publication.

These are reusable contracts observed in test sources. No theme computation, provider retrieval, local candidate generation, D1 publication, scheduler change, PC access or public output mutation was performed in this batch.

## Accounting and resume

- Previous cumulative count: **1,039 / 3,485 = 29.81%**, Controller 292 / Product 747.
- New full-source reviews: **8 Product paths**; repeated Blob SHA matches 8/8. Partial reads 0; unresolved paths 0.
- Exact-path matches against #6869's 228 returned comments: **0**.
- B75 Product baseline and B76–B164 consolidated index exact-path matches: **0**.
- New cumulative completed count: **1,047 / 3,485 = 30.04%**.
- New totals: Controller **292** / Product **755**; remaining **2,438**.
- Denominator remains the inherited historical survey population, not a live repository file count.
- Batch226 is static evidence only. No tests/scripts, DB/provider/API, PC, production source, publication, installation, workflow or schedule/configuration changes.
- Next: **Batch227**. Preserve B75–226 source/ledger pins and exclude every previously indexed or mentioned path.
