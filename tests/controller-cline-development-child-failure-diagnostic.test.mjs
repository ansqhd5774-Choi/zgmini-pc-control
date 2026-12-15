import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SDK_HASHES} from '../controller/cline-development-sdk-integrity.mjs';
import {prepareClineDevelopment} from '../controller/cline-development-adapter.mjs';
import {runClineSdkDevelopment} from '../controller/cline-development-sdk.mjs';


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
// SDK run deadline / abort regression is colocated in this existing Cline suite
// so the pinned shared Intake workflow remains byte-for-byte unchanged.
const hash=value=>createHash('sha256').update(value,'utf8').digest('hex');
const file='lib/synthetic.mjs';
const original='const value = 1;\n';
const replacement='const value = 2;\n';

function fixture(){
 const request={schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',requestId:'synthetic-7393',issueNumber:7393,sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:'a'.repeat(40),targetBranch:'codex/synthetic-7393',operation:'development-patch',allowedFiles:[file],testProfile:'node-focused',instruction:'Change synthetic value to 2.'};
 const spec={requestId:request.requestId,issueNumber:request.issueNumber,sourceRepository:request.sourceRepository,sourceSha:request.sourceSha,targetBranch:request.targetBranch,operation:request.operation,approvedAllowedFiles:[file],testProfile:request.testProfile,instruction:request.instruction};
 const input={request,spec,originals:{sourceSha:request.sourceSha,files:[{path:file,mode:'100644',content:original}]}};
 const ready=prepareClineDevelopment(input);assert.equal(ready.status,'ADAPTER_READY');
 const outputText=JSON.stringify({schema:'ZGMINI_CLINE_PATCH_V2',requestId:request.requestId,sourceSha:request.sourceSha,changes:[{path:file,beforeSha256:hash(original),edits:[{oldText:original,newText:replacement}]}]});
 const result={status:'completed',iterations:1,usage:{totalCost:0},outputText,messages:[{role:'user',content:[{type:'text',text:ready.prompt}]},{role:'assistant',content:[{type:'text',text:outputText}]}]};
 const makeSdk=Agent=>({Agent,createGateway:()=>({createAgentModel:()=>({})})});
 return {input,result,makeSdk};
}

test('completed SDK run preserves the validated proposal and does not abort',async()=>{
 const f=fixture();let aborted=0;
 class Agent{async run(){return f.result;}abort(){aborted++;}}
 const stages=[];
 const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent),onStage:value=>stages.push(value),runTimeoutMs:100,abortSettleGraceMs:10});
 assert.equal(result.status,'ADAPTER_PROPOSAL_VALID');assert.equal(result.patch.changes.length,1);assert.equal(aborted,0);assert.ok(stages.includes('SDK_AGENT_RUN_COMPLETED'));
});

test('provider rejection remains SDK_RUN_FAILED and is not retried',async()=>{
 const f=fixture();
 class Agent{async run(){throw Error('synthetic provider failure');}abort(){}}
 const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent),runTimeoutMs:100,abortSettleGraceMs:10});
 assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_RUN_FAILED'});
});

test('deadline calls Agent.abort and reports SDK_RUN_TIMEOUT only after aborted run settles',async()=>{
 const f=fixture();let aborted=0;const stages=[];
 class Agent{run(){return new Promise(resolve=>{this.resolve=resolve;});}abort(){aborted++;this.resolve({status:'aborted'});}}
 const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent),onStage:value=>stages.push(value),runTimeoutMs:5,abortSettleGraceMs:50});
 assert.equal(aborted,1);assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_RUN_TIMEOUT'});assert.ok(stages.includes('SDK_AGENT_ABORT_SETTLED'));
});

test('abort that does not settle stays SDK_ABORT_UNCONFIRMED for Host hard stop',async()=>{
 const f=fixture();let aborted=0;const stages=[];
 class Agent{run(){return new Promise(()=>{});}abort(){aborted++;}}
 const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent),onStage:value=>stages.push(value),runTimeoutMs:5,abortSettleGraceMs:5});
 assert.equal(aborted,1);assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_ABORT_UNCONFIRMED'});assert.ok(stages.includes('SDK_AGENT_ABORT_UNCONFIRMED'));
});

test('abort failure is distinct from an unconfirmed run',async()=>{
 const f=fixture();
 class Agent{run(){return new Promise(()=>{});}abort(){throw Error('synthetic abort failure');}}
 const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent),runTimeoutMs:5,abortSettleGraceMs:5});
 assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_ABORT_FAILED'});
});

test('missing Agent.abort remains explicit at deadline',async()=>{
 const f=fixture();
 class Agent{run(){return new Promise(()=>{});}}
 const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent),runTimeoutMs:5,abortSettleGraceMs:5});
 assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_ABORT_UNAVAILABLE'});
});

test('pinned SDK hash matches the controller SDK source',()=>{
 const source=readFileSync(new URL('../controller/cline-development-sdk.mjs',import.meta.url));
 assert.equal(hash(source),SDK_HASHES['cline-development-sdk.mjs']);
});
