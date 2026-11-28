import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const source=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_SUCCESSOR_POLICY_SWAP_V2.ps1',import.meta.url),'utf8');

test('successor host packet is Owner-only and rejects hosted Runner contexts',()=>{
 for(const token of [
  "#Requires -Version 5.1","ValidateSet('Swap','InstallProof','Recover')",
  "NATIVE_SUCCESSOR_OWNER_CONTEXT_STOP",
  "NATIVE_SUCCESSOR_ADMIN_STOP",
  "NATIVE_SUCCESSOR_OWNER_STOP","327938088",
  "NATIVE_SUCCESSOR_HOST_STOP","PC","DESKTOP-N62L0NG",
  "NATIVE_SUCCESSOR_VARIABLE_PREIMAGE_STOP"
 ]) assert.ok(source.includes(token),token);
});

test('successor host packet pins the activated preimage and prior immutable proof',()=>{
 for(const token of [
  "270193a4fd8b5ccd244bcd664cf3d5f2b4bdbba3a2008554b1ec213041f27e41",
  "d16e0d0d80607afc3d899994fea0a8f8833c6a5c4b90989ffefdaa2d047841ec",
  "cb6b081441bc827ec9c5a9105cc2cf98bd57d881b4eb1b5b69dfd908856cf1a0",
  "a5243e0fe55c1bca18def241ec08a66eaac79ce099ac610f0512e56947f26c57",
  "NATIVE_SUCCESSOR_OLD_CAS_STOP",
  "NATIVE_SUCCESSOR_PRIOR_RECEIPT_SHA_STOP",
  "NATIVE_SUCCESSOR_PRIOR_RECEIPT_EFFECT_STOP"
 ]) assert.ok(source.includes(token),token);
});

test('successor swap stages, backs up, journals and verifies protected readback',()=>{
 for(const token of [
  "Global\\ZGMINI-NativeWriterB-4135-SuccessorOwner",
  "NATIVE_SUCCESSOR_MUTEX_ACL_STOP",
  "ZGMINI_NATIVE_POLICY_SUCCESSOR_SWAP_INTENT_V1",
  ".successor-backup-",".successor-stage-",
  "NATIVE_SUCCESSOR_NEW_SCOPE_SHA_STOP",
  "NATIVE_SUCCESSOR_REPORT_READBACK_STOP",
  "NATIVE_SUCCESSOR_RECOVERY_REQUIRED_STOP",
  "NATIVE_SUCCESSOR_RESTORED_STOP",
  "SUCCESSOR_NO_EFFECT_OLD_SCOPE_VERIFIED",
  "NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_EXISTS_STOP",
  "NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP",
  "NATIVE_SUCCESSOR_CLAIM_STATE_STOP"
 ]) assert.ok(source.includes(token),token);
 assert.match(source,/SetAccessRuleProtection\(\$true,\$false\)/);
 assert.match(source,/FileMode\]::CreateNew/);
});

test('proof installation is bound to remote receipt and exact successor policy',()=>{
 for(const token of [
  "NATIVE_SUCCESSOR_RECEIPT_PATH_STOP",
  "NATIVE_SUCCESSOR_RECEIPT_SHA_STOP",
  "NATIVE_SUCCESSOR_PROOF_SCOPE_STOP",
  "ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1",
  "ci-native-writer-b-installed-proof.json",
  "NATIVE_SUCCESSOR_PROOF_READBACK_STOP"
 ]) assert.ok(source.includes(token),token);
});

test('rollback requires caller-supplied observed claim absence and prior backup CAS',()=>{
 for(const token of [
  "$SuccessorClaimPath","NATIVE_SUCCESSOR_ROLLBACK_CLAIM_PATH_STOP",
  "NATIVE_SUCCESSOR_ROLLBACK_CLAIM_EXISTS_STOP",
  "NATIVE_SUCCESSOR_ROLLBACK_PROOF_EXISTS_STOP",
  "NATIVE_SUCCESSOR_ROLLBACK_INTENT_STOP",
  "SUCCESSOR_ROLLED_BACK_VERIFIED"
 ]) assert.ok(source.includes(token),token);
});

test('operator packet contains no Actions variable writes or dispatch commands',()=>{
 assert.doesNotMatch(source,/workflow_dispatch|actions\/variables['"]/i);
 assert.doesNotMatch(source,/gh\s+api\s+--method\s+(POST|PATCH|PUT|DELETE)/i);
 assert.doesNotMatch(source,/writerChanged\s*=\s*\$true|dispatched\s*=\s*\$true/i);
});

test('successor packet requires all live activation variables and exact two-host prior receipt',()=>{
 assert.match(source,/\$found\.Count -ne 1/);
 assert.match(source,/NATIVE_SUCCESSOR_PRIOR_RECEIPT_HOST_STOP/);
 assert.match(source,/ZGMINI_NATIVE_POLICY_INSTALL_RECEIPT_V1/);
 assert.match(source,/ZGMINI_CI_NATIVE_POLICY_INSTALLED_PROOF_V1/);
});
test('swap transaction records the fresh request id and rollback reconciles stage or root',()=>{
 assert.match(source,/requestId=\$rq\.requestId/);
 assert.match(source,/elseif\(Test-Path -LiteralPath \$stage\)/);
 assert.match(source,/NATIVE_SUCCESSOR_ROLLBACK_RECEIPT_EXISTS_STOP/);
});
