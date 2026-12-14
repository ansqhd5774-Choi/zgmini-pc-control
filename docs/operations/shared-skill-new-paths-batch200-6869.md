# #6869 Shared skill survey — Batch200

## Scope and fixed evidence

- Control repository: ansqhd5774-Choi/zgmini-pc-control.
- Control branch: `codex/shared-skill-library-20261212`.
- Product source repository: ansqhd5774-Choi/zgmini.
- Fixed Product source commit: `584c3aec41edb91ca0b3a51c467fcddc9efa9022`.
- Previous completed batch: Batch199. Ledger blob `f9feb3ade452bf65b7e34923773024313c6c3b34`; cumulative 831/3,485 (23.84%), Controller 292 / Product 539.
- Static source/test review only. No tests, browser harnesses or scripts were executed; no DB/provider/API requests, local PC access, source/data mutation, publication, installation or schedule/configuration changes occurred. The contracts below are static source observations, not execution evidence.

## Index/checkpoint and prior-path reconciliation

- Re-fetched B75 Product baseline index blob `48222b8b519b559721101a99e4bd7ea01f05a78c`, B76–164 consolidated index blob `88bf0d514330f701bf518785629468a825225d48`, and checkpoint blob `2f3302d0303237eea28570b38c8d8693787b2f4a`.
- Checkpoint remains COMPLETE with 85 completed records; `indexBlobSha` matches the B76–164 consolidated index.
- Canonical index/checkpoint implementation remains PR #7129 (closed/merged=true), stacked onto `codex/shared-skill-library-20261212`; #7109 remains a closed duplicate draft (merged=false).
- B165–198 delta ledgers were fetched and scanned in bounded groups. All eight final paths have zero exact-path matches in those records.
- B75 baseline and B76–164 consolidated index also show zero exact-path matches for all eight candidates.
- No previously credited source/test path is counted again.

## Full-source review register

All eight files were fetched from Product commit `584c3aec41edb91ca0b3a51c467fcddc9efa9022`; each returned Blob SHA was used for a second full-body readback.

