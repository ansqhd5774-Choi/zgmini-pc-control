# #4773 operator-host read-only diagnostic

This command collects sanitized, fixed-path observations only. It does not install or activate policy, run a receiver, submit a request, replay a receipt, alter ACLs/tasks, call GitHub, or execute PowerShell.

## Run location

Run the CMD only from a repository checkout on the actual operator Windows PC. Do not run it on any isolated PC, GitHub Actions runner, or CI host. The diagnostic itself rejects GitHub Actions/Runner contexts and the known isolated host name.

## Command

From the repository root, run:

```cmd
scripts\controller-b\collect-operator-readonly-diagnostics.cmd
```

The command uses the installed Node runtime at `E:\ZGmini\runtime\node.exe`, writes one sanitized JSON log under `%TEMP%`, prints it, and reports the log path. The script itself performs filesystem reads only.

## Interpretation

- `watchdog.pinnedBundleModules` and `watchdog.bundleFilesMatching` must both equal 11 for the post-#4837 source bundle.
- `maintenance.runtimeMatching` must equal 7 and `maintenance.startupState` must be `MATCH`.
- `maintenance.policyState` is only a format check; it does not claim Windows receiver-origin authentication.
- `maintenance.workflowPinMatchesCurrentMain` compares the installed public V2 policy pin with current Main's immutable workflow blob.
- Any `ABSENT`, `UNTRUSTED`, `UNVERIFIED`, count mismatch, or stale heartbeat is a stop condition. Do not repair from this diagnostic output alone.

The log deliberately omits PIDs, receiver nonces, SIDs, raw manifests, raw ACLs, absolute paths, private fields, and exception text. Operational execution and writes are fixed at zero.
