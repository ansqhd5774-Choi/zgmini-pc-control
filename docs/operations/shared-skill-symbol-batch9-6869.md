# #6869 symbol and test survey batch 9
Control pin 484f239bbe4ebdb8a9a42bf437098486dedf6b57.
Eight external readback modules from batch 8 actually call selectR6GitBinary (consumption L34, inflation-r2 L66, inflation19 L137, inflation7 L99, ionq L38, market-r54 L124, sector-r3 L111, w05 L105). All eight call readFixedReadonlyBytes; R6 itself also calls both. classifyR6ReadFailure is R6-specific in inspected set. Do not generalize query keys or comparators.
readFixedReadonlyBytes: caller-owned fixed absolute path and verified root, bounded size, rejects symlink/outside root, checks opened identity and before/after size/mtime, closes handle. Not path discovery or domain validation. Keep caller preconditions and platform limitations.
Four test bodies retrieved:
- tests/fixed-readonly-bytes.test.mjs 83d22e2bf1aeb043209304a5a39e2c463f2adba3: 8 direct declarations.
- tests/employment-r6-d1-readback-readonly.test.mjs 964f4e1ddeaa885aa42af1be0fcf14b1309e08e2: 7.
- tests/core-native-readonly.test.mjs e5aea1005dd5643ad9c3ecc926b7a15e19b61d3c: 5.
- tests/core-source-context.test.mjs cb4f0ec69b96d4aa4fdc72f228cb7b13d47ba457: 11.
31 direct declarations, not executed. Candidate catalog: fixed bounded read, installed Git selection, native source identity/context (selected/running/completed distinct). Domain R6 failure mapping stays scoped. Historical receipt linkage pending. Targeted cumulative 64/3495 provisional (dedup pending), overall 0/6. No production change.