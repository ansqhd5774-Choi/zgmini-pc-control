import {execFileSync} from 'node:child_process';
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



import {
 recoverDevelopmentDelivery,
 recoverInstalledDevelopmentDelivery
} from '../controller/cline-development-delivery-recovery.mjs';

import {
 publicPcReportProjection
} from '../controller/common.mjs';

import {
 deployableControllerTreePaths
} from '../tools/maintenance-contract.mjs';

async function deliveryFixture(fn){
 await isolated(async temp=>{
  const root=fs.realpathSync.native(temp);
  const p=await prepared();

  const requestId=p.input.request.requestId;
  const sourceSha=p.input.request.sourceSha;
  const jobId='run-6568001-1-seat-1';

  const workspace=path.join(root,'jobs',jobId);
  const ledger=path.join(root,'ledger');

  fs.mkdirSync(workspace,{recursive:true});
  fs.mkdirSync(ledger);

  const proposal=storeDevelopmentProposal(
   workspace,p.input,p.result
  );

  assert.equal(proposal.status,'PROPOSAL_STORED');

  const artifact=path.join(
   workspace,proposal.fileName
  );

  const bytes=fs.readFileSync(artifact);

  assert.equal(hash(bytes),proposal.sha256);
  assert.equal(bytes.length,proposal.bytes);

  const report={
   schema:'ZGMINI_PC_RESULT_V1',
   jobId,
   requestId,
   operation:'cline-development-proposal',
   sourceRepository:'ansqhd5774-Choi/zgmini',
   requestedSourceSha:sourceSha,
   actualExecutionSha:sourceSha,
   status:'PASS',
   code:'DEV_PROPOSAL_LOCAL_VERIFIED',
   protectedStateUnchanged:true,
   operationalWrites:0,
   providerCalls:null,
   modelInferenceCalls:null,
   seat:1,
   result:{
    status:'PASS',
    code:'DEV_PROPOSAL_LOCAL_VERIFIED',
    proposalOnly:true,
    proposal
   }
  };

  const ledgerFile=path.join(
   ledger,requestId+'.json'
  );

  function save(){
   fs.writeFileSync(
    ledgerFile,JSON.stringify({report})
   );
  }

  save();

  const state={
   calls:0,
   puts:0,
   remote:null,
   timeout:false,
   denied:false
  };

  const repository='repos/ansqhd5774-Choi/zgmini-private-results';

  const endpoint=repository+
   '/contents/cline-development/'+requestId+
   '/'+sourceSha+'/'+proposal.sha256+'.json';

  async function api(route,options={}){
   state.calls++;

   if(state.denied)
    throw Error('AUTH_UNAVAILABLE');

   if(route===repository){
    return {
     id:1483026037,
     owner:{id:327938088},
     full_name:'ansqhd5774-Choi/zgmini-private-results',
     private:true,
     visibility:'private',
     permissions:{push:true}
    };
   }

   assert.equal(route,endpoint);

   if(options.method==='PUT'){
    state.puts++;

    assert.equal(options.body.sha,undefined);

    state.remote=Buffer.from(
     options.body.content,'base64'
    );

    if(state.timeout){
     state.timeout=false;
     throw Error('AMBIGUOUS_COMMIT');
    }

    return {};
   }

   if(!state.remote)
    throw Object.assign(Error('missing'),{
     status:404
    });

   return {
    type:'file',
    size:state.remote.length,
    sha:createHash('sha1')
     .update(Buffer.from(
      'blob '+state.remote.length+'\0'
     ))
     .update(state.remote).digest('hex')
   };
  }

  const recover=()=>recoverDevelopmentDelivery({
   root,requestId,api
  });

  await fn({
   root,report,save,state,recover,
   workspace,artifact,bytes,proposal,
   ledgerFile,requestId,sourceSha
  });
 });
}

