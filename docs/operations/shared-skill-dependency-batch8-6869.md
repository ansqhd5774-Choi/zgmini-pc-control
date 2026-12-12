# #6869 shared dependency survey batch 8
Control pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57. Twelve module bodies retrieved and static import/export inventory reviewed.
| Module (controller/*.mjs) | Blob |
|---|---|
| fixed-readonly-bytes | 94927a3f937a44f40e9867ca83aa54f8763e8cfa |
| core-source-context | 8b98ad6db7d6348524c7326b7fdaeb7c108da058 |
| core-native-readonly | 0f85f2d68b89815c543db1c5dcea463973dc7151 |
| consumption-r5-d1-api-readback-readonly | a6eb90a66f47485f02bdd451d56dafa4a3da35f8 |
| employment-r6-d1-readback-readonly | 3acd740f2ed74566563e37646794cb7c2535644e |
| inflation-r2-d1-readback-readonly | 088a60c36f82c435e687ce11c50e1919170a5272 |
| inflation19-d1-readback-readonly | 0c74595b8f94e1e4fca521a230d823f2b089972f |
| inflation7-d1-readback-readonly | 1b0c8692c887362a020f2cc2b097ded8819bf62b |
| ionq-d1-readback-readonly | ed9a6cdcb4507788b2be41b4c85de28d552876f3 |
| market-r54-d1-api-readback-readonly | 06ab7000a9f3cae8bd8529e314869f4d0f3e31d2 |
| sector-r3-d1-api-readback-readonly | af37c24c59e298b43561f0a87f59081138332fce |
| w05-five-key-d1-api-readback-readonly | a0ebb756fe0e641b27bdd2db8ccc9592c1dc28ab |
Direct imports within this batch: fixed-readonly-bytes 10, employment-r6-d1-readback-readonly 8, core-native-readonly 1. Domain-specific comparators and fixed keys remain separate. Import counts do not prove all exported functions used; inspect exact imported symbols and callsites next. Do not rename/move shared dependencies or widen fixed query authorization. No runtime or historical receipts checked. Targeted read count 48+12=60/3495 (provisional cumulative, dedup audit pending); overall 0/6. No production changes.