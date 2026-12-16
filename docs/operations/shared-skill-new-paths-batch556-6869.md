# Batch556 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 3, selected function/test excerpts 5.

| Path | Blob SHA | Static classification |
|---|---|---|
| watchdog-b/handoff-firstfail-readonly.mjs | 582a9a90243c9f4281ee1683f691aa155961272e | Selected excerpts: request validation, watchdog/claim/bridge classification, Git ancestry observation and create-only receipt delivery; publication separate from diagnosis. |
| watchdog-b/protected-drift-readonly.mjs | b7ff2b32ff63a7e5573f28d05b631412c7a587f5 | Full source: protected category delta with strict key allowlist, exact request validation, read-only protection observation and create-only JSON/TXT remote readback. |
| watchdog-b/report.mjs | aa00e5c5de89911040eb66d4894298ad96021b94 | Full source: canonical request and staged receipt identity validation, bounded status/writes, create-only result delivery with digest readback; no updater or retry. |
| watchdog-b/standby-r4-contract.mjs | 8081f3c447717d2ebc448941901e4f01f551c09d | Full source: pure R4 admission, exact approval/source and installed preimage checks, Controller file binding and standby manifest projection. |
| watchdog-b/standby-r5-contract.mjs | 9f40c03d07e3be301c228a47351af303e8803c08 | Selected excerpts: R5 Controller binding, first standby readiness, exact request and source/preimage validation and manifest projection. |
| watchdog-b/standby-r6-contract.mjs | 1b5250076bc52898ae2c491526b13695876e6327 | Selected excerpts: R6 two-standby readiness and Controller source binding, version-specific admission and manifest projection. |
| watchdog-b/upgrade.mjs | a3403ffef03d5cafbf543f957f34fdde1ee94c8b | Selected excerpts: file alias and ACL checks, current protection and source CAS, claim/backup/staging and replacement/readback; effectful operational upgrade, staging distinct from activation. |
| windows-runtime-mode-a/approved-runtime-a.test.mjs | cd25c405faa615cb957231c78bb4ca31ee961af8 | Selected test excerpts: registry authorization fixtures, runtime pointer and Task readback, mock upload/readback and failure handling; fixture writes only in inspected excerpts, not executed. |

- Reuse candidates: protected-delta projection, canonical admission and source binding, create-only receipt verification and readiness predicates. R4/R5/R6 version-specific pins and scope remain distinct. Operational upgrade, report publication and test fixture writes are separately scoped; no new authority implied.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1220/1309; total MJS 3396/3485 (97.45%), remaining 89; total unique assets 3412. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch557.
