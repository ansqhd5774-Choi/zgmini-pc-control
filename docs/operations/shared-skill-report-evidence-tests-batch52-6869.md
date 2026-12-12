# #6869 Batch52 report evidence regression inventory
Pinned branch codex/shared-skill-library-20261212. Existing tests inspected statically; not executed.
| Test source | Blob | Test count | Verified contract |
|---|---|---:|---|
| tests/report-upload-verified.test.mjs | 322ba8e80ef54c100a4355fca537b5b5c05249b5 | 53 | exact JSON/TXT remote readback; atomic pair; idempotent reuse; bounded retries; conflict and malformed response fail-closed; bot comment readback; UTF-8 size bounds; no duplicate writes |
| tests/required-result-return-contract.test.mjs | 60231ffa58c290d426f9624ab0967ed4c097d555 | 8 | structured evidence projection; missing fields mark delivery INCOMPLETE while execution remains PASS; chunk order/hash verification; no secret/raw message leakage; original evidence reuse |
| tests/public-pc-job-candidate.test.mjs | e064bf5aed6578f3bdf875a816d0793cf1600092 | 18 | public issue intake remains candidate-only; no execution authority; hostile/malformed input denied; stdout redaction; private legacy unchanged |
| tests/issue-lifecycle-review-evidence.test.mjs | 2fe85e9a17e1def822de2e763f1e16cea6e6da57 | 1 | paired JSON/TXT receipt validation supports closure only with exact matching request/run/source evidence |
Total test cases statically enumerated: 80 across four files. No tests run. Existing #860/#874 remain documented in canonical SUCCESS_EVIDENCE_REUSE.md; this pass confirms current regression coverage for delivery/readback and public redaction, but does not prove the historic individual defects are resolved in live production.
## Reuse rules
- Execution status and evidence delivery status are independent: a PASS execution can have INCOMPLETE report delivery.
- Never mark report success on PUT/POST alone; require exact remote JSON and TXT byte readback and bot comment readback where applicable.
- Reuse identical existing artifacts; never overwrite conflicting receipts or blindly replay ambiguous writes.
- Preserve bounded retry counts and exact HTTP/error evidence.
- Public issue intake is candidate-only; never treat public intake as PC/Controller authorization.
- Redact raw worker payload, private config and free text from public stdout; retain protected original receipt.
- Issue closure requires exact paired receipt identity and source binding, not a headline or success phrase.
No path-count credit: all four test paths were previously inventoried/known; this is contract evidence only. No operation invoked, no tests executed, no production/workflow/runner changes. Historical total remains provisional 293/3485 (8.41%); 36 controller entries from B33–35 and denominator are unverified.
Next: map exact run/result source links from canonical evidence index only when needed; recover B33–35 history; reconcile the denominator before declaring global completion. Do not add new gates or duplicate receipts.
