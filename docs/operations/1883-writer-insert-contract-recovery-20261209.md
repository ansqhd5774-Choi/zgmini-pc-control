# #1883 / #6433 Writer insertion contract recovery

- Original A #6431 PASS; original B #6433 BLOCKED, no replay or claim reset.
- Observed installed Receiver `f1f18cda3828b06993e926c9e89890df239699de`.
- A blob `3e00478ecacf27ebdb421c538ed043de90713bb1`; B blob `eac42ac4114df83e23971d80f2cbdf2581832a3c`.
- Installed `controller/preimage-manifest-contract.mjs` lines 13–14 incorrectly double-escape CR/LF/NUL regex and text literals. Reproduced exact predicate on all five original insertions: old anchor rejection true and old LF suffix false; correct anchor rejection false and LF suffix true. This deterministically rejects the first insertion before B materialization. Historical exception stack was not retained.

## Plan
1. Pin source and evidence (done).
2. Isolate pure predicates (done).
3. Reproduce failure (done, five of five).
4. Identify root cause and compare Main.
5. Reuse existing fix if present; verify targeted regression including malformed input and normal effects.
6. Verify CI and installed Receiver update through existing handoff if required; preserve other work.
7. Use only documented recovery contract for original blocked effect; no automatic replay, claim reset, or hash changes to bypass dedupe.
8. Verify Native activation, runtime execution and SEC diagnostic. No guard activation.

T01/T02 pinned hashes; T03/T04 scope and insertion validation; T05 native effect validation; T06/T07 materialization and hashes; T08 protected A binding; T09 negative and T10 regression. Exact host bytes and historical stack are not inferred from public summaries.
