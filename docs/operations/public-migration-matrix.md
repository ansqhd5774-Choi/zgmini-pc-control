# Public Migration Matrix — GitHub Actions

**Repository:** `ansqhd5774-Choi/zgmini-pc-control`  
**Baseline:** `main` at `8b00421d8da093138b4a67b86afe8819a450d2a9`  
**Visibility:** Public (confirmed by repository API)  
**Scope:** All 58 files in `.github/workflows` at the baseline  
**Purpose:** Separate Private-only admission logic from Public-safe CI and intentionally gated PC effects.

## Executive result

All **58/58 workflow files** in the baseline directory were opened and classified. This is a source-configuration audit; it is not a live proof that every Runner, Actions variable, secret, or environment setting is configured correctly.

The main finding is that the repository contains multiple distinct operating modes:
- Public-safe GitHub-hosted CI.
- Public/Private split workflows with owner and feature-variable checks.
- Private-only self-hosted execution workflows.
- Source CI workflows still restricted to Private plus self-hosted runners.
- A small number of Public paths that still use self-hosted runners and require dedicated security validation.

**Do not mass-replace `private == true` with `private == false`.** Many such guards protect PC installation, database writes, publication, watchdog changes, evidence capture, and Writer/Controller effects. Their current skip state on a Public repository may be deliberate containment, not a bug.

## Classification and action

| Classification | Meaning | Action |
|---|---|---|
| `PUBLIC_HOSTED_CI` | Public-compatible GitHub-hosted CI, no Private-only predicate | Keep; verify fixture/data scope |
| `HYBRID_*` | Separate public/private paths, approval variables, or owner gates | Audit each job independently; preserve least privilege |
| `PRIVATE_ONLY_SOURCE_CI` | Source tests still use Private-only guard and self-hosted runner | Candidate to split pure tests onto GitHub-hosted runners |
| `PRIVATE_ONLY_HOST_EXEC` | Host-side effect/readback or operational admission gated to Private | Keep blocked; design a new Public path only with separate approval |
| `PUBLIC_OWNER_GATED_SELFHOSTED_ISOLATED` | Owner-authored same-repository PR with explicit label reaches isolated self-hosted Runner | Verify actual runner is the dedicated low-privilege spare PC and has no operational secrets or `E:\ZGmini` access |

## 58-workflow matrix