test('01 actual validated proposal reaches private transport',async()=>{
 await deliveryFixture(async f=>{
  const result=await f.recover();

  assert.equal(result.status,'DELIVERED');
  assert.equal(result.sha256,f.proposal.sha256);
  assert.equal(result.bytes,f.bytes.length);
  assert.deepEqual(f.state.remote,f.bytes);
  assert.equal(f.state.puts,1);
 });
});

test('02 delivery preserves original execution and artifact',async()=>{
 await deliveryFixture(async f=>{
  const before=fs.readFileSync(f.ledgerFile);

  assert.equal(
   (await f.recover()).status,'DELIVERED'
  );

  assert.deepEqual(
   fs.readFileSync(f.ledgerFile),before
  );

  assert.deepEqual(
   fs.readFileSync(f.artifact),f.bytes
  );
 });
});

test('03 duplicate delivery never uploads twice',async()=>{
 await deliveryFixture(async f=>{
  assert.equal(
   (await f.recover()).status,'DELIVERED'
  );

  assert.equal(
   (await f.recover()).status,'DELIVERED'
  );

  assert.equal(f.state.puts,1);
 });
});

test('04 ambiguous upload recovers original proposal',async()=>{
 await deliveryFixture(async f=>{
  f.state.timeout=true;

  assert.equal(
   (await f.recover()).status,'PENDING'
  );

  assert.equal(
   (await f.recover()).status,'DELIVERED'
  );

  assert.equal(f.state.puts,1);
  assert.deepEqual(f.state.remote,f.bytes);
 });
});

test('05 authentication outage preserves successful execution',async()=>{
 await deliveryFixture(async f=>{
  const before=fs.readFileSync(f.ledgerFile);

  f.state.denied=true;

  assert.equal(
   (await f.recover()).status,'PENDING'
  );

  assert.equal(f.state.puts,0);

  assert.deepEqual(
   fs.readFileSync(f.ledgerFile),before
  );

  f.state.denied=false;

  assert.equal(
   (await f.recover()).status,'DELIVERED'
  );

  assert.equal(f.state.puts,1);
 });
});

test('06 public projection never contains proposal source',async()=>{
 await deliveryFixture(async f=>{
  const result=await f.recover();

  assert.equal(result.status,'DELIVERED');

  const publicReport=publicPcReportProjection(
   f.report
  );

  const text=JSON.stringify(publicReport);

  assert.equal(publicReport.status,'PASS');

  assert.doesNotMatch(
   text,/export const value=2/
  );

  assert.doesNotMatch(
   text,/Change synthetic value from 1 to 2/
  );

  assert.doesNotMatch(
   text,/ZGMINI_CLINE_STORED_PROPOSAL_V1/
  );
 });
});

test('07 tampered actual proposal cannot be transferred',async()=>{
 await deliveryFixture(async f=>{
  fs.appendFileSync(f.artifact,'tampered');

  assert.equal(
   (await f.recover()).status,'PENDING'
  );

  assert.equal(f.state.puts,0);
 });
});

test('08 new delivery modules belong to installable controller tree',()=>{
 const files=[
  'controller/upload.mjs',
  'controller/cline-development-private-delivery.mjs',
  'controller/cline-development-delivery-recovery.mjs'
 ];

 const git=process.platform==='win32'
  ?'C:/Program Files/Git/cmd/git.exe':'git';

 const tree=[...new Set(execFileSync(
  git,
  ['ls-files','--cached','--others','--exclude-standard',
   '--','controller','config'],
  {
   cwd:new URL('../',import.meta.url),
   encoding:'utf8'
  }
 ).trim().split(/\r?\n/))].sort();

 const deployed=deployableControllerTreePaths(tree);

 for(const file of files)
  assert.ok(deployed.includes(file),file);
});

