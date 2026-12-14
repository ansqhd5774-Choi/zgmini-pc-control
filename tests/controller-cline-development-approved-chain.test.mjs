import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {SDK_HASHES} from '../controller/cline-development-sdk-integrity.mjs';

import {
 bindApprovedDevelopmentInput
} from '../controller/cline-development-approved-input.mjs';

import {
 evaluateDevelopmentInput
} from '../controller/cline-development-child.mjs';

import {
 validateDevelopmentResult
} from '../controller/cline-development-result-contract.mjs';

const hash=value=>createHash('sha256')
 .update(value).digest('hex');

function fixture(){
 const raw={
  schema:'ZGMINI_PC_JOB_V1',
  requestId:'pc-dev-chain-6568',
  chatId:'chat-6568',
  operation:'cline-development-proposal',
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceBranch:'codex/chain-6568',
  sourceSha:'1'.repeat(40),
  developmentManifestPath:
   'approvals/cline-development/pc-dev-chain-6568.json',
  developmentManifestSha256:'2'.repeat(64)
 };

 const request={
  schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',
  requestId:raw.requestId,
  issueNumber:6568,
  sourceRepository:raw.sourceRepository,
  sourceSha:raw.sourceSha,
  targetBranch:raw.sourceBranch,
  operation:'development-patch',
  allowedFiles:['lib/synthetic.mjs'],
  testProfile:'node-focused',
  instruction:'Change synthetic value from 1 to 2.'
 };

 const spec={
  requestId:request.requestId,
  issueNumber:request.issueNumber,
  sourceRepository:request.sourceRepository,
  sourceSha:request.sourceSha,
  targetBranch:request.targetBranch,
  operation:request.operation,
  approvedAllowedFiles:[...request.allowedFiles],
  testProfile:request.testProfile,
  instruction:request.instruction
 };

 const scope={
  status:'PASS',
  code:'DEV_APPROVAL_MANIFEST_VERIFIED',
  request,
  spec,
  provenance:{
   controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
   githubSha:'3'.repeat(40),
   issueNumber:6568,
   manifestSha256:raw.developmentManifestSha256
  }
 };

 const content='export const value=1;\n';

 const originals={
  sourceSha:raw.sourceSha,
  files:[{
   path:'lib/synthetic.mjs',
   mode:'100644',
   content
  }]
 };

 return {raw,scope,originals};
}

test('approved input remains blocked without execution authority',async()=>{
 const f=fixture();

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'INPUT_BOUND',
  JSON.stringify(bound));

 const result=await evaluateDevelopmentInput(bound.input);

 assert.deepEqual(result,{
  status:'BLOCKED',
  code:'APPROVAL_BINDING_NOT_READY'
 });
});

test('approval digest substitution cannot reach SDK',()=>{
 const f=fixture();

 f.scope.provenance.manifestSha256='9'.repeat(64);

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'BLOCKED');
 assert.equal(Object.hasOwn(bound,'input'),false);
});

test('unapproved path cannot reach SDK',()=>{
 const f=fixture();

 f.scope.request.allowedFiles=['lib/unapproved.mjs'];

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'BLOCKED');
 assert.equal(Object.hasOwn(bound,'input'),false);
});

test('verified input is detached from mutable approval objects',()=>{
 const f=fixture();

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'INPUT_BOUND',
  JSON.stringify(bound));

 f.scope.request.instruction='Substituted instruction';
 f.scope.spec.instruction='Substituted instruction';

 assert.equal(
  bound.input.request.instruction,
  'Change synthetic value from 1 to 2.'
 );
});

test('unverified child result cannot become valid proposal',()=>{
 const f=fixture();

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'INPUT_BOUND',
  JSON.stringify(bound));

 const result=validateDevelopmentResult(
  bound.input,{
   status:'ADAPTER_PROPOSAL_VALID'
  }
 );

 assert.equal(result.status,'RESULT_INVALID');
});

const sha = hash;
const file = 'lib/synthetic.mjs';
const original = 'export const value=1;\n';
const replacement = 'export const value=2;\n';

function fakeAgent(input, mutate=x=>x){
  const state={loads:0,runs:0};
  const model=Object.freeze({kind:'fake-prebuilt-ollama-model'});
  class Agent{
    constructor(options){
      assert.equal(options.model,model);
      assert.deepEqual(options.tools,[]);
      assert.deepEqual(options.modelTools,[]);
      assert.deepEqual(options.extensions,[]);
      assert.equal(options.maxIterations,1);
    }
    async run(prompt){
      state.runs++;
      const outputText=JSON.stringify({schema:'ZGMINI_CLINE_PATCH_V1',requestId:input.request.requestId,sourceSha:input.request.sourceSha,changes:[{path:file,beforeSha256:sha(original),content:replacement}]});
      return mutate({status:'completed',iterations:1,usage:{totalCost:0},outputText,messages:[{role:'user',content:[{type:'text',text:prompt}]},{role:'assistant',content:[{type:'text',text:outputText}]}]});
    }
  }
  return {state,dependencies:{loadSdk:async()=>{
    state.loads++;
    return {
      Agent,
      createGateway(config){
        assert.deepEqual(config.providerConfigs,[{
          providerId:'ollama',
          modelId:'qwen3:8b',
          baseUrl:'http://127.0.0.1:11434',
          timeoutMs:180000
        }]);
        return {createAgentModel(selection){
          assert.deepEqual(selection,{providerId:'ollama',modelId:'qwen3:8b'});
          return model;
        }};
      }
    };
  },now:()=>0}};
}

test('approved chain validates SDK proposal without production execution',async()=>{
 const f=fixture();

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'INPUT_BOUND',
  JSON.stringify(bound));

 const agent=fakeAgent(bound.input);

 const result=await evaluateDevelopmentInput(
  bound.input,agent.dependencies
 );

 assert.equal(
  result.status,'ADAPTER_PROPOSAL_VALID',
  JSON.stringify(result)
 );

 const checked=validateDevelopmentResult(
  bound.input,result
 );

 assert.equal(
  checked.status,'RESULT_VALID',
  JSON.stringify(checked)
 );

 assert.equal(agent.state.loads,1);
 assert.equal(agent.state.runs,1);
 assert.equal(checked.changesCount,1);
 assert.equal(checked.changes[0].path,file);
 assert.equal(
  checked.changes[0].beforeSha256,
  sha(original)
 );
 assert.equal(
  checked.changes[0].afterSha256,
  sha(replacement)
 );

 assert.equal(
  Object.hasOwn(checked.changes[0],'content'),
  false
 );
});

test('pinned SDK hash matches controller SDK source',()=>{
 const source=readFileSync(new URL('../controller/cline-development-sdk.mjs',import.meta.url));
 const actual=hash(source);
 assert.equal(actual,SDK_HASHES['cline-development-sdk.mjs']);
});
