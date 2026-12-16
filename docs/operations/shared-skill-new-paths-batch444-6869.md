# Batch444 — Controller MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Controller commit: 484f239bbe4ebdb8a9a42bf437098486dedf6b57; tree: 4d396279526a9597b614b8ef0211ef4289df976b; commit/tree binding verified, recursive tree not truncated.
- New paths 8, duplicate 0; two Contents reads matched text and Blob SHA 8/8; fixed tree SHA 8/8. One source reviewed in full, seven through selected declarations/test names only.

| Path | Blob SHA | Static classification |
|---|---|---|
| c996-r5-readonly/github-runner.mjs | 2660a8c5e4d51b1756a0dec056f19a6f7f421aae | Selected event admission, safe report selection, collector output admission and verified pair upload declarations; incident-specific runner includes execution and delivery, not a general GET-only skill. |
| calendar-b-twofile/install.mjs | 5a751902041865fb05fabb6454278dc62e075504 | Selected request/approval validation, bounded files, replacement and exclusive lock declarations; historical two-file mutation installer, not reusable authorization. |
| calendar-b-twofile/install.test.mjs | d0f4d0cf4fea106d417f69e6eeeed7fd50660a22 | Selected test cases for exact payload, backup, rollback, lock ownership, source pin and upload readback. Test definitions only. |
| calendar-b-twofile/payload/lib/release-calendar.mjs | 358a7554e9c4aca1cba5965eeb2b0d8a5d924005 | Selected source registry, monthly calendar page generation, release parsing and recession release information interfaces; parser correctness and current source availability unverified. |
| calendar-b-twofile/payload/scripts/pc-writer/release-calendar.mjs | f475ebd1d15c3ac15909f582eaa74fc4bb664b13 | Selected provider-specific collectors, request counting, private diagnostics and DB collection entry point; network and persistence effects require existing authority. |
| calendar-b-twofile/upload.mjs | 18a8fdfa2995f09570f28f9e5f0e7d5aebc68edc | Full source: request/approval binding, allowlisted result fields, exact remote-byte comparison and no installer reexecution on delivery uncertainty. PUT and POST effects; comment deduplication not established. |
| calendar-cache-hotfix/installer/install.mjs | 4d6ea4e3d9cf77d0bcde1060f390552d49509edc | Selected request and approval admission, bounded file replacement, lock claim and bounded Core-quiet wait interfaces; historical one-file mutation installer, no new authority. |
| calendar-cache-hotfix/installer/install.test.mjs | dbe0b16ef5805c8dd5b84a66c421e3881f1a8fe2 | Selected cases for source/candidate SHA, collision, lock ownership, bounded wait, rollback, historical intake closure and sanitized upload; tests not executed. |

## Reuse and authority boundaries
- Candidates: request/result binding, exact-byte readback, delivery-only recovery, bounded lock and rollback patterns, parser interfaces and provider diagnostic patterns. Historical installers and test fixtures are not current authorization or runtime proof. No install, network collection, DB mutation, tests or simulation performed. Unread implementation, dependencies, rollback safety and actual provider behavior not certified.
- Product MJS 2176/2176; Controller 324/1309; total MJS 2500/3485 (71.74%), remaining 985; total unique assets 2516. Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch445.
