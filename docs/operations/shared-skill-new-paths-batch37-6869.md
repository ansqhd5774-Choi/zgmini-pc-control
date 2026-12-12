# #6869 Batch37 product static survey
Product pin 584c3aec41edb91ca0b3a51c467fcddc9efa9022. Eight new paths after dedup B32/B36 (B33–35 control only); four previously listed publication modules excluded.
| Path | Blob | Classification |
|---|---|---|
| scripts/pc-writer/d1-diagnostics.mjs | 6bbec7625812989ed500982dc23caa7435e24b27 | bounded diagnostic projection; credential metadata restricted |
| scripts/pc-writer/d1-transient.mjs | c7b37c470da1d9e19e40a3dac4452452602297c0 | transient classifier, not mutation replay authority |
| scripts/pc-writer/local-db.mjs | 53f79aa14e2e1a1c4432c539203815235fc4fb5c | SQLite D1 adapter, WAL and busy timeout; writable |
| scripts/pc-writer/local-env.mjs | 896e1ae706aea063067d11d0649ad9d9aea33ad5 | provider config and global module hooks; restricted |
| scripts/pc-writer/core-cycle-id.mjs | c9e51f825b472b82b37f837a23fe7d6eb6d2ca1e | UUID v4 normalization; correlation not scheduler proof |
| scripts/pc-writer/provider-endpoint-fingerprint.mjs | d68bc444cb290f1b1fcd05237ba76e23e1e92d91 | method/host/path digest, excludes query; not anonymization guarantee |
| scripts/pc-writer/sec-legacy-quota-bridge.mjs | 08dc08726f6ee1d933cbf921c0cc8fb01f3bfbe6 | compatibility wrapper, no duplicate permit |
| scripts/pc-writer/sec-guard-runtime-config.mjs | 9ded303181da9480f578fadf05ddf3438e57357b | explicit flag and absolute shared scope; no fallback |
Static exports/excerpts only. Cumulative 237/3485 (199 control,38 product), remaining 3248. No runtime tests or production changes. Next quota policy, permit and storage dependencies; dedup B32/B36/B37.