test('09 private delivery follows verified public publication',()=>{
 const source=fs.readFileSync(
  new URL('../controller/upload.mjs',import.meta.url),
  'utf8'
 );

 const publish=source.indexOf(
  'const published=await uploadVerifiedReportPairAtomic('
 );

 const confirm=source.indexOf(
  'await confirmPostedReportComment('
 );

 const delivery=source.indexOf(
  'developmentDelivery=await recoverInstalledDevelopmentDelivery('
 );

 const cleanup=source.indexOf(
  'const cleanup=cleanupVerifiedJobTemps('
 );

 assert.ok(publish>=0);
 assert.ok(confirm>publish);
 assert.ok(delivery>confirm);
 assert.ok(cleanup>delivery);

 assert.match(
  source,
  /report\.operation==='cline-development-proposal'&&report\.status==='PASS'/
 );

 assert.match(
  source,
  /DEV_PRIVATE_DELIVERY_PENDING/
 );
});


test('10 verified delivery persists exact durable receipt',async()=>{
 await deliveryFixture(async f=>{
  const result=await f.recover();

  assert.equal(result.status,'DELIVERED');
  assert.equal(result.receiptPersisted,true);

  const file=path.join(
   f.workspace,'CLINE_DELIVERY.json'
  );

  const before=fs.readFileSync(file);
  const receipt=JSON.parse(before);

  assert.equal(
   receipt.schema,
   'ZGMINI_CLINE_DELIVERY_RECEIPT_V1'
  );

  assert.equal(receipt.sha256,f.proposal.sha256);
  assert.equal(receipt.requestId,f.requestId);
  assert.equal(receipt.sourceSha,f.sourceSha);
  assert.equal(receipt.bytes,f.bytes.length);

  assert.equal(
   receipt.repository,
   'ansqhd5774-Choi/zgmini-private-results'
  );

  assert.doesNotMatch(
   before.toString('utf8'),
   /export const value=2/
  );

  const repeated=await f.recover();

  assert.equal(repeated.receiptPersisted,true);
  assert.equal(f.state.puts,1);
  assert.deepEqual(fs.readFileSync(file),before);
 });
});

test('11 pending delivery creates no completion receipt',async()=>{
 await deliveryFixture(async f=>{
  f.state.denied=true;

  assert.equal(
   (await f.recover()).status,'PENDING'
  );

  const file=path.join(
   f.workspace,'CLINE_DELIVERY.json'
  );

  assert.equal(fs.existsSync(file),false);

  f.state.denied=false;

  const recovered=await f.recover();

  assert.equal(recovered.status,'DELIVERED');
  assert.equal(recovered.receiptPersisted,true);
  assert.equal(fs.existsSync(file),true);
  assert.equal(f.state.puts,1);
 });
});

test('12 conflicting receipt is preserved without false certification',async()=>{
 await deliveryFixture(async f=>{
  const file=path.join(
   f.workspace,'CLINE_DELIVERY.json'
  );

  const existing=Buffer.from(
   '{"status":"CONFLICT"}\n'
  );

  fs.writeFileSync(file,existing);

  const result=await f.recover();

  assert.equal(result.status,'DELIVERED');
  assert.equal(result.receiptPersisted,false);

  assert.equal(
   result.receiptCode,
   'DEV_DELIVERY_RECEIPT_PENDING'
  );

  assert.deepEqual(
   fs.readFileSync(file),existing
  );

  assert.deepEqual(
   fs.readFileSync(f.artifact),f.bytes
  );

  assert.equal(f.state.puts,1);
 });
});

test('13 ambiguous upload cannot certify delivery prematurely',async()=>{
 await deliveryFixture(async f=>{
  f.state.timeout=true;

  const file=path.join(
   f.workspace,'CLINE_DELIVERY.json'
  );

  assert.equal(
   (await f.recover()).status,'PENDING'
  );

  assert.equal(fs.existsSync(file),false);

  const result=await f.recover();

  assert.equal(result.status,'DELIVERED');
  assert.equal(result.receiptPersisted,true);
  assert.equal(f.state.puts,1);
 });
});