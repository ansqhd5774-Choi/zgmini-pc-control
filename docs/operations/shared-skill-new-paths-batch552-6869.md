# Batch552 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b.
- New paths 8, duplicate 0, two source SHA checks against fixed tree 8/8, direct returned-content equality 8/8. Full source 2, selected functions 6.

| Path | Blob SHA | Static classification |
|---|---|---|
| tools/w03-r179-seven-readback-entry.mjs | 7473cd55a1d7276db06298c746e342a9b7bc56a6 | Full source: Windows checkout/code and manifest pin checks, authorization and protected transaction entry, exclusive temporary receipt. |
| tools/w03-r179-seven-readback-report.mjs | ec60db739343cc0291e3da0a3a61578bcaa46dc3 | Full source: exact single-file change receipt validation, sanitized paired create-only GitHub publication and byte readback. |
| tools/w03-r179-seven-readback-windows-io.mjs | 0107a2167b91a79bb9a236334098174e178ab28e | Selected functions: ACL hash, regular-file reads, backup and atomic replacement, protected IO adapter; operational mutation. |
| tools/w03-r179-stored-handoff-readonly.mjs | 57488c1829e977efa6900595f3025bd04e7c193d | Selected functions: fixed source and ledger readback, source pin and static shape checks, storage name count projection, temp receipt. |
| tools/w03-r179-stored-handoff-report.mjs | 9f674656ac74c677b9b83abcde20a0244d42c1e1 | Selected functions: source/ledger/storage fact validation, sanitized paired publication and byte readback. |
| tools/w03-r47-private-readback-report.mjs | 52e62a73fb2e47885d41cdedf43d0f7c52770b57 | Selected functions: bounded candidate and latest private result projection, HTTP timeout and paired receipt publication/readback. |
| tools/w03-r47-private-readback.mjs | 1dfd46c291ebf0ad88576b8b2dd5105b5bcdbc80 | Selected functions: exact request authorization, fixed root and bounded regular files, saved private result pair and manifest hash checks, temp receipt. |
| tools/w03-r48-private-readback-report.mjs | 6cc3c2016540e98cad8a9fdd42c7ce7619ca36e5 | Selected functions: bounded candidate receipt projection, missing candidate distinction, HTTP response limits, paired publication and readback. |

- Reuse candidates: source pin checks, bounded file reads, manifest pair validation, safe receipt projections and byte readback. Protected installation, temporary outputs and remote publication are separately scoped effects.
- Prior import findings retained; actual CI/runtime not verified. Tests executed 0; operational changes 0.
- Product MJS 2176/2176; Controller 1188/1309; total MJS 3364/3485 (96.53%), remaining 121; total unique assets 3380. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch553.
