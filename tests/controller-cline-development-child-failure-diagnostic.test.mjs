import test from 'node:test';
import assert from 'node:assert/strict';

import {
  classifyDevelopmentChildFailure
} from '../controller/operations.mjs';

test('preserves allowlisted SDK setup and invocation failures',()=>{
  for(const code of [
    'SDK_DIRECTORY_INVALID',
    'SDK_FILE_SET_MISMATCH',
    'SDK_HASH_MISMATCH',
    'SDK_IMPORT_FAILED',
    'SDK_HOST_TELEMETRY_NOT_DISABLED',
    'SDK_LOAD_FAILED',
    'SDK_GATEWAY_MISSING',
    'SDK_MODEL_BINDING_MISSING',
    'SDK_AGENT_CONSTRUCTION_FAILED',
    'SDK_RUN_FAILED',
    'SDK_RUN_TIMEOUT',
    'SDK_ABORT_UNCONFIRMED',
    'SDK_ABORT_FAILED',
    'SDK_ABORT_UNAVAILABLE',
    'SDK_DEADLINE_CONFIG_INVALID',
    'SDK_EVALUATION_FAILED',
    'INVALID_ADAPTER_INPUT',
    'INVALID_SOURCE_SNAPSHOT',
    'INVALID_SOURCE_FILE',
    'PROMPT_SIZE_LIMIT',
    'INPUT_READ_FAILED',
    'INVALID_CHILD_ARGUMENTS',
    'CHILD_FAILED',
    'OUTPUT_LIMIT'
  ]){
    assert.equal(
      classifyDevelopmentChildFailure({status:'FAILED',code}),
      code
    );
  }
});

test('preserves allowlisted bounded adapter rejection codes',()=>{
  for(const code of [
    'CLINE_JSON_INVALID',
    'CLINE_TOOL_EVENT',
    'CLINE_RESULT_MISMATCH',
    'CLINE_PATCH_JSON_INVALID',
    'SDK_TRANSCRIPT_INVALID',
    'SDK_TRANSCRIPT_MISMATCH'
  ]){
    assert.equal(
      classifyDevelopmentChildFailure({status:'ADAPTER_REJECTED',code}),
      code
    );
  }
});

test('unknown child states and arbitrary errors remain generic',()=>{
  for(const child of [
    null,
    {},
    {status:'PASS',code:'SDK_RUN_FAILED'},
    {status:'FAILED',code:'ARBITRARY_SECRET_OR_PATH'},
    {status:'ADAPTER_REJECTED',code:'UNKNOWN'},
    {status:'BLOCKED',code:'APPROVAL_BINDING_NOT_READY'}
  ]){
    assert.equal(
      classifyDevelopmentChildFailure(child),
      'DEV_CHILD_RESULT_NOT_AUTHORIZED'
    );
  }
});

import {developmentHostFailureEvidence} from '../controller/operations.mjs';
import {publicPcReportProjection} from '../controller/common.mjs';
test('host timeout and process failures retain technical cause through public result without raw output',()=>{
 for(const code of ['TIMEOUT','CHILD_EXIT_NONZERO','SPAWN_FAILED','OUTPUT_LIMIT']){
  const host={status:'FAILED',code,exitCode:1,signal:'SIGTERM',terminationVerified:true,lastStage:'SDK_AGENT_ABORT_UNCONFIRMED',stdout:'PRIVATE_SOURCE',stderr:'PRIVATE_TOKEN',stack:'PRIVATE_STACK'};
  const evidence=developmentHostFailureEvidence(host);
  const result=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-7051-1-seat-4',requestId:'pc-cline-host-diagnostic-fixture',operation:'cline-development-proposal',seat:4,status:'BLOCKED',code:'DEV_HOST_EXECUTION_FAILED',result:{status:'BLOCKED',code:'DEV_HOST_EXECUTION_FAILED',...evidence}});
  assert.equal(result.result.stage,'DEVELOPMENT_HOST');assert.equal(result.result.cause.code,code);assert.equal(result.result.cause.exitCode,1);assert.equal(result.result.cause.signal.code,'SIGTERM');assert.equal(result.result.cause.lastStage,'SDK_AGENT_ABORT_UNCONFIRMED');assert.equal(result.returnContract.status,'COMPLETE');assert.doesNotMatch(JSON.stringify(result),/PRIVATE_SOURCE|PRIVATE_TOKEN|PRIVATE_STACK|stdout|stderr|stack/);
 }
});
test('unknown termination and cleanup failures retain their actual state without asserting completion',()=>{
 const unknown=developmentHostFailureEvidence({status:'STATE_UNKNOWN',code:'TIMEOUT',terminationVerified:false});assert.equal(unknown.cause.terminationVerified,false);assert.equal(unknown.cause.status,'STATE_UNKNOWN');
 const cleanup=developmentHostFailureEvidence({status:'COMPLETED',code:'HOST_PROCESS_EXITED',exitCode:0,terminationVerified:true,cleanupFailed:true});assert.equal(cleanup.cause.cleanupFailed,true);assert.equal(cleanup.cause.code,'HOST_PROCESS_EXITED');
 const missing=developmentHostFailureEvidence(null);assert.equal(missing.cause.code,'UNVERIFIED');assert.equal(missing.diagnosticComplete,false);
 const secret=developmentHostFailureEvidence({code:'SECRET_TOKEN_VALUE'});assert.equal(secret.cause.code,'UNVERIFIED');
});