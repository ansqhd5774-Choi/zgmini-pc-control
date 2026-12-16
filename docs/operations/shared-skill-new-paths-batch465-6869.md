# Batch465 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Four full source reviews and four selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| r17-sip-probe/historical-probe.test.mjs | 6f7d0a252699314d680a9247f046548adf98faa6 | Selected tests: fixed historical windows and universe, delay gate, explicitly labeled fallback, quota and pagination, redaction, claim and remote readback. No runtime proof. |
| r17-sip-refresh-b/adapter.test.mjs | 7c3c1479f2feeb5a74aafe8945e0ab1d159cd36d | Full: fixed one-file event/manifest, legacy route rejection, prior authorization, quiet Core, sanitized result and journal warning fixtures. Not executed. |
| r17-sip-refresh-b/auth.mjs | d470f573c7410044b6e746069acb61a9d40e93e8 | Full: bounded exact request, runner/event context, control SHA and manifest digest, frozen authorization. Manifest scope requires separate validation; frozen object not independently authenticated. |
| r17-sip-refresh-b/install-core.mjs | 98dfa53cec4eb66c50d83e453aef197719f1f8cd | Selected declarations: baseline/candidate, target and protected roster, manifest/preimage/candidate validation and installation coordinator. Historical effectful implementation not certified. |
| r17-sip-refresh-b/install-core.test.mjs | 1b4c97a91d782054b507f97428bbd943e8536d41 | Selected tests: one-file scope, unrelated dirty state preservation, candidate hashes, single claim, rollback and Core restoration, uncertain rollback retention. Not executed. |
| r17-sip-refresh-b/upload.mjs | 75f7c219c5c63daeda32ae1ff283b91efeba49c8 | Full: bounded result projection, reauthorization and paired create-only byte readback. Same limitation family as Batch464 SIP uploader: candidate SHA equality not enforced, raw run identity missing, failure reports lack request binding and incomplete delivery does not downgrade status. Separate execution/delivery states needed. |
| r17-sip-refresh-b/windows.mjs | e75505768688371b416172d8e4adb84a68832ccf | Selected declarations: source hashes, target cleanliness, atomic config write, Task and Core observation, Windows adapter and journal preservation. Actual rollback and effects not fully reviewed. |
| r17-sip-refresh-b/workflow.test.mjs | 177b1edddc9ad6a179002a412edc89c155f34909 | Full: test asserts historical intake workflow absent, one-file exact manifest, protected roster and forbidden effects. Retirement fixture only; actual workflow absence not independently inspected. Keep historical adapter separate from reusable pure validators. |

## Reuse and authority boundaries
- Candidates: fixed-window historical validation, fallback labeling, scoped source/preimage checks, rollback and paired readback. SIP refresh and three-file SIP share a similar authorization/report family but retain separate scopes; no semantic equivalence or authorization transfer inferred. Retirement test is not live workflow proof. No tests, simulation, PC execution, installation, provider requests or operational changes performed.
- Product MJS 2176/2176; Controller 492/1309; total MJS 2668/3485 (76.56%), remaining 817; total unique assets 2684. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch466.
