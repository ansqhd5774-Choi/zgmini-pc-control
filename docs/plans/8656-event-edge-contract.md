# 8656 critical event edge contract

Source-level evidence, not live authorization. Inventory: 112 original workflows; exact pinned zgmini blobs verified by CI.

| Publisher | Receiver | Trigger / admission | Boundary |
|---|---|---|---|
| zgmini Node.js CI / CodeQL / Source Secret Scan / Community Chat Candidate | zgmini ci-failure-issue-intake.yml | workflow_run completed, same repository, allowed event, failure/timed_out | Incident only; bounded rerun |
| Controller PC Job / Operating PC Process Inventory Readonly | development-lifecycle.yml | workflow_run completed; explicit dispatch requires owner ID 327938088 | Advisory ledger |
| Controller approval manifest merge | ci-approval-event-intake.yml | main push matching approval path | GITHUB_TOKEN push cannot be assumed to trigger receiver |
| Owner-approved handoff PR | public-owner-submission-scope.mjs | immutable owner-authored and owner-merged manifest; exact workflow and source pins | Publication scope only |
| Controller approval manifest | controller-update-approval-preflight.mjs | PR path filter; target, installed source, file hashes and closure | Source verification only |
| Owner issue submission | pc-shared-issue-admission.yml / pc-job.yml | issues opened/labeled, owner and existing admission contract | Existing receiver determines execution |
| CI Controller B request | maintenance-agent.mjs / maintenance-contract.mjs | exact issue readback, installed V2 policy, workload identity verification | Separate receiver authorization |
| PC Job / Writer B completed | agent-handoff failure intake workflows | workflow_run completed; existing failure producer and queue contract | No automatic unbounded retries |
| Operating PC Process Inventory / Independent CAS Refresh Preflight | shared-ops-8074.yml | workflow_run completed, repository/owner/path/attempt/success predicates | Existing managed ledger publication |

GITHUB_TOKEN issue/push chaining is not a valid implicit handoff. Existing direct publisher call or explicitly authorized dispatch must be used; no new credential or owner impersonation. Cross-repository events require a separately authenticated bridge.

Remaining: semantic graph for all inventory workflows, actual approved state repository/ref and authenticated storage ports, live cross-run recovery, positive dual-approval integration. Do not mark M0 or M1 complete on this document alone.
