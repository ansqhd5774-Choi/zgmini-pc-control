# Batch425 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; duplicate 0; two Contents reads matched text and Blob SHA 8/8 in preceding investigation; fixed tree SHA matched 8/8. Six shorter sources reviewed in full; two longer sources reviewed through selected declarations and handler expressions only.

| Path | Blob SHA | Static classification |
|---|---|---|
| worker/candidate-2db-guard.mjs | c2599351f567909cf259643a30d38cf523fab87d | Dual read-only DB facade, bounded environment exposure, path normalization and request filtering. |
| worker/candidate-guard.mjs | 4c92d42c2a2572dafe6531f940184862795fb06c | Read-only query facade, denied mutation methods, request method/path admission and credential header removal. Security completeness not certified. |
| worker/candidate-shell-r7.mjs | e33d49e0f3108990033f4d8cc53d331f1142a08f | Route allowlist, canonical redirects, static HTML/RSC artifact selection, missing artifact failure and HEAD response handling. |
| worker/candidate-writer-r1.mjs | 34940589933f8c9fbaf6d7e993b0346143b29858 | Collection ownership guard, scheduled lane selection, bounded collection, checkpoint comparison and changed-projection enqueue. Existing PC ownership preserved. |
| worker/candidate-writer-runtime-r1.mjs | ff6e67e8ff9af357bf3c7c334e09f6ec0a06902a | Scheduled writer runtime dependency boundary and explicit history-store injection. |
| worker/canonical-https-redirect.mjs | 4bf15368392b28369fb5fe4705f62ece008ad245 | Canonical host-specific HTTP to HTTPS permanent redirect. |
| worker/census-runtime-probe.mjs | 0e3429c9c8a16633d052d2f25634d580a5dba220 | Selected declarations show mandatory authentication dependency and diagnostic handler structure; detailed behavior not certified. |
| worker/community-chat-api-r1.mjs | 346afd98b3287672be72fbddde87bafe84b25e1c | Selected handlers show origin and content validation, bounded CAPTCHA verification, hashed actor identifiers, rate limiting and authenticated moderation. Security effectiveness not certified. |

## Reuse and authority boundaries
- Candidates: read-only capability facade, request admission, static artifact routing, owner-aware scheduling, checkpoint-based change detection, runtime dependency isolation, canonical HTTPS redirect and authenticated diagnostic/request validation.
- Security-related guards are implementation references, not proof of complete isolation or approved reusable security controls. Existing authentication, write restrictions, collection ownership, schedule, data protection and moderation authorization must remain unchanged. No new runtime permission or operational execution is authorized by this inventory.
- No tests executed, provider calls, browser execution, local writes, database writes, scheduled task changes or publication. Unread implementation and dependencies not certified.

## Inventory
- Product 2075; Controller 292; total 2367; MJS 2351/3485 (67.46%); remaining 1134; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch426, next eight unregistered Product MJS.
