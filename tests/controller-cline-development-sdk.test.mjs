import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SDK_HASHES} from '../controller/cline-development-sdk-integrity.mjs';

import {
  prepareClineDevelopment
} from '../controller/cline-development-adapter.mjs';

import {
  runClineSdkDevelopment
} from '../controller/cline-development-sdk.mjs';

const sha=text=>createHash('sha256').update(text,'utf8').digest('hex');
const file='lib/synthetic.mjs';
const original='const value = 1;\n';
const replacement='const value = 2;\n';

function fixture(){
  const request={
    schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
    requestId:'synthetic-7393',
    issueNumber:7393,
    sourceRepository:'ansqhd5774-Choi/zgmini',
    sourceSha:'a'.repeat(40),
    targetBranch:'codex/synthetic-7393',
    operation:'development-patch',
    allowedFiles:[file],
    testProfile:'node-focused',
    instruction:'Change synthetic value to 2.'
  };
  const spec={
    requestId:request.requestId,
    issueNumber:request.issueNumber,
    sourceRepository:request.sourceRepository,
    sourceSha:request.sourceSha,
    targetBranch:request.targetBranch,
    operation:request.operation,
    approvedAllowedFiles:[file],
    testProfile:request.testProfile,
    instruction:request.instruction
  };
  const input={
    request,spec,
    originals:{sourceSha:request.sourceSha,files:[{path:file,mode:'100644',content:original}]}
  };
  const ready=prepareClineDevelopment(input);
  assert.equal(ready.status,'ADAPTER_READY');
  const outputText=JSON.stringify({
    schema:'ZGMINI_CLINE_PATCH_V2',
    requestId:request.requestId,
    sourceSha:request.sourceSha,
    changes:[{path:file,beforeSha256:sha(original),edits:[{oldText:original,newText:replacement}]}]
  });
  const result={
    status:'completed',iterations:1,usage:{totalCost:0},outputText,
    messages:[
      {role:'user',content:[{type:'text',text:ready.prompt}]},
      {role:'assistant',content:[{type:'text',text:outputText}]}
    ]
  };
  const makeSdk=Agent=>({
    Agent,
    createGateway:()=>({createAgentModel:()=>({})})
  });
  return {input,result,makeSdk};
}

test('01 completed SDK result preserves adapter proposal',async()=>{
  const f=fixture();
  class Agent{async run(){return f.result;} abort(){throw Error('unexpected abort');}}
  const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent)});
  assert.equal(result.status,'ADAPTER_PROPOSAL_VALID');
  assert.equal(result.patch.changes.length,1);
});

test('02 SDK provider error is reported without retrying',async()=>{
  const f=fixture();
  class Agent{async run(){throw Error('synthetic provider failure');} abort(){}}
  const result=await runClineSdkDevelopment(f.input,{loadSdk:async()=>f.makeSdk(Agent)});
  assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_RUN_FAILED'});
});

test('03 SDK deadline aborts agent and reports settled timeout',async()=>{
  const f=fixture();
  let aborted=0;
  class Agent{
    run(){return new Promise((resolve,reject)=>{this.reject=reject;});}
    abort(){aborted++;this.reject(Error('aborted'));}
  }
  const result=await runClineSdkDevelopment(f.input,{
    loadSdk:async()=>f.makeSdk(Agent),
    runTimeoutMs:5,
    abortSettleGraceMs:50
  });
  assert.equal(aborted,1);
  assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_RUN_TIMEOUT'});
});

test('04 unconfirmed SDK abort stays distinguishable for Host hard stop',async()=>{
  const f=fixture();
  let aborted=0;
  class Agent{run(){return new Promise(()=>{});} abort(){aborted++;}}
  const result=await runClineSdkDevelopment(f.input,{
    loadSdk:async()=>f.makeSdk(Agent),
    runTimeoutMs:5,
    abortSettleGraceMs:5
  });
  assert.equal(aborted,1);
  assert.deepEqual(result,{status:'ADAPTER_REJECTED',code:'SDK_ABORT_UNCONFIRMED'});
});


test('05 pinned SDK hash matches the controller SDK source',()=>{
  const source=readFileSync(new URL('../controller/cline-development-sdk.mjs',import.meta.url));
  const actual=createHash('sha256').update(source).digest('hex');
  assert.equal(actual,SDK_HASHES['cline-development-sdk.mjs']);
});
