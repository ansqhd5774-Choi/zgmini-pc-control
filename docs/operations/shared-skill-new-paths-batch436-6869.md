# Batch436 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Four shorter sources reviewed in full; four longer sources reviewed through selected declarations and validation expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/phase2-sensitivity.mjs | 566d657023dfe2ed468f277a3e6fc8ca0281f4d2 | Selected smoothing-window admission, common-date alignment, contribution reconciliation, signal lag and missingness analysis declarations. |
| worker/phase3-korea-stock-price.mjs | fe5956fee98f452dd30ac8e9cb338a1e7138cddd | Selected provider error classification, stock page parsing and field quality summary. Legacy probe success expression uses stock response JSON; independent legacy parsing requires review. |
| worker/projection-builders/credit-current-score-anchor.mjs | 1c285d769bfdb78e5c869206cd851f415ec91d18 | Display-only current point insertion conditional on finite score and supplied scoreMatch flag, preserving earlier points. Caller verification and strict calendar admission not certified. |
| worker/projection-builders/credit-risk-stored-history.mjs | c8c73a1c4278f179841b8b7fd0462669680f663d | Stored history anchor parity, conflicting duplicate rejection, score range and observation bounds, explicit mismatch and disconnected states. |
| worker/projection-builders/inflation.mjs | 23fe332bcf74761f0aea9c3e715e828beeb63601 | Selected calendar shift, trend/comparison and previous-feature projection declarations; calculation correctness not independently certified. |
| worker/projection-builders/koreaFearGreed.mjs | 00c09a198177ce43f37eeab227586557c7e910f5 | Selected revision filtering, stored snapshot normalization and named private-field omission; denylist does not certify absence of other sensitive fields. |
| worker/projection-builders/liquidity-stored-history.mjs | 41663a96abae4bc4ef749b81747238c48215dbf1 | Additive stored history, monthly latest observations, previous values and bounded-lag comparisons; same-date map overwrites conflicts and date predicate checks shape only. |
| worker/projection-builders/recession-stored-history.mjs | 648ea98db5fe4a86db078d0fe4342e9ffc484a4e | Display-only component history and current-value parity, calendar-month comparisons and null missing periods; duplicate map entries may overwrite conflicts. |

## Reuse and authority boundaries
- Candidates: sensitivity reconciliation, provider error classification, stored score anchoring, conflict rejection, period comparisons, public projection and preservation of missing values.
- Existing score methods, weights, source semantics, provider rights, credentials, schedules and publication/storage authority remain unchanged.
- Review candidates: same-date map overwrites, shape-only date checks, caller-supplied parity flag, private-field denylist completeness, and legacy probe response attribution. Static observations are not confirmed production incidents or approval to modify behavior.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2163; Controller 292; total 2455; MJS 2439/3485 (69.99%); remaining 1046; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch437, next eight unregistered Product MJS.
