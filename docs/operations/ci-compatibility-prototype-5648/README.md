# #5648 CI compatibility prototype

Design-only evidence, not an active CI gate. Original role branch parent f0482b4d260e67226e7504f45a143ca681d9c6ed. Latest control main observed ff901da628cd1153b49b312819a7df175499dbd1; actual integration must use then-current main and isolated work branch, not merge the role ledger branch wholesale.

Prior local simulation: Node 22.16.0, Git 2.47.3, TypeScript 5.8.3, PyYAML 6.0.3. 53 policy/Git/scheduler/evidence/legacy false-positive cases + 10 AST + 10 YAML = 73/73. Not hosted CI or production verification.

Reproduce from this directory: node --test ci-policy.test.mjs structural-contract.test.mjs (TypeScript must already be available); python yaml_contract_sim.py (PyYAML must already be available). No new production dependencies or workflows.

Default approvedRules empty; keep all required lint failures; never authorize security, integrity, approval, CAS or fatal exemptions. Explicit reviewed policy plus trusted real adapter required. Prototype booleans are synthetic, not attestations. Actual rule enforcement must explicitly deny protected rules regardless of allowlist and validate source/config/environment provenance. Shadow selector must not remove existing tests or mint full approval evidence. Exact base/head graph completeness incl dynamic imports, filesystem fixtures, glob and commands must be proven first. Unknown or global changes -> FULL. Preserve existing workflow names, job/step identities, build prerequisite, security gates, exact approval receipt test list/hash, and fail-closed contract. Independent checks only need actual prerequisites. No new scheduling, Runner, permissions or operational writes.

Next: integrate minimal real Git/ESLint adapter against current main in zgmini; shadow readback + existing CI; structural YAML/AST and real render checks; then PC scoped contract tests without changing receipt semantics. Source and issue links: https://github.com/ansqhd5774-Choi/zgmini-pc-control/issues/5648.
