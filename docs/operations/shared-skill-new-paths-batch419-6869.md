# Batch419 — Product MJS 정적 조사

- #6869 / codex/shared-skill-library-20261212
- Fixed Product commit: 584c3aec41edb91ca0b3a51c467fcddc9efa9022; recursive tree not truncated.
- Eight new paths; exact-path duplicate 0; two Contents reads matched complete text and Blob SHA 8/8; fixed tree Blob SHA matched 8/8. Two shorter sources reviewed in full; six longer sources reviewed through selected declarations and assertions.

| Path under tests | Blob SHA | Static classification |
|---|---|---|
| us-breadth-paid-r2-d1-api-integration.test.mjs | 19c41410166860ac86e8f94f41999e9d2306b580 | Single-key CAS/readback to current/history projection, private-field exclusion and stale-current distinction. |
| us-breadth-paid-r2-private-save.test.mjs | 1aa5eafa9b8888286db414cba64904d036d57d89 | Opt-in private persistence, byte hash and readback, immutable replay, conflict preservation and field whitelist. |
| us-breadth-paid-r2-public.test.mjs | 5dfbbf6d10551d1dd0ebd519259ea58c990a086b | Dedicated stored feed, complete history admission, dated historical retention, source and publication-time validation. |
| us-breadth-paid-r2-publisher.test.mjs | f152a8b43e5ffd33d4a3c352569c94d69072bbdb | Final candidate whitelist, one-write CAS, unchanged replay, immutable overlap and unknown transport outcome. |
| us-breadth-paid-r2-stored.test.mjs | 0001b931677215c6593820a6e4dc0dca73231404 | Read-only archive planning, evidence-limited date presence, consecutive-session admission and percent-only private preview. |
| us-breadth-paid-r2-ui.test.mjs | f772ef4b18c823d5af3eeea69c3db5ddac9ed104 | Stored percent chart reuse, observed-session moving average, missing-state handling and source isolation. |
| us-breadth-r2-history-chart-pointer.test.mjs | 4b3617fb09ddb7978f5946f6f723dd6c5af51915 | Pointer/keyboard accessibility, canonical tooltip data and transport-free rendering with legacy isolation. |
| us-breadth-ui-monotonic-r4-38.test.mjs | 7e2f2b81dfc1be6c6332463350f2bf76b893c1f6 | Monotonic slot and collection-clock ordering, valid zero retention, invalid-source clearing and explicit unobserved share. |

## Reuse and authority boundaries
- Candidates: immutable private storage, CAS/readback, field whitelists, complete-session planning, historical/current freshness separation, accessible chart interactions and monotonic observation acceptance.
- Exact paid-source rights, feed keys, session counts, percentage model, freshness thresholds and publication permissions remain dedicated contracts. Date presence is not raw-byte verification. Static inspection only; no tests, database writes, provider calls or operational changes. Unread assertions and dependencies not certified.

## Inventory
- Product 2027; Controller 292; total 2319; MJS 2303/3485 (66.08%); remaining 1182; non-MJS 16.
- Duplicate register unchanged: 83 paths / 98 additional occurrences.
- Next: Batch420, next eight unregistered Product MJS.
