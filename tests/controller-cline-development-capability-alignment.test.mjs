import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateDevelopmentPatch} from '../controller/cline-development-patch-validator.mjs';
import {runClineSdkDevelopment} from '../controller/cline-development-sdk.mjs';
import {CLINE_DEVELOPMENT_CAPABILITIES as caps, validateDevelopmentRequest} from '../controller/cline-development-request-contract.mjs';
const hash = s => createHash('sha256').update(s).digest('hex');
function fixture(content, edits) {
  const request = {schema:'ZGMINI_CLINE_DEVELOPMENT_REQUEST_V1',requestId:'test-7080',issueNumber:7080,sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:'a'.repeat(40),targetBranch:'codex/test-7080',operation:'development-patch',allowedFiles:['src/a.mjs'],testProfile:'node-focused',instruction:'Change exact text'};
  const {schema,allowedFiles,...rest}=request;
  const spec={...rest,approvedAllowedFiles:allowedFiles};
  return {request,spec,originals:{sourceSha:request.sourceSha,files:[{path:'src/a.mjs',mode:'100644',content}]},proposal:{schema:'ZGMINI_CLINE_PATCH_V2',requestId:request.requestId,sourceSha:request.sourceSha,changes:[{path:'src/a.mjs',beforeSha256:hash(content),edits}]}};
}
test('partial edit and legacy replacement produce identical normalized output',()=>{
  const before='x'.repeat(20000)+'\nunique old\n';
  const input=fixture(before,[{oldText:'unique old',newText:'unique new'}]);
  const actual=validateDevelopmentPatch(input);
  assert.equal(actual.status,'PATCH_VALID');
  const after=before.replace('unique old','unique new');
  assert.equal(actual.changes[0].afterSha256,hash(after));
  input.proposal.schema='ZGMINI_CLINE_PATCH_V1';
  input.proposal.changes=[{path:'src/a.mjs',beforeSha256:hash(before),content:after}];
  assert.deepEqual(validateDevelopmentPatch(input),actual);
});
for(const [name,before,edits,code] of [
 ['missing','abc',[{oldText:'z',newText:'x'}],'PATCH_EDIT_MATCH_MISSING'],
 ['duplicate','abc abc',[{oldText:'abc',newText:'x'}],'PATCH_EDIT_MATCH_AMBIGUOUS'],
 ['overlap','abcdef',[{oldText:'abc',newText:'x'},{oldText:'cde',newText:'y'}],'PATCH_EDIT_OVERLAP'],
 ['empty','abc',[{oldText:'',newText:'x'}],'INVALID_PATCH_EDIT']
]) test(name,()=>assert.equal(validateDevelopmentPatch(fixture(before,edits)).code,code));
test('hash and path protection remain',()=>{
 const input=fixture('abc',[{oldText:'abc',newText:'x'}]);
 input.proposal.changes[0].beforeSha256='0'.repeat(64);
 assert.equal(validateDevelopmentPatch(input).code,'PATCH_PREIMAGE_MISMATCH');
 input.proposal.changes[0].path='../a.mjs';
 assert.equal(validateDevelopmentPatch(input).code,'PATCH_FILE_NOT_APPROVED');
});
test('proposal-only capability does not imply execution',()=>{
 assert.equal(caps.proposalOnly,true);
 assert.equal(caps.appliesFiles,false);
 assert.equal(caps.executesTests,false);
 assert.equal(caps.createsCommitOrPr,false);
});

test('safe fix branch and protected or invalid refs',()=>{
 const {request,spec}=fixture('abc',[{oldText:'abc',newText:'x'}]);
 for(const branch of ['fix/earnings-score-history-20261211','codex/test-7080']) {
  request.targetBranch=spec.targetBranch=branch;
  assert.equal(validateDevelopmentRequest(request,spec).status,'CONTRACT_VALID');
 }
 for(const branch of ['main','master','refs/heads/fix/a','fix/../a','fix/a.lock','fix/CON','fix/a//b','fix/.git','fix/a~b']) {
  request.targetBranch=spec.targetBranch=branch;
  assert.equal(validateDevelopmentRequest(request,spec).status,'CONTRACT_REJECTED',branch);
 }
});

