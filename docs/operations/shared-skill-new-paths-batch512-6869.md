# Batch512 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, initial source SHA matches fixed tree 8/8; two full reviews and six selected assertions reviews. Second parallel fetch interrupted by a SHA comparison error on public-source-ci-guard; individual retry matched fixed SHA. Other second-fetch results not independently confirmed. Text equality not asserted.

| Path | Blob SHA | Static classification |
|---|---|---|
| tests/public-a-pin-failure-receipt.test.mjs | c57698823da7ab80ceeb3079fac7be8add7f8860 | Full: historical pin failure receipt, exact workflow and skipped execution proof, idempotent marker, hosted no-replay reporting. |
| tests/public-controller-tree-readonly.test.mjs | 93f1877525e15c98bca226a3d41e6d9f835f4e00 | Selected assertions: immutable registered tree and installed byte verification, authenticated blob identity, bounded verifier download and selective overlay contract. |
| tests/public-migration-job-inventory.test.mjs | 45ddd49f36b01395330468b7ab8fe96a4543faf0 | Selected assertions: self-hosted owner/dependency admission, private-only disposition and mixed job mapping; partial inventory review only. |
| tests/public-native-writer-b-observe.test.mjs | 67544571d63607efc631189aa5ee368b31fc3821 | Selected assertions: exact receiver artifact digest and pair, missing/skipped distinction, bounded GET adapter, diagnostic-only result. |
| tests/public-pc-failure-observe.test.mjs | 77fb5ce4f47ea2743fbcc9090e5a8a0348ea3ecb | Selected assertions: exact public run and source job outcomes, redacted summary and independent workflow verification; no incident authority or PC retry. |
| tests/public-pc-job-candidate.test.mjs | e064bf5aed6578f3bdf875a816d0793cf1600092 | Selected assertions: owner read-only candidate, request digest, original postcheck identity, scope rejection and no execution authorization. |
| tests/public-source-ci-guard.test.mjs | fbf20ac3397c5fa918a44a4a4d5efb75d9286255 | Selected assertions: hosted same-repo owner source CI, untrusted event rejection, archived fixture and historical approval boundaries; partial aggregate suite review. |
| tests/public-source-ci-pair-parity.test.mjs | d0daa944332ac8a9f0537b2af6be2e762cddc9a4 | Full: four hosted source lane contract inventories, isolated physical adapter, trigger coverage and single common parity audit. |

- Test-only reuse candidates: immutable tree verification, bounded artifact observation, idempotent failure reporting, candidate admission, hosted CI parity. No live operational authorization inferred.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 868/1309; total MJS 3044/3485 (87.35%), remaining 441; total unique assets 3060. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch513.

## Batch513 follow-up correction
- Batch512 second-fetch reconciliation: seven records matched directly; public-source-ci-guard recorded SHA was 38 characters due to transcription omission. Fixed tree and independent source fetch confirmed 40-character SHA fbf20ac3397c5fa918a44a4a4d5efb75d9286255. Both canonical SHA fields and this table corrected. No new path counted for correction; text equality not asserted.