| # | Workflow | Classification | Observed configuration | Required action |
|---:|---|---|---|---|
| 1 | `agent-handoff-candidate-selector.yml` | `HYBRID_OWNER_GATED_ISOLATED` | Public/private split; owner actor and ZGMINI_AGENT_HANDOFF_ENABLED; isolated self-hosted Runner | Keep split; verify public owner-created event IDs and isolated runner scope. |
| 2 | `agent-handoff-deep-diagnostics.yml` | `HYBRID_OWNER_GATED_ISOLATED` | Public/private split; owner and feature-variable gates; isolated self-hosted Runner | Keep split; audit diagnostics data exposure before any Public enablement. |
| 3 | `agent-handoff-pc-failure-intake.yml` | `PRIVATE_ONLY_HOST_EXEC` | All intake/selection/board jobs include private == true; isolated self-hosted Runner | Do not remove guard. Design Public GitHub-hosted intake only after sanitized proof + external-event admission review. |
| 4 | `agent-handoff-pr-evidence.yml` | `PUBLIC_OWNER_GATED_SELFHOSTED_ISOLATED` | Pull-request workflow; self-hosted isolated Runner; repo-head guard and agent-handoff-ci label | High-priority security review: verify actor/author restrictions and ensure no external Fork can reach runner. |
| 5 | `agent-handoff-proactive-diagnostics.yml` | `HYBRID_OWNER_GATED_ISOLATED` | Public/private split; owner and feature-variable gates; isolated self-hosted Runner | Keep split; verify Public diagnostics disclose only approved metadata. |
| 6 | `agent-handoff-queue-board.yml` | `HYBRID_OWNER_GATED_ISOLATED` | Public/private split; owner and feature-variable gates; isolated self-hosted Runner | Keep split; verify queue board is metadata-only in Public mode. |
| 7 | `agent-handoff-wide-scout.yml` | `HYBRID_OWNER_GATED_ISOLATED` | Public/private split; owner and feature-variable gates; isolated self-hosted Runner | Keep split; measure API completeness and enforce Public data-minimization. |
| 8 | `agent-handoff-writer-b-failure-intake.yml` | `PRIVATE_ONLY_HOST_EXEC` | Failure intake, selection and board jobs private-only; isolated self-hosted Runner | Do not remove guard. Build separate sanitized Public intake if required. |
| 9 | `agent-handoff.yml` | `HYBRID_OWNER_GATED_ISOLATED` | Multiple jobs have explicit Public/private owner gates; isolated self-hosted Runner | Audit every job independently; never infer Public authorization from another job's guard. |
| 10 | `automation-status-readonly-source-tests.yml` | `PRIVATE_ONLY_SOURCE_CI` | PR source test currently restricted to own repo PR and private == true; isolated self-hosted Runner | Candidate for migration to GitHub-hosted read-only source tests after inspecting private fixture dependencies. |
| 11 | `c996-r5-readonly-source-checks.yml` | `HYBRID_HOSTED_AND_PRIVATE` | Private isolated source check plus Public GitHub-hosted workflow audit | Keep Public GitHub-hosted job; maintain private-only self-hosted job; add explicit fork denial regression. |
| 12 | `ci-approval-controller-b.yml` | `HYBRID_PUBLIC_OBSERVER_PRIVATE_OR_APPROVED_B` | Public GitHub-hosted observer; separate B effect requires public effect approval variable and isolated Runner | Keep observer/effect split; read back approval variables and B policy before any activation. |
| 13 | `ci-approval-event-intake.yml` | `PRIVATE_ONLY_HOST_EXEC` | Private-only approval event intake on isolated Runner | Do not simply remove privacy guard; design Public read-only observer with explicit allowlist if needed. |
| 14 | `ci-approved-a-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Native A one-shot workflow requires private repository and operating-PC Runner | Keep disabled for Public until a separately reviewed Public A policy and host proof exist. |
| 15 | `ci-approved-writer-b-once.yml` | `PUBLIC_EFFECT_FLAGGED_SELFHOSTED` | Public path exists behind ZGMINI_CI_NATIVE_WRITER_B_PUBLIC_ENABLED; uses PC self-hosted Runner | Verify exact Public approval, Runner exposure model, host receiver identity and execution flags; do not enable by privacy flip. |
| 16 | `ci-failure-issue-intake.yml` | `HYBRID_GITHUB_HOSTED` | Supports Public/private workflow_run filters; GitHub-hosted Ubuntu Runner | Retain split; validate public workflow_run actor/head-repository provenance and least-privilege permissions. |
| 17 | `ci-native-auto-publish.yml` | `HYBRID_PUBLIC_APPROVAL_FLAGS` | Public/private logic and separate A/Writer-B Public enablement variables; isolated self-hosted Runner | Keep Public effects off until variables, publisher source pins and host receipts are verified. |
| 18 | `cnn-sidecar-b-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | CNN Sidecar B one-shot requires private == true and PC Runner | Keep disabled for Public; design new Public approval contract rather than reusing Private event contract. |
| 19 | `cnn-sidecar-b-source-ci.yml` | `PRIVATE_ONLY_SOURCE_CI` | PR source CI requires private == true and isolated self-hosted Runner | Move only source-only checks to GitHub-hosted after confirming no private fixtures or tools. |
| 20 | `controller-d05-source-readonly-tests.yml` | `PRIVATE_ONLY_SOURCE_CI` | PR source tests require private == true and isolated self-hosted Runner | Candidate for GitHub-hosted read-only migration; add Public Fork denial tests. |
| 21 | `controller-maintenance-source-tests.yml` | `HYBRID_HOSTED_AND_PRIVATE` | Public Ubuntu source checks and Windows-hosted branch plus private isolated lane | Keep public-hosted checks; verify Windows-hosted runner is GitHub-hosted windows-latest, not self-hosted. |
| 22 | `core092-writer-b-source-ci.yml` | `PRIVATE_ONLY_SOURCE_CI` | PR source CI requires private == true and isolated self-hosted Runner | Candidate for GitHub-hosted static checks after source/fixture separation. |
| 23 | `issue-lifecycle-eligibility-ci.yml` | `PUBLIC_HOSTED_CI` | GitHub-hosted Ubuntu; no privacy guard; PR and manual fixture triggers | Already Public-compatible; verify fixture data has no private metadata. |
| 24 | `pc-approved-runtime-a-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Owner-authored issue, but requires private == true and PC Runner | Keep blocked in Public until a separate Public A admission and exact host verification exist. |
| 25 | `pc-approved-runtime-b-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Three B effect jobs each require private == true and PC Runner | Keep Private-only; do not expose B installation/effects via public Issue events. |
| 26 | `pc-employment-r6-registered-data-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | R6 registered-data execution requires private == true and PC Runner | Keep Private-only until data entitlement, authorization and public data handling are separately redesigned. |
| 27 | `pc-er1-dec31-symbol-batch-a.yml` | `PRIVATE_ONLY_HOST_EXEC` | Batch A jobs require private == true and PC Runner | Keep Private-only; separate Public data collection from any host write or publication. |
| 28 | `pc-er1-dec31-symbol-pair-contract-tests.yml` | `PUBLIC_HOSTED_CI` | GitHub-hosted Ubuntu; no private guard; PR contract tests | Already Public-compatible; verify tests use synthetic fixtures only. |
| 29 | `pc-er1-nov-forecast-publish.yml` | `PRIVATE_ONLY_HOST_EXEC` | Forecast publish requires private == true and PC Runner | Keep Private-only; if Public publishing is needed, create separate signed publication admission. |
| 30 | `pc-er1-nov-forecast-shadow.yml` | `PRIVATE_ONLY_HOST_EXEC` | Forecast shadow workflow requires private == true and PC Runner | Keep Private-only pending explicit Public shadow-read scope. |
| 31 | `pc-er1-nov30-capture.yml` | `PRIVATE_ONLY_HOST_EXEC` | Capture workflow requires private == true and PC Runner | Keep Private-only; validate capture content classification before any Public mirror. |
| 32 | `pc-er1-nov30-full.yml` | `PRIVATE_ONLY_HOST_EXEC` | Full Nov30 workflow requires private == true and PC Runner | Keep Private-only; split Public read-only collection from write/publish operations. |
| 33 | `pc-er1-nov30-saved-actual-audit.yml` | `PRIVATE_ONLY_HOST_EXEC` | Saved actual audit requires private == true and PC Runner | Keep Private-only until saved records are classified and approved for Public disclosure. |
| 34 | `pc-host-inventory-readonly.yml` | `PRIVATE_ONLY_HOST_EXEC` | Five private-only job gates across isolated and PC Runner inventory jobs | Keep Private-only; host inventory can reveal machine identifiers and security posture. |
| 35 | `pc-inflation-19-inventory-b-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Inflation inventory B requires private == true and PC Runner | Keep Private-only; separate public data research from host/database mutation. |
| 36 | `pc-inflation-official-manual-b-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Manual B requires private == true and a feature flag | Keep disabled for Public pending approval and manual data-access review. |
| 37 | `pc-inflation19-public-diff-readonly-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Despite 'public' data name, the job is private-only and uses PC Runner | Name refers to data scope, not repository visibility; do not classify as Public-safe. |
| 38 | `pc-inflation19-public-preview-readonly-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Preview workflow remains private-only and uses PC Runner | Keep Private-only; public dataset does not mean public runner authorization. |
| 39 | `pc-inflation19-public-runtime-readonly-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Runtime read-only job remains private-only and uses PC Runner | Keep Private-only until a GitHub-hosted read-only alternative is reviewed. |
| 40 | `pc-inflation19-writer-source-a.yml` | `PRIVATE_ONLY_HOST_EXEC` | Writer Source A requires private == true and PC Runner | Keep Private-only; no Public writer install by removing a visibility predicate. |
| 41 | `pc-job.yml` | `HYBRID_PUBLIC_A_GUARDED` | Private PC Job, separate Public A with repository/owner IDs and installed Controller hash guard, plus hosted read-only candidate | Keep distinct lanes; regression-test foreign Issue and fork inputs cannot reach operating PC. |
| 42 | `pc-process-inventory-readonly.yml` | `HYBRID_PUBLIC_READONLY_GUARDED` | Private host jobs plus Public-only read-only branch using isolated Runner and owner/repo gates | Inspect exact Public job steps/runner labels; confirm no host mutation or sensitive inventory is emitted. |
| 43 | `pc-publication-b.yml` | `PRIVATE_ONLY_HOST_EXEC` | Publication B requires private == true and ZGMINI_B_PUBLICATION_APPLY_ENABLED still separate | Keep effects disabled; design Public publication only with separate content approval and one-shot receipt. |
| 44 | `pc-secret-scan.yml` | `HYBRID_HOSTED_AND_PRIVATE` | Private self-hosted scan plus Public GitHub-hosted 24.04 scan | Retain; verify Public branch never selects self-hosted runner. |
| 45 | `pc-shared-issue-admission.yml` | `PRIVATE_ONLY_HOST_EXEC` | Admission job is private-only and uses isolated self-hosted Runner | Design Public admission as GitHub-hosted metadata-only check before any runner dispatch. |
| 46 | `pc-theme-r54-evidence-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | R54 evidence readback requires private == true and PC Runner | Keep Private-only until evidence sensitivity and public export are reviewed. |
| 47 | `pc-theme-r54-readiness-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | R54 readiness requires private == true and PC Runner | Keep Private-only; separate public source readiness from PC evidence. |
| 48 | `pc-watchdog-b-upgrade-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Watchdog B upgrade requires private == true and PC Runner | Keep Private-only; upgrade has direct host impact. |
| 49 | `pc-watchdog-guardian-activate-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Watchdog guardian activation requires private == true and PC Runner | Keep Private-only; activation is a host-side effect. |
| 50 | `pc-writer-b-source-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Writer B installation requires private == true and PC Runner | Keep Private-only until separate Public Writer B proof and installation contract is approved. |
| 51 | `pc-writer-insert-preview-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Writer insert preview uses PC Runner and private-only guard | Keep Private-only pending proof that preview is non-mutating and contains no sensitive material. |
| 52 | `pc-writer-provider-flags-once.yml` | `PRIVATE_ONLY_HOST_EXEC` | Writer provider flags workflow uses PC Runner and private-only guard | Keep Private-only; flags affect downstream Writer behaviour. |
| 53 | `sec-core-fourfile-writer-b-ci.yml` | `PUBLIC_HOSTED_CI` | PR CI runs on GitHub-hosted Ubuntu with read-only contents permission | Already Public-compatible; verify no secrets or PC runner dependencies. |
| 54 | `sec-core-structural-insert-test.yml` | `PUBLIC_HOSTED_CI` | Structural PR tests run on GitHub-hosted Ubuntu | Already Public-compatible; verify fixture-only behavior. |
| 55 | `w04-r6-dol-manual-source-tests.yml` | `PRIVATE_ONLY_SOURCE_CI` | Source tests gated private == true and isolated self-hosted Runner | Move public-safe parser/tests to GitHub-hosted; isolate private fixtures. |
| 56 | `w05-publication-source-ci.yml` | `PRIVATE_ONLY_SOURCE_CI` | Publication source CI requires private == true and isolated self-hosted Runner | Split pure source CI to GitHub-hosted; keep deployment/credential fixtures private. |
| 57 | `w06-task-create-b-source-ci.yml` | `PRIVATE_ONLY_SOURCE_CI` | W06 source CI requires private == true and isolated self-hosted Runner | Move deterministic source tests to GitHub-hosted; keep host-side integration private. |
| 58 | `writer-b-git-environment-diagnostics.yml` | `PUBLIC_HOSTED_CI` | Public-only own-repo PR diagnostics on ubuntu-latest/windows-latest; own-head repo guard | Already Public-compatible; maintain own-repo guard and hosted runner only. |

