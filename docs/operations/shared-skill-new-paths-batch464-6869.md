# Batch464 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; binding verified, tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. Three full source reviews and five selected declaration/guard/test-name reviews.

| Path | Blob SHA | Static classification |
|---|---|---|
| provider-flags-b/run.mjs | d183f4d0fbb59ac7234d89be36125f171658d391 | Selected declarations and guards: committed manifest and checkout identity, ACL normalization, backup flush/readback, atomic replacement, preimage equality, idempotence and rollback checks. Actual lock ownership, durability and concurrent mutation behavior not fully reviewed. |
| r17-sip-b/r17-sip-b-adapter-contract.test.mjs | 723a1bb9bcee664b1a268673eee04c65d0496223 | Full: exact request scope and manifest digest, rejection of legacy route/retry, authorization before PC IO, sanitized reports, quiet Core condition and journal-failure warning. Fixtures only; not executed. |
| r17-sip-b/r17-sip-b-auth.mjs | 615437819559a16bdffde3d2146dfa8f9a2db461 | Full: exact owner issue, runner and run attempt, control SHA, bounded request/manifest digest, frozen result. Manifest bytes are digest checked but scope contents are not validated here; separate manifest validator is required. Frozen result alone does not authenticate caller provenance. |
| r17-sip-b/r17-sip-b-install-core.mjs | bad1e9e91ad76fbe01dd2307589c1c565b21a12c | Selected declarations: fixed target roster, baseline/candidate source, scope/preimage/candidate validation and authorized installation coordinator. Historical effectful candidate; full claim, rollback and Core state transition behavior unverified. |
| r17-sip-b/r17-sip-b-install-core.test.mjs | 7160f72ee405657ad86071a53a25301635ab9476 | Selected tests: exact three-file scope, target versus unrelated dirty state, Git fixture, claim order, source/config rollback and Core restoration, uncertain rollback retains lock. No tests executed. |
| r17-sip-b/r17-sip-b-install-upload.mjs | a12451fc5bfb72ac6c3f6461643e262bb5d9479f | Full: bounded report projection, reauthorization, create-only JSON/TXT and exact remote byte readback. Success SHA syntax is checked but not equality to candidate; failure reports lack request identity; raw run binding absent. Comment and returned status are not downgraded when pair readback is incomplete; delivery must remain independently classified. |
| r17-sip-b/r17-sip-b-install-windows.mjs | 6b3ee93430249416998754aa235766907c0e0a13 | Selected declarations: target cleanliness, config source-only replacement, atomic write, Task XML and Core probe, source assertion, Windows adapter and post-journal result preservation. Historical installer; actual effects, recovery and Task state not certified. |
| r17-sip-probe/historical-probe.mjs | 036adb3934bf26f822dcdac257efb06654d4d27a | Selected declarations: event admission, installed-source verification/recheck, historical probe, sanitized report, claim and remote upload. Read-only probe classification does not eliminate journal/remote reporting effects; full implementation not reviewed. |

## Reuse and authority boundaries
- Candidates: ACL-preserving backup and CAS replacement, exact target preimage, fixed-scope admission, source/config rollback and Core restoration, paired readback. Review candidate SHA equality, raw request/run binding and incomplete delivery classification; digest-only admission is not manifest scope approval. Historical installation approvals do not transfer. No tests, simulation, PC execution, installation, Task changes or operational changes performed.
- Product MJS 2176/2176; Controller 484/1309; total MJS 2660/3485 (76.33%), remaining 825; total unique assets 2676. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch465.