import {buildPcJobIssue,validateProposalPreparation,submitPcJob} from '../tools/pc-job-request.mjs';
import {describeDevelopmentResultStages} from '../controller/cline-development-result-contract.mjs';
function intakeFixture(){
 const {request,spec}=fixture('abc',[{oldText:'abc',newText:'x'}]);
 request.requestId=spec.requestId='pc-test-7080';
 request.targetBranch=spec.targetBranch='fix/test-7080';
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_APPROVAL_V1',status:'APPROVED',scope:'PROPOSAL_ONLY',request,spec}));
 const raw={schema:'ZGMINI_PC_JOB_V1',requestId:request.requestId,chatId:'chat-test-7080',operation:caps.operation,sourceRepository:request.sourceRepository,sourceBranch:request.targetBranch,sourceSha:request.sourceSha,developmentManifestPath:'approvals/cline-development/'+request.requestId+'.json',developmentManifestSha256:hash(bytes)};
 return {raw,bytes};
}
test('scoped proposal preflight and manifest binding',()=>{
 const {raw,bytes}=intakeFixture();
 assert.equal(buildPcJobIssue(raw).title,'pc-job');
 assert.equal(validateProposalPreparation(raw,bytes).state,'PROPOSAL_PREPARED_NOT_EXECUTED');
 assert.throws(()=>validateProposalPreparation(raw,Buffer.from('bad')),/DEVELOPMENT_MANIFEST_HASH/);
});
test('unsupported stage stops before any API call',()=>{
 const {raw}=intakeFixture();let calls=0;
 assert.throws(()=>submitPcJob(raw,{requiredStages:['proposal','test'],api:()=>{calls++;}}),/DEVELOPMENT_CAPABILITY_UNSUPPORTED/);
 assert.equal(calls,0);
});
test('validated proposal never implies applied or tested',()=>{
 assert.deepEqual(describeDevelopmentResultStages({status:'RESULT_VALID'}),{proposal:'VALIDATED',apply:'NOT_EXECUTED',test:'NOT_EXECUTED',commitOrPr:'NOT_EXECUTED',deployment:'NOT_EXECUTED',proposalOnly:true});
 assert.equal(describeDevelopmentResultStages({status:'RESULT_INVALID'}).proposal,'UNVERIFIED');
});

test('SDK 0.2.2 binds Ollama response timeout through its provider gateway',async()=>{
 const input=fixture('const value = 1;',[{oldText:'value = 1',newText:'value = 2'}]);
 const captured={};
 const model={kind:'prebuilt-ollama-model'};
 class FakeAgent {
  constructor(config){captured.agent=config;}
  async run(){return {status:'invalid-fixture-result'};}
 }
 const result=await runClineSdkDevelopment(input,{
  loadSdk:async()=>({
   Agent:FakeAgent,
   createGateway:config=>{
    captured.gateway=config;
    return {createAgentModel:selection=>{
     captured.selection=selection;
     return model;
    }};
   }
  }),
  now:()=>0
 });
 assert.equal(result.code,'SDK_RESULT_MISMATCH');
 assert.equal(captured.gateway.providerConfigs.length,1);
 assert.equal(captured.gateway.providerConfigs[0].providerId,'ollama');
 assert.equal(captured.gateway.providerConfigs[0].modelId,'qwen3:8b');
 assert.equal(captured.gateway.providerConfigs[0].baseUrl,'http://127.0.0.1:11434');
 assert.equal(captured.gateway.providerConfigs[0].timeoutMs,caps.apiTimeoutMs);
 assert.equal(captured.selection.providerId,'ollama');
 assert.equal(captured.selection.modelId,'qwen3:8b');
 assert.equal(captured.agent.model,model);
 assert.equal(captured.agent.apiTimeoutMs,caps.apiTimeoutMs);
 assert.equal(Object.hasOwn(captured.agent,'providerConfig'),false);
 assert.equal(captured.agent.maxIterations,caps.maxIterations);
 assert.deepEqual(captured.agent.tools,[]);
});

 
test('missing Gateway constructor maps to existing installed diagnostic allowlist',async()=>{
 const input=fixture('const value = 1;',[{oldText:'value = 1',newText:'value = 2'}]);
 class FakeAgent { async run(){return {status:'invalid-fixture-result'};} }
 const result=await runClineSdkDevelopment(input,{
  loadSdk:async()=>({Agent:FakeAgent}),
  now:()=>0
 });
 assert.equal(result.code,'SDK_LOAD_FAILED');
});
 
test('missing Gateway model maps to existing installed diagnostic allowlist',async()=>{
 const input=fixture('const value = 1;',[{oldText:'value = 1',newText:'value = 2'}]);
 class FakeAgent { async run(){return {status:'invalid-fixture-result'};} }
 const result=await runClineSdkDevelopment(input,{
  loadSdk:async()=>({
   Agent:FakeAgent,
   createGateway:()=>({createAgentModel:()=>null})
  }),
  now:()=>0
 });
 assert.equal(result.code,'SDK_AGENT_CONSTRUCTION_FAILED');
});