Machine-readable source: [`public-migration-matrix.json`](./public-migration-matrix.json).

## High-priority findings

1. **Private-only source CI:** `automation-status-readonly-source-tests.yml`, `cnn-sidecar-b-source-ci.yml`, `controller-d05-source-readonly-tests.yml`, `core092-writer-b-source-ci.yml`, `w04-r6-dol-manual-source-tests.yml`, `w05-publication-source-ci.yml`, and `w06-task-create-b-source-ci.yml` have pure-source test candidates but currently select self-hosted runners under Private-only guards. They should be assessed for GitHub-hosted migration, not opened up on the current self-hosted runner.
2. **Owner-gated Public self-hosted trigger:** `agent-handoff-pr-evidence.yml` uses `pull_request:labeled` and requires base `main`, PR author Owner, same-repository head, and explicit `agent-handoff-ci` label. The workflow comments require a dedicated low-privilege spare Windows PC, not one of the six operational PC runners. Verify the actual Runner Group/labels and ensure no local secrets or `E:\ZGmini` access; preserve all current admission conditions.
3. **Public issue to PC runner paths:** `pc-job.yml` contains a distinct Public A path with repository/owner ID checks and installed Controller hash validation. Preserve those guards. Other one-shot workflows remain Private-only and must not inherit this path without individual authorization.
4. **Public B execution flags:** `ci-approval-controller-b.yml`, `ci-approved-writer-b-once.yml`, and `ci-native-auto-publish.yml` expose Public-specific variables. A variable's presence is not evidence that its value is enabled or that the installed host receiver/policy is approved. Read back the actual values and approved source pins before any effect.
5. **Misleading names:** `pc-inflation19-public-diff-readonly-once.yml`, `pc-inflation19-public-preview-readonly-once.yml`, and `pc-inflation19-public-runtime-readonly-once.yml` still have Private-only admission and use the operating-PC runner. “Public” refers to the data/source scope; it does not make the workflow Public-enabled.

