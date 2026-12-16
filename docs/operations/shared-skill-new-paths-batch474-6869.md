# Batch474 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Five full source reviews, three selected declaration/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| sidecar-b/pinned-candidate.test.mjs | 6b9b1a86eaebbcafc0b3076afc615df7586f2c76 | Full: Windows-only fixture, mocked Git status, candidate hash, tracking and dirty rejection, temp cleanup. Windows cases skipped elsewhere; mocked Git does not establish real checkout provenance or redirect resistance. |
| sidecar-b/preflight.mjs | bdc04b7d31e6068589e55348c2d6d8e974366550 | Full: delegated committed approval read, SHA40 validation and frozen candidate pin; CLI writes GitHub output metadata. Trust depends on injected reader and environment, not an independent authorization or operational effect. |
| sidecar-b/public-v3-independent-owner-b-once.mjs | 7e4ba7b0839be11fdeca7a5d61b2b6d4c7c01ddf | Selected declarations: reviewed source merge/closure, installed ancestry, exact owner effect consent, terminal failure classifier and candidate execution. Full authentication, CAS and transaction semantics not reviewed; historical route is not generic authority. |
| sidecar-b/public-v3-independent-owner-b-once.test.mjs | d93c6a0b3eb971008c619beed4d8e6b5347db398 | Selected test names: separate owner effect consent, immutable merge/closure, installed ancestry, rollback versus no-write rejection, postcheck and unknown lease release. No executed test or real PC proof. |
| sidecar-b/public-v3-independent-preimage-readonly.mjs | 618617ab242d53822ecb59cfb8cf65f1becbda00 | Selected declarations: independent owner/source verification, fixed file and preimage/resource assessment. Readonly PASS is not approval; API identity, snapshot freshness and implementation effects not fully reviewed. |
| sidecar-b/public-v3-independent-preimage-readonly.test.mjs | ef6883bd66d14d09a7d49d2acb680235edf1a335 | Full: readonly proof flags, exact preimage pins, unknown/deferred resources and source-pattern negative checks. Synthetic booleans and regex absence do not independently prove runtime absence of effects. |
| sidecar-b/r3-successor-contract.test.mjs | 05441f2284385e57fbe27f1021b661b607b1aac8 | Full: successor manifest, exact previous bytes, one source pin replacement, negative candidate changes and observation drift. Historical digests are not transferable authorization; tests not executed. |
| sidecar-b/receiver.mjs | e56d4a9545231f9fb1fabc67d98d34ef39c4b0ce | Full: fixed admission to Windows IO and one-file apply composition, protected observer function required. Observer authenticity and operational safety delegated to caller/imported contracts; type check alone is not proof. |

## Reuse and authority boundaries
- Candidates: immutable source pin projection, exact successor bytes, separate readonly/effect consent, reviewed import closure and protected receiver composition. Mocked Git/observer evidence and source-pattern checks are not live provenance or runtime safety proofs. Historical approvals cannot transfer. No tests executed, PC execution, installation or operational changes.
- Product MJS 2176/2176; Controller 564/1309; total MJS 2740/3485 (78.62%), remaining 745; total unique assets 2756. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch475.