| # | Path | Blob SHA | Verified behavior / reusable contract | Static boundary / improvement candidate |
|---|---|---|---|---|
| 1 | tests/economic12-four-issues-r8.test.mjs | 77fc9227e487cbc0eba2e0e23a19b77aeeda4e0a | Economic detail tests limit dashboard score-zone colors and guide thresholds to the twelve approved detail charts; five comparison slots fall back only to validated saved series with matching lineage; page displays stored indicators and Growth 24/24 without inventing raw values; navigation remains a simple return path without added development links. | Comparison fallback requires same-lineage saved series; missing peer data cannot be replaced with unrelated current values. This is primarily a UI consistency contract, not an economic calculation test. |
| 2 | tests/beginner-risk-guide-r1.test.mjs | 4e247f26c263d30ec8c3795026423bfca1717264 | Beginner guide covers all eight approved risk detail pages and remains a read-only interpretation layer; explanations omit model weights, explain score direction and stock-market caveats; earnings guide uses only its independent four-factor risk contract, exposes exactly four risk factor labels and does not expose the twelve-domain catalogue. | Educational copy must not become an alternative scoring or data layer. Keep public explanations separated from internal weights and preserve the four-factor earnings-risk lineage rather than substituting market-score domains. |
| 3 | tests/r4-economic-fund-flow-stored-display-57.test.mjs | 2f2b360951923f2d6be2282fd8b941c75b37fc59 | Fund Flow R54 uses four distinct SEC monthly factors and fixed approved weights; real last SEC observation month survives adapter/composite/UI, not API retrieval date; a new official monthly row can change score, but a later query alone cannot; retrieval timestamp metadata is not an official release; exact unrenormalized weighted score, four source IDs and original monthly periods are mandatory; legacy/candidate/partial/invalid state fails closed; chart uses actual monthly dates and rejects synthetic retrieval-day points, duplicate conflicts and future/impossible values. | Four factor provenance and source month must remain explicit. A new retrieval time cannot advance the score without a new official SEC row. Older compatibility metadata may use updatedAt only under the exact pre-metadata contract; do not generalize this exception. |
| 4 | tests/r4-economic-employment-stored-display-50.test.mjs | 8a9dac9c4964eecef05c71a4bfe6769aab9bf7d0 | Employment R54 CM-R1 uses fixed BLS 30/30 and DOL 20/20 four-factor allocation; a new DOL weekly factor changes current score without forcing BLS observation dates to update; composite may omit aggregate methodologyVersion while preserving factor lineage; detailed R6 29 features cannot be passed off as R54 four-factor score; partial/missing/wrong factor/date/aggregate fails; valid 0/100 remain numeric; contradictory duplicates or synthetic current points suppress chart; page keeps R54 headline separate from independent R6 29-row GET. | Weekly DOL and monthly BLS have independent calendars. The 29-feature R6 detail and four-factor R54 score are distinct products; do not allow the former to masquerade as the latter. |
| 5 | tests/employment-r54-stored-calculation-event-1335.test.mjs | b64981e9224b18a8acc9100a60b8a9a1236ad21a | Stores an Employment R54 calculation event exactly once at the verified score-commit date, with matching snapshot day/current and stored_at in existing SQLite table; weekly DOL updates current score without rewriting genuine older monthly values; same-day monthly backtest anchor is replaced only by exact committed verified R54 event; R6 lineage, missing factors, wrong provider, tampered score and stale clock cannot become events; writer records inside store.writeScore; public GET and R6 API do not append events. | History events must be tied to the successful score commit, not client rendering or API reads. The tests use temporary SQLite and writer fixtures; do not infer permission to append events outside the existing writeScore boundary. |
| 6 | tests/economic-score-trend-calendar-day-r62.test.mjs | 7289aba6636bd54d8f0683c26d5bfd22b8006f27 | Strict UTC score-observation-day validator accepts valid leap-year/month boundaries and rejects impossible dates rather than normalizing; malformed latest point cannot replace last genuine score day; economic detail trend keeps gaps/latest valid marker; month-only raw trends remain distinct from daily score history; stored-only selection preserves null and zero. | Calendar validity must not convert malformed dates into future observations. Daily score days and month-only raw trend periods are separate units; preserve null gaps and actual stored latest points. |
| 7 | tests/w06-production-singlepoint-readonly-r1.mjs | 8091a665edbc87e70eeff0e2669d588ba80ed7a3 | Playwright production single-point read-only harness imports Chromium, writes local fixture artifacts, and uses isolated browser setup; source is a distinct UI/runtime verification asset rather than a unit test. | This harness launches a browser and writes files, so it was not executed in the static survey. A “read-only production” label does not make browser startup or artifact creation effect-free; its runtime endpoint and local data scope require explicit authorization before execution. |
| 8 | tests/company-universe-archive-coverage.test.mjs | 01afbed303df046f2bdcdc65517912361458318c | Offline ZIP/Company Facts coverage contract joins listed securities and distinguishes missing vs corrupt CIKs; rejects duplicate CIK and invalid ZIP; two verified official directories match stored submissions without SEC downloads or fabricated CIKs; reverse stored-price identity join counts missing/ambiguous/duplicate identities without reading the facts archive. | Coverage denominators and identity joins are distinct: security list, issuer CIK, official directory, stored submission and facts archive are separate evidence sources. Corrupt archives must not be counted as ordinary missing data; offline validation must not silently turn into SEC download. |

## Cross-file conclusions and reuse boundaries

1. **Fund Flow and Employment R54 are observation-driven composite domains.** Monthly SEC factors and weekly DOL factors retain independent source dates; API retrieval or a new weekly input cannot fabricate monthly observations.
2. **Calculation history belongs at the score commit boundary.** Employment R54 events are written only with the verified score transaction; public GET/R6 detail reads never append events. Keep current score, historical source rows and calculation receipts distinct.
3. **UI and beginner guides are downstream interpretation layers.** Same-lineage fallback, fixed risk taxonomy and public omission of model weights prevent explanatory views from becoming alternate calculators.
4. **Calendar-day validation is strict and UTC-based.** Reject impossible dates rather than normalizing; retain daily score dates separately from month-only source periods.
5. **Company coverage is a multi-identity reconciliation problem.** Securities, issuer CIK, directory entry, stored submission and facts archive cannot be collapsed into one count; corrupt ZIPs and ambiguous IDs remain explicit rejection categories.
6. No runtime issue was reproduced. No tests or browser harnesses were executed. All findings are static source/test-contract observations only.

## Accounting and resume

- Previous cumulative completed count reused: **831 / 3,485 = 23.84%**, Controller 292 / Product 539.
- New full-source reviews: **8** Product paths; exact-path matches in B75 Product baseline, B76–164 consolidated index and B165–198 delta ledgers: 0; partial reviews: 0; unreviewed: 0.
- New cumulative completed count: **839 / 3,485 = 24.07%**.
- New totals: Controller **292** / Product **547**; remaining **2,646**.
- Denominator remains the inherited historical survey population, not a fresh current repository file count.
- Batch200 is static evidence only. No tests/browser harnesses/source scripts/DB/provider/publication/operating changes.
- Next: **Batch201**. Preserve B75–200 source and ledger pins; exclude all prior-mentioned paths; reuse the existing checkpoint/index and select only new Product source candidates.
