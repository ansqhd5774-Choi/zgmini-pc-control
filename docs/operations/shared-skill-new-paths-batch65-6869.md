# #6869 Batch65 official calendar source survey
Product tree 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Reconstructed 293 repository-qualified baseline from 13 original ledgers; nine candidates absent, all nine fetched at fixed tree.
| Path | Blob | Classification |
|---|---|---|
| lib/eia-calendar.mjs | 876fa19f202809dd8e2f7caf7d9c366f25a63eca | official date parser, domain rules |
| lib/usda-calendar.mjs | b71e541aed83a95cf09cef53fb53876046fa37cf | WASDE HTML parser, domain rules |
| lib/market-calendar-usda-nass.mjs | 19ba3fac0d432643fc062c5291da5947b45cbcbb | HTTP + injected store write/readback; restricted collector |
| lib/cftc-calendar.mjs | a5b1a50a5fd6d1863b2292b0b779246683a53c79 | COT HTML parser, domain rules |
| lib/treasury-calendar.mjs | 38f1046f890d47b3488f548243bea76fef634e54 | XML parser, explicit dates |
| lib/treasury-auction-history-source.mjs | 800adc072650b43c622ebba70910cc7e0aed634f | bounded pagination contract candidate |
| lib/treasury-auction-history-taws.mjs | 79fa69094bb2436e3af93c8d2cbb4c1540e1bb97 | bounded UTF-8 stream candidate |
| lib/treasury-auction-history.mjs | 1f91f327a01673b6a8248b083bbf319a74141b76 | pure row conversion/merge, domain keys |
| lib/tic-calendar.mjs | 64369ed8b7d93090c26a146d5e524618d5ab9d1d | official release date parser |
## Reuse boundaries
FiscalData and TA_WS share 15s timeout, redirect rejection, exact URL check and request accounting. FiscalData uses 500 rows/page, max 5 pages, 1.8MB/page, validates metadata and duplicate keys; response.text() materializes body before actual byte check, unlike TA_WS streaming 6MiB cap with fatal UTF-8 decoder and cancellation. Do not treat both as equivalent bounded readers. NASS calls injected store.writeInput/readInput after parsing; clock branch checks exact stored text/source, schedule branch compares parsed events, not exact bytes. Keep provider identity, content types, error codes, persistence and date rules domain-specific. No inferred release cadence. Static source excerpts for nine, full collector bodies for three; no runtime equivalence claim.
Cumulative 302/3485 (199 Controller,103 product), historical denominator unverified; 3183 remaining. No tests, live provider calls, or production changes. Git integrity comparison and full tree readback deferred. Next inspect actual imports from collection runtime and existing calendar regression tests, compare strict date contracts.
