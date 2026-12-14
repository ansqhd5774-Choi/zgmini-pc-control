import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runOperation} from '../controller/operations.mjs';
import {publicPcReportProjection} from '../controller/common.mjs';
import {projectLegacyCoreInvocationOperation} from '../controller/legacy-core-invocation-operation.mjs';

const source='72e78ff9fa311840b573973198db2a48fdda76ad';
const cycle='12345678-1234-4234-8234-123456789abc';
const h=n=>String(n).repeat(64);
const proof=()=>({
 status:'VERIFIED',code:'LEGACY_CORE_INVOCATION_PROOF_VERIFIED',
 independentProofVerified:true,evidenceKind:'INDEPENDENT_CHECKOUT_FILE_READ',
 receiptObjectSha256:h(8),sourceSha:source,coreCycleId:cycle,
 receiptSha256:h(1),completionSha256:h(2),configSha256:h(3),
 coreEntrypointSha256:h(4),
 coreProofFileSha256:{
  'core-cycle-id.mjs':h(5),
  'core-origin-runtime.mjs':h(6),
  'core-origin-wmi.mjs':h(7),
 },
 receiptRecordedAt:'2026-12-14T06:00:00.000Z',
 receiptAgeMs:5000,
 receipt:{parentPid:48100,childPid:48120,parentCommandLine:'PRIVATE_COMMAND_LINE'},
});

test('projection returns bounded proof summary and never publishes raw receipt or process details',()=>{
 const out=projectLegacyCoreInvocationOperation(proof(),{nowMs:Date.parse('2026-12-14T06:00:05.000Z')});
 assert.equal(out.status,'PASS');
 assert.equal(out.code,'LEGACY_CORE_INVOCATION_RECEIPT_VERIFIED');
 assert.equal(out.source,source);
 assert.equal(out.coreCycleId,cycle);
 assert.equal(out.receiptObjectSha256,h(8));
 assert.equal(out.proofFileHashes.length,3);
 assert.equal(out.receiptRecordedAt,'2026-12-14T06:00:00.000Z');
 assert.equal(out.receiptAgeMs,5000);
 assert.equal(out.operationalWrites,0);
 assert.equal(out.providerCalls,0);
 assert.equal(out.d1Writes,0);
 assert.equal(out.sqliteOpened,false);
 assert.equal(Object.hasOwn(out,'receipt'),false);
 assert.doesNotMatch(JSON.stringify(out),/parentPid|childPid|PRIVATE_COMMAND_LINE/);
});

test('missing, malformed or unverified live receipt remains STATE_UNKNOWN',()=>{
 for(const input of [
  null,
  {status:'UNVERIFIED',code:'LEGACY_RECEIPT_JSON_INVALID'},
  {...proof(),independentProofVerified:false},
  {...proof(),evidenceKind:'CALLER_SUPPLIED'},
  {...proof(),receiptObjectSha256:'invalid'},
  {...proof(),receiptAgeMs:-1},
  {...proof(),coreProofFileSha256:{'core-cycle-id.mjs':h(5)}},
 ]){
  const out=projectLegacyCoreInvocationOperation(input,{nowMs:0});
  assert.equal(out.status,'STATE_UNKNOWN');
  assert.equal(out.proofVerified,false);
  assert.equal(out.operationalWrites,0);
 }
});

test('existing core-runtime-source-readonly operation appends receipt evidence without changing runtime status',async()=>{
 const runtime={status:'STATE_UNKNOWN',code:'CORE_TASK_NOT_RUNNING_AT_SNAPSHOT',
  runtimeSourceVerified:false,providerCalls:0,d1Writes:0,sqliteOpened:false,operationalWrites:0};
 const result=await runOperation({operation:'core-runtime-source-readonly'},{
  dataRoot:'E:/ZGmini/data',policy:{mutationsEnabled:false},host:{},
  coreRuntimeSourceReader:()=>runtime,
  legacyReceiptReader:()=>proof(),
  legacyReceiptNow:()=>Date.parse('2026-12-14T06:00:05.000Z'),
 });
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.code,'CORE_TASK_NOT_RUNNING_AT_SNAPSHOT');
 assert.equal(result.legacyInvocationReceipt.status,'PASS');
 assert.equal(result.legacyInvocationReceipt.source,source);
 assert.equal(result.operationalWrites,0);
});

test('public PC result returns exact receipt hashes while omitting private raw receipt',async()=>{
 const runtime={status:'STATE_UNKNOWN',code:'CORE_TASK_NOT_RUNNING_AT_SNAPSHOT',
  runtimeSourceVerified:false,providerCalls:0,d1Writes:0,sqliteOpened:false,operationalWrites:0};
 const result=await runOperation({operation:'core-runtime-source-readonly'},{
  dataRoot:'E:/ZGmini/data',policy:{mutationsEnabled:false},host:{},
  coreRuntimeSourceReader:()=>runtime,
  legacyReceiptReader:()=>proof(),
  legacyReceiptNow:()=>Date.parse('2026-12-14T06:00:05.000Z'),
 });
 const report=publicPcReportProjection({
  schema:'ZGMINI_PC_RESULT_V1',jobId:'run-900000000-1-seat-1',
  requestId:'pc-7140-live-receipt-fixture',operation:'core-runtime-source-readonly',
  seat:1,status:result.status,code:result.code,actualExecutionSha:'a'.repeat(40),
  operationalWrites:0,providerCalls:0,d1Writes:0,result,
 });
 assert.equal(report.result.legacyInvocationReceipt.status,'PASS');
 assert.equal(report.result.legacyInvocationReceipt.source,source);
 assert.equal(report.result.legacyInvocationReceipt.receiptSha256,h(1));
 assert.equal(report.result.legacyInvocationReceipt.proofFileHashes.length,3);
 assert.equal(report.returnContract.status,'COMPLETE');
 assert.doesNotMatch(JSON.stringify(report),/PRIVATE_COMMAND_LINE|parentPid|childPid/);
});

test('runtime and receipt status remain independently represented when either side is unknown',async()=>{
 const runtime={status:'PASS',code:'CORE_RUNTIME_SOURCE_VERIFIED',
  runtimeSourceVerified:true,providerCalls:0,d1Writes:0,sqliteOpened:false,operationalWrites:0};
 const result=await runOperation({operation:'core-runtime-source-readonly'},{
  dataRoot:'E:/ZGmini/data',policy:{mutationsEnabled:false},host:{},
  coreRuntimeSourceReader:()=>runtime,
  legacyReceiptReader:()=>({status:'UNVERIFIED',code:'LEGACY_RECEIPT_READ_UNAVAILABLE'}),
  legacyReceiptNow:()=>Date.parse('2026-12-14T06:00:05.000Z'),
 });
 assert.equal(result.status,'PASS');
 assert.equal(result.legacyInvocationReceipt.status,'STATE_UNKNOWN');
 assert.equal(result.legacyInvocationReceipt.code,'LEGACY_RECEIPT_READ_UNAVAILABLE');
});

test('live receipt is exposed through the already registered A/light operation, without adding a new operation',()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.equal(policy.operations['core-runtime-source-readonly']?.grade,'A');
 assert.equal(policy.operations['core-runtime-source-readonly']?.resource,'light');
 assert.equal(Object.hasOwn(policy.operations,'legacy-core-invocation-readonly'),false);
 const source=fs.readFileSync(new URL('../controller/operations.mjs',import.meta.url),'utf8');
 assert.match(source,/request\.operation==='core-runtime-source-readonly'[\s\S]*?attachLegacyCoreInvocationObservation/);
});
