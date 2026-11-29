# PR approval bottleneck policy

## Purpose
Prevent indefinite review queues without weakening operational authorization, branch protection, or security review for sensitive changes.

## Decision table

| Change class | Owner decision | Merge path |
|---|---|---|
| Docs, comments, formatting, isolated tests | Not required by this policy | Existing repository rules + required CI |
| Ordinary source-only behavior with no authority expansion | Not required by this policy | Existing repository rules + required CI |
| CI/workflow changes that only add read-only diagnostics | Not required by this policy unless they change permissions, triggers, trust boundaries or required checks | Existing repository rules + required CI |
| Authentication, authorization, approval policy, secrets, permissions, branch protection, trusted identities, PC/Writer execution, install/rollback, signing, artifact provenance | Required | Existing Owner decision + required CI |
| Mixed changes | Highest-risk class in the diff | Sensitive review applies to whole PR or split PR |

## Anti-bottleneck rules

1. Never add a global independent-review required check solely to implement this policy.
2. Never require an independent reviewerer for ordinary low-risk PRs unless repository rules or a named existing policy require it.
3. For a sensitive PR, record the exact Owner decision requirement when it is opened; do not create a reviewer assignment unless an existing repository rule explicitly requires it.
4. If no eligible reviewer is available, report the exact blocked scope and reviewer availability. Do not silently wait or weaken the sensitive gate; escalate an unavailable Owner decision to the user.
5. Split low-risk changes from sensitive changes where practical so routine fixes can merge independently.
6. CI success is necessary where required, but does not substitute for human approval on sensitive changes.
7. This policy does not grant Owner approval, A/B/C execution approval, PC access, installation permission, or permission to replay consumed requests.
8. Repository branch protection/rulesets remain authoritative. This document does not override them.

## Required status reporting

Every blocked PR report must state: exact HEAD, required checks, current check results, change class, whether an existing repository rule actually requires a reviewer, requested reviewers, elapsed wait, and the smallest safe next action.

## Current known case: PR #4744

PR #4744 changes only the hosted-runner provenance input for read-only observers. It does not itself change permissions, operational authority, PC execution, installation, approval policy, or secrets. Under this policy it is low-risk/read-only observer maintenance and does not require an additional independent reviewer unless repository rules independently require one. The branch-protection API was not accessible during assessment; do not infer its configuration from that failure.
