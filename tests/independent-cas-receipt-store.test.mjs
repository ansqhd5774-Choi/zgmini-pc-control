import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {claimIndependentCasReceipt,finalizeIndependentCasReceipt} from '../tools/independent-cas-receipt-store.mjs';
const request={requestId:'12345678-1234-4234-8234-123456789abc'};
function setup(t){const directory=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'receipt-'));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));return {directory,request,issueNumber:9,at:'2026-11-29T00:00:00.000Z'};}
test('exclusive durable claim succeeds once',t=>{const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');assert.equal(claimIndependentCasReceipt(x).status,'UNKNOWN');});
test('claim receipt cannot authorize execution',t=>{const x=setup(t);const r=claimIndependentCasReceipt(x);assert.equal(r.receipt.executionAuthorized,false);});
test('terminal receipt is immutable and separate',t=>{const x=setup(t);claimIndependentCasReceipt(x);assert.equal(finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'}).status,'FINALIZED');assert.equal(fs.existsSync(path.join(x.directory,x.request.requestId+'.json')),true);assert.equal(fs.existsSync(path.join(x.directory,x.request.requestId+'.result.json')),true);});
test('claim reconciles a terminal receipt without re-executing',t=>{const x=setup(t);claimIndependentCasReceipt(x);finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'});const recovered=claimIndependentCasReceipt(x);assert.equal(recovered.status,'EXISTING');assert.equal(recovered.receipt.status,'PASS');assert.equal(recovered.executionAuthorized,false);});
test('duplicate terminal finalize does not overwrite',t=>{const x=setup(t);claimIndependentCasReceipt(x);finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'});assert.equal(finalizeIndependentCasReceipt({...x,status:'BLOCKED',code:'OTHER_RESULT'}).status,'EXISTING');const stored=JSON.parse(fs.readFileSync(path.join(x.directory,x.request.requestId+'.result.json'),'utf8'));assert.equal(stored.status,'PASS');});
test('finalize rejects invalid terminal timestamp without creating a result file',t=>{
 const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 const result=finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED',at:'not-a-time'});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'RECEIPT_FINALIZE_INPUT_INVALID');
 assert.equal(fs.existsSync(path.join(x.directory,x.request.requestId+'.result.json')),false);
});
test('finalize rejects a mutated running claim code',t=>{
 const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 const file=path.join(x.directory,x.request.requestId+'.json');
 const receipt=JSON.parse(fs.readFileSync(file,'utf8'));receipt.code='FORGED_PASS';
 fs.writeFileSync(file,JSON.stringify(receipt)+'\n');
 const result=finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'RECEIPT_FINALIZE_IDENTITY_MISMATCH');
 assert.equal(fs.existsSync(path.join(x.directory,x.request.requestId+'.result.json')),false);
});
test('receipt reads reject hardlinked terminal files',t=>{
 const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 assert.equal(finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'}).status,'FINALIZED');
 const file=path.join(x.directory,x.request.requestId+'.result.json');
 fs.linkSync(file,path.join(x.directory,'terminal-alias.json'));
 const result=claimIndependentCasReceipt(x);
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'TERMINAL_RECEIPT_UNTRUSTED');
});
test('receipt read fails closed when bytes change during the read',t=>{
 const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 const file=path.join(x.directory,x.request.requestId+'.json');let changed=false;
 const io=new Proxy(fs,{get(target,key){
  if(key==='readFileSync')return (p,...args)=>{
   const bytes=fs.readFileSync(p,...args);
   if(p===file&&!changed){fs.appendFileSync(file,' ');changed=true;}
   return bytes;
  };
  return Reflect.get(target,key);
 }});
 const result=finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED',io});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'RECEIPT_FILE_UNTRUSTED');
 assert.equal(fs.existsSync(path.join(x.directory,x.request.requestId+'.result.json')),false);
});
test('duplicate claim reconciles a terminal result committed after the first check',t=>{
 const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 const file=path.join(x.directory,x.request.requestId+'.json');let finalized=false;
 const io=new Proxy(fs,{get(target,key){
  if(key==='openSync')return (p,...args)=>{
   if(p===file&&!finalized){
    finalized=true;
    assert.equal(finalizeIndependentCasReceipt({...x,status:'PASS',code:'READONLY_CAS_OBSERVED'}).status,'FINALIZED');
   }
   return fs.openSync(p,...args);
  };
  return Reflect.get(target,key);
 }});
 const result=claimIndependentCasReceipt({...x,io});
 assert.equal(result.status,'EXISTING');
 assert.equal(result.receipt.status,'PASS');
});
test('duplicate claim rejects a mutated running claim instead of returning it as valid',t=>{
 const x=setup(t);assert.equal(claimIndependentCasReceipt(x).status,'CLAIMED');
 const file=path.join(x.directory,x.request.requestId+'.json');
 const receipt=JSON.parse(fs.readFileSync(file,'utf8'));receipt.code='FORGED_PASS';
 fs.writeFileSync(file,JSON.stringify(receipt)+'\n');
 const result=claimIndependentCasReceipt(x);
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'RUNNING_RECEIPT_INVALID');
});
test('symlink receipt directory rejected',t=>{const x=setup(t);const target=x.directory+'-target';fs.mkdirSync(target);t.after(()=>fs.rmSync(target,{recursive:true,force:true}));const link=x.directory+'-link';fs.symlinkSync(target,link,'dir');t.after(()=>fs.rmSync(link,{recursive:true,force:true}));assert.equal(claimIndependentCasReceipt({...x,directory:link}).status,'UNKNOWN');});

function nestedTrustedFixture(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'cas-trusted-root-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const parent=path.join(root,'automation'),directory=path.join(parent,'pc-watchdog','receipts');
 fs.mkdirSync(directory,{recursive:true});
 return {root,parent,directory,request,issueNumber:9,at:'2026-11-29T00:00:00.000Z'};
}
function swapTrustedAncestor(x,t){
 const saved=x.parent+'-saved',outside=x.root+'-outside';
 fs.renameSync(x.parent,saved);fs.mkdirSync(outside);
 t.after(()=>fs.rmSync(saved,{recursive:true,force:true}));
 t.after(()=>fs.rmSync(outside,{recursive:true,force:true}));
 fs.symlinkSync(outside,x.parent,process.platform==='win32'?'junction':'dir');
}
test('claim revalidates every trusted-root ancestor immediately before receipt creation',t=>{
 const x=nestedTrustedFixture(t);swapTrustedAncestor(x,t);
 const out=claimIndependentCasReceipt({...x,trustedRoot:x.root});
 assert.equal(out.status,'UNKNOWN');
 assert.deepEqual(fs.readdirSync(x.root),['automation','automation-saved']);
 assert.deepEqual(fs.readdirSync(x.root+'-outside'),[]);
});
test('finalize revalidates every trusted-root ancestor before terminal receipt creation',t=>{
 const x=nestedTrustedFixture(t);
 assert.equal(claimIndependentCasReceipt({...x,trustedRoot:x.root}).status,'CLAIMED');
 swapTrustedAncestor(x,t);
 const out=finalizeIndependentCasReceipt({...x,trustedRoot:x.root,status:'PASS',code:'READONLY_CAS_OBSERVED'});
 assert.equal(out.status,'UNKNOWN');
 assert.deepEqual(fs.readdirSync(x.root+'-outside'),[]);
});

test('Controller B detailed observation survives durable terminal receipt readback',t=>{
 const x=setup(t);const bRequest={...x.request,operation:'controller-b-policy-readonly'};
 assert.equal(claimIndependentCasReceipt({...x,request:bRequest}).status,'CLAIMED');
 const observation={
  schema:'ZGMINI_INDEPENDENT_CONTROLLER_B_OBSERVATION_V1',status:'OBSERVED',
  code:'CONTROLLER_B_POLICY_BYTES_OBSERVED',manifestSha256:'a'.repeat(64),
  installedSourceSha:'b'.repeat(40),policySchema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',
  workflowId:430972394,workflowBlobSha:'d56e7feeeadeb96b5229c324fb6cdb2cbd92e052',
  workflowReferenceState:'RETIRED_REFERENCE_ONLY',matchingRuntimeFiles:7,executionAuthorized:false,operationalWrites:0
 };
 const result=finalizeIndependentCasReceipt({...x,request:bRequest,status:'UNKNOWN',
  code:'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED',observation});
 assert.equal(result.status,'FINALIZED');
 const stored=JSON.parse(fs.readFileSync(path.join(x.directory,x.request.requestId+'.result.json'),'utf8'));
 assert.deepEqual(stored.observation,observation);
 assert.equal(stored.executionAuthorized,false);
  assert.equal(stored.status,'UNKNOWN');assert.equal(stored.code,'CONTROLLER_B_WORKFLOW_REFERENCE_RETIRED');
});
