# #7057 connector evidence boundary

Status: DESIGN_ONLY. No credential provisioning or production writes.

The ChatGPT host can read the automation by ID with recent runs and Gmail by message ID with raw MIME. These are host connector operations, not Node APIs available to Controller. Do not export host credentials or assume a local MCP endpoint.

Map the exact automation ID, last_run.id, recorded_status, completed_at, latest_result.run_id and content_text. Reject truncated results, failed runs, and results created before the current attempt started. Map Gmail id, from, to, subject, body, raw_mime and provider timestamp. Require the configured recipient and subject. Reject missing fields and ambiguous search matches. Use an independently issued, persisted random 128-bit attempt ID before publication, bound to the request key and expected automation. Put the attempt marker on the first result line. Do not reuse an attempt ID for a new publication.

The provider module returns CORRELATED with productionAuthenticated=false. This is not a receipt. A separate authorized record owner must independently retrieve the original observations, validate provenance, bind the issue and numeric GitHub run to the original verified request and proposal, and retain evidence for future receipt revalidation. No boolean supplied by a caller establishes that trust.

The V2 ledger record uses the original request key, issueNumber, numeric GitHub runId, Gmail receiptId, DELIVERED and deliveredAt. The automation run ID and attempt ID belong in the independent evidence record. The ledger verifier must independently validate all existing receipts on each append and read. Until that verifier and its durable evidence store exist, block append. No empty production bootstrap. No observer writes. No automatic retry.

The historical email trial establishes the channel works, not a production Cline delivery receipt. Do not migrate it into the ledger.