## Public-repository security boundary

- Public Fork PR code must never execute on an operating PC or any self-hosted Runner with access to local files, network, credentials or installation state.
- Public source validation should run on GitHub-hosted runners with minimal read-only permissions, no secrets, no credential persistence and exact commit checkout.
- Public Issue events are untrusted input. Validate repository ID, owner ID, sender ID, issue-author ID, issue type, fixed workflow ref, labels, authorization manifest and one-time claim/receipt independently.
- Keep operational B jobs disabled until the Public effect approval, installed fixed receiver, source SHA, lease/claim and result proof are independently read back.
- Do not expose host inventory, saved actuals, local paths, ACL state, environment variables, or machine identifiers in public artifacts or logs.
- Keep existing concurrency/claim/lease semantics. Visibility changes do not justify changing duplicate-execution controls.

## What was not changed

No workflow trigger, job condition, Runner label, PC or isolated host, Actions variable/secret, environment, ACL, policy, schedule, or operational execution was modified. This PR introduces the inventory and its integrity tests only. Any migration must be a separate narrowly-scoped PR after the relevant security contract is proven.

## Follow-up

Issue [#4654](https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/4654) tracks the Public migration. Next implementation batch should be:
1. Threat-review `agent-handoff-pr-evidence.yml` Public PR/Runner boundary.
2. Split the seven private-only source CI candidates to GitHub-hosted runners only where tests use public-safe source and synthetic fixtures.
3. Add negative tests proving external Fork and foreign Issue inputs cannot reach any self-hosted runner.
4. Inventory/read back all Public-specific Actions variables and environments; record unset/false/true without exposing secrets.
5. Keep all host-effect workflows Private-only until each has a separately approved Public contract.

