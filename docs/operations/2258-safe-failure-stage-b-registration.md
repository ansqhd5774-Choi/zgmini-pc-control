# Safe failure-stage observer B registration

- Installed Controller SHA: `3c3fcd5e61c835f5d1959dc1630f8d0de6c5ef84`
- Target: `f7bbc855bf56d46f23e134365a9663b18959ff09` (one-file direct child)
- Source Main SHA: `59a2e31df6929876921c5ab093a55ddb903cf1d6`
- One allowed file: `controller/core-publication-failure-readonly.mjs`
- Only output change: bounded safe stage id and SHA-256 digest of private failure reason.
- No raw Writer failure reason, provider calls, D1, SQLite, operational writes, Core/Writer starts or schedule changes.
