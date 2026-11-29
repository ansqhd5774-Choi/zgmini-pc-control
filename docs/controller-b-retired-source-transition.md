# Controller B retired source CI transition

Status: proposed, not operational authorization.

The retired source workflow 416355595 must not be substituted by an arbitrary successful run. Historical evidence remains subject to its original checks.

## Transition gates

1. Read back the installed publisher and receiver policy identities and owner scope. Record only non-secret fingerprints, repository identity, workflow ID and blob SHA. If unavailable, stop.
2. Independently review a successor source evidence contract: exact PR head, authenticated run and attempt, repository identity, reviewed workflow bytes, required jobs and conclusions, and merged ancestry. A missing or ambiguous result must fail closed.
3. Review the candidate publisher workflow and immutable executor revision. Compute the Git blob SHA from exact bytes. Preserve the existing main push admission and isolated runner constraints.
4. Obtain separate owner authorization for the exact successor policy and effect. Coordinate publisher and receiver installation with verified backup, ACL, compare-and-swap and rollback receipts. Do not reuse consumed requests.
5. Test old-policy/new-workflow and new-policy/old-workflow rejection, wrong repository, stale head, wrong attempt, missing evidence, duplicate request, and successful exact successor evidence in isolation.
6. Verify both installed policy fingerprints and actual source evidence before enabling operational submission. Do not treat source CI success as PC execution success.

No CI resurrection, broad approval, workflow hash bypass, runner migration or operational write is authorized by this document. Until transition is independently approved, preserve the current Controller B workflow and immutable publisher pins.

Related: #4533, #4718, #4722, #4723.
