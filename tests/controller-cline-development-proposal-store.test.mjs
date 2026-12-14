import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';

import {
 bindApprovedDevelopmentInput
} from '../controller/cline-development-approved-input.mjs';

import {
 evaluateDevelopmentInput
} from '../controller/cline-development-child.mjs';

import {
 storeDevelopmentProposal
} from '../controller/cline-development-proposal-store.mjs';

const hash=value=>createHash('sha256')
 .update(value).digest('hex');

const sha=hash;
const file='lib/synthetic.mjs';
const original='export const value=1;\n';
const replacement='export const value=2;\n';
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

async function prepared(){
 const f=fixture();

 const bound=bindApprovedDevelopmentInput(
  f.raw,f.scope,f.originals
 );

 assert.equal(bound.status,'INPUT_BOUND');

 const agent=fakeAgent(bound.input);

 const result=await evaluateDevelopmentInput(
  bound.input,agent.dependencies
 );

 assert.equal(result.status,'ADAPTER_PROPOSAL_VALID');

 return {input:bound.input,result};
}

async function isolated(fn){
 const root=fs.mkdtempSync(
  path.join(os.tmpdir(),'zgmini-proposal-test-')
 );
 try{await fn(root);}
 finally{fs.rmSync(root,{recursive:true,force:true});}
}

test('validated proposal is stored with verified hash',async()=>{
 await isolated(async root=>{
  const p=await prepared();

  const receipt=storeDevelopmentProposal(
   root,p.input,p.result
  );

  assert.equal(receipt.status,'PROPOSAL_STORED');

  const bytes=fs.readFileSync(
   path.join(root,receipt.fileName)
  );

  assert.equal(hash(bytes),receipt.sha256);
  assert.equal(bytes.length,receipt.bytes);
  assert.equal(receipt.changesCount,1);

  const stored=JSON.parse(bytes);

  assert.deepEqual(stored.patch,p.result.patch);
  assert.equal(receipt.proposalOnly,true);
  assert.equal(Object.hasOwn(receipt,'patch'),false);
  assert.equal(Object.hasOwn(receipt,'content'),false);
 });
});

test('invalid proposal creates no file',async()=>{
 await isolated(async root=>{
  const p=await prepared();
  p.result.promptSha256='0'.repeat(64);

  const receipt=storeDevelopmentProposal(
   root,p.input,p.result
  );

  assert.equal(receipt.code,'DEV_PROPOSAL_INVALID');
  assert.deepEqual(fs.readdirSync(root),[]);
 });
});

test('existing proposal cannot be overwritten',async()=>{
 await isolated(async root=>{
  const p=await prepared();

  const target=path.join(root,'CLINE_PROPOSAL.json');

  fs.writeFileSync(target,'existing proposal');

  const receipt=storeDevelopmentProposal(
   root,p.input,p.result
  );

  assert.equal(
   receipt.code,'DEV_PROPOSAL_ALREADY_EXISTS'
  );

  assert.equal(
   fs.readFileSync(target,'utf8'),
   'existing proposal'
  );
 });
});

test('relative workspace is rejected',async()=>{
 const p=await prepared();

 const receipt=storeDevelopmentProposal(
  '.',p.input,p.result
 );

 assert.equal(
  receipt.code,'DEV_PROPOSAL_WORKSPACE_INVALID'
 );
});

test('missing workspace is rejected',async()=>{
 await isolated(async root=>{
  const p=await prepared();

  const receipt=storeDevelopmentProposal(
   path.join(root,'missing'),p.input,p.result
  );

  assert.equal(
   receipt.code,'DEV_PROPOSAL_WORKSPACE_INVALID'
  );

  assert.deepEqual(fs.readdirSync(root),[]);
 });
});

test('regular file cannot be used as workspace',async()=>{
 await isolated(async root=>{
  const p=await prepared();

  const target=path.join(root,'regular-file');

  fs.writeFileSync(target,'protected');

  const receipt=storeDevelopmentProposal(
   target,p.input,p.result
  );

  assert.equal(
   receipt.code,'DEV_PROPOSAL_WORKSPACE_INVALID'
  );

  assert.equal(
   fs.readFileSync(target,'utf8'),'protected'
  );
 });
});