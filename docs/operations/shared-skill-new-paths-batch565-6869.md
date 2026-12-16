# Batch565 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 3, selected excerpts 5 (one test-title-only review).

| Path | Blob SHA | Static classification |
|---|---|---|
| writer-b/w04-r54-threefile-candidate.test.mjs | fd60fc97561deb12eba69d1cdfe2b0b51a2940fc | Full source: exact three-file manifest, insertion/postimage and protected scope, Task digest and pending approval denial; not executed. |
| writer-b/w06-cnn-minute-ninefile.test.mjs | ace0b038d4d7bed0f3278c06841a84e4ece8605d | Selected test titles only: nine-file scope and one-file collection wait CAS/maintenance; underlying assertions not reviewed or executed. |
| writer-b/w06-cnn-minute-pause360.test.mjs | f40043d229fb476739bab71a11b4cd976860a0fa | Full source: exact maintenance-only delta, nine-file scope, protected files and runtime consumers, 360-second bound; not executed. |
| writer-b/w06-cnn-ts-scope.test.mjs | 922f8449b77b9b1ce674217d8878f0f4c14c7422 | Full source: exact TypeScript allowlist parity across A/B, traversal and case rejection, manifest digest and scope fixtures; not executed. |
| writer-b/w06-quota-compat.test.mjs | b52ec4b28a813ed0f3370bcd436aefaff26d707d | Selected excerpts: legacy CRLF quota ledger and policy fixture, isolated patched module and concurrent Node worker tests; not executed, no live provider limit verification. |
| writer-b/windows-adapter.mjs | 3f7c214f376d978d44fb3bfe28fdb169610decfc | Selected functions: fixed process adapter, bounded import presence probe, durable backup, unrelated dirty snapshot, scoped preparation and controller protection observation; entire operational adapter not reviewed. |
| writer-b/windows-guards.mjs | 416c8a7301d56da61ad3056217ad015561c35773 | Selected functions: Task XML decoding, idle and maintenance predicates, source pair restoration, inhibition and exact first-hop launcher attestation; effectful guard methods distinct from pure predicates. |
| writer-b/windows-guards.test.mjs | b6ef4250df5551200396a78640e6c001cf8c7a86 | Selected test excerpts: inhibition without process termination, Task encoding, readiness/lock checks, launcher resolution, drift and fresh source pair restoration; not executed. |

- Reuse candidates: exact approval delta and path allowlist fixtures, Task XML decoding and readiness predicates, bounded import observation, quota compatibility fixture patterns. Task inhibition/restoration and Windows adapter effects remain separately scoped. Test titles alone cannot establish assertion coverage, and historical quota fixtures do not verify current provider limits. No new execution authority implied.
- Prior import findings and preview upload ACK versus byte readback distinction retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1292/1309; total MJS 3468/3485 (99.51%), remaining 17; total unique assets 3484. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch566.
