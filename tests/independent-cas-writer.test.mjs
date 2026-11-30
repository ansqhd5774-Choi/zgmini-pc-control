import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {writerScope,observeIndependentWriter,validWriterObservation,projectWriterObservation} from '../tools/independent-cas-writer-observation.mjs';
import {validateRequest} from '../tools/independent-cas-contract.mjs';
import {makeIndependentCasReceipt} from '../tools/independent-cas-watchdog-adapter.mjs';
import {processIndependentCasReadOnly} from '../tools/independent-cas-readonly-dispatch.mjs';
import {observeWriterWithCas,publishIndependentWriterReceipt} from '../tools/independent-cas-watchdog-runtime.mjs';
import {validateTenModuleUpgradePreimage,priorWriterCasFiles,validateInstallApproval,installSourceFiles} from '../tools/independent-cas-install.mjs';
import {createHash} from 'node:crypto';
const request={schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'writer-install-preimage-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:'a'.repeat(64)};
const raw=()=>({status:'PASS',operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,sourceHead:'b'.repeat(40),approvedConfigSource:'b'.repeat(40),checkpointSource:'b'.repeat(40),sourceIdentityConsistent:true,coreTaskSourceLinked:true,r6Config:{configSha256:'c'.repeat(64)},scopedPreimage:{files:writerScope.files.map(f=>({...f,state:'PRESENT',sha256:'d'.repeat(64),trackedDirty:false}))}});
const observed=()=>observeIndependentWriter({queryTask:()=>Buffer.from('<Task>fixed</Task>'),inspect:()=>raw()});
test('Writer request admits only the fixed four-field A contract',()=>{
 const identity={ownerVerified:true,repositoryVerified:true};assert.equal(validateRequest(request,identity),true);
 for(const patch of [{path:'C:/secret'},{command:'run'},{operation:'writer-install'},{operation:'writer-run'}])assert.equal(validateRequest({...request,...patch},identity),false);
});
test('reused read-only snapshot bytes match existing reviewed Controller modules',()=>{
 for(const name of ['writer-install-preimage-readonly.mjs','pc-source-readonly.mjs','fixed-readonly-bytes.mjs','preimage-manifest-contract.mjs']){
  const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8').replaceAll('\r\n','\n');
  assert.equal(read('tools/independent-writer/'+name),read('controller/'+name));
 }
});
test('Writer observer passes fixed root/task and only approved four files',()=>{
 let captured;const r=observeIndependentWriter({queryTask:()=>Buffer.from('<Task>fixed</Task>'),inspect:(root,opts)=>{captured={root,opts};return raw();}});
 assert.equal(captured.root,'E:/ZGmini/data');assert.equal(captured.opts.approvedPreimageScope,writerScope);assert.equal(writerScope.files.length,4);
 assert.equal(r.status,'PASS');assert.equal(r.executionAuthorized,false);assert.equal(r.observation.installationAuthorized,false);assert.equal(validWriterObservation(r.observation),true);
});
test('projection excludes absolute paths, secrets, config body and raw Task XML',()=>{
 const r=raw();r.sourceRootAbsolute='C:/SECRET';r.token='SECRET';r.r6Config.body='SECRET';r.scopedPreimage.files[0].secret='SECRET';
 const p=projectWriterObservation(r,Buffer.from('<Task>private</Task>'));const text=JSON.stringify(p);
 assert.equal(text.includes('SECRET'),false);assert.equal(text.includes('<Task>'),false);assert.equal(text.includes('scripts/'),false);
 for(const mutate of [o=>o.token='SECRET',o=>o.source.path='SECRET',o=>o.files[0].body='SECRET',o=>o.installationAuthorized=true]){const copy=structuredClone(p);mutate(copy);assert.equal(validWriterObservation(copy),false);}
});
test('file absence is observed honestly; unknown files and task failures never PASS',()=>{
 const r=raw();Object.assign(r.scopedPreimage.files[0],{state:'ABSENT',sha256:null});
 assert.equal(observeIndependentWriter({queryTask:()=>Buffer.from('<Task>fixed</Task>'),inspect:()=>r}).status,'PASS');
 r.scopedPreimage.files[0].state='UNREADABLE';assert.equal(observeIndependentWriter({queryTask:()=>Buffer.from('<Task>fixed</Task>'),inspect:()=>r}).status,'UNKNOWN');
 assert.equal(observeIndependentWriter({queryTask:()=>{throw Error('private');},inspect:()=>{throw Error('must not run');}}).status,'UNKNOWN');
});
test('only Writer terminal receipts can carry the strict projection',()=>{
 const input={request,issueNumber:1,status:'PASS',code:'WRITER_PREIMAGE_READONLY_OBSERVED',at:new Date().toISOString(),observation:observed().observation};
 assert.ok(makeIndependentCasReceipt(input));assert.equal(makeIndependentCasReceipt({...input,status:'RUNNING'}),null);
 assert.equal(makeIndependentCasReceipt({...input,request:{...request,operation:'controller-b-policy-readonly'}}),null);
});
test('automatic GitHub return posts only sanitized terminal data and reconciles upload without execution',()=>{
 const receipt=makeIndependentCasReceipt({request,issueNumber:42,status:'PASS',code:'WRITER_PREIMAGE_READONLY_OBSERVED',at:new Date().toISOString(),observation:observed().observation});let posted;
 const run=(_exe,args)=>{if(args.includes('POST')){posted=args;return JSON.stringify({id:100});}return '[[]]';};
 assert.equal(publishIndependentWriterReceipt({receipt},{run}),'POSTED');assert.ok(posted.find(x=>x.startsWith('body=')).includes('installationAuthorized'));
 const reconcile=(_exe,args)=>{assert.equal(args.includes('POST'),false);return JSON.stringify([[{user:{id:327938088},body:'<!-- zgmini-independent-writer:'+request.requestId+' -->'}]]);};
 assert.equal(publishIndependentWriterReceipt({receipt},{run:reconcile}),'EXISTING');
 assert.equal(publishIndependentWriterReceipt({receipt:{...receipt,token:'secret'}},{run:()=>{throw Error('must not call');}}),'NOT_APPLICABLE');
 assert.equal(publishIndependentWriterReceipt({receipt},{run:()=>{throw Error('network');}}),'UNVERIFIED');
});
test('Writer dispatch durably preserves projection and never reexecutes consumed request',async t=>{
 const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'writer-cas-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let calls=0;
 const input={repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false},issues:[{number:42,title:'pc-independent-cas-readonly',state:'open',user:{id:327938088,login:'ansqhd5774-Choi'},body:JSON.stringify(request)}],readerVerified:true,receiptDirectory:dir,at:new Date().toISOString(),observe:()=>{calls++;return observed();}};
 const first=await processIndependentCasReadOnly(input);assert.equal(first.status,'PASS');assert.equal(validWriterObservation(first.receipt.observation),true);
 assert.equal((await processIndependentCasReadOnly(input)).status,'EXISTING');assert.equal(calls,1);
});
test('CAS runs before and after Writer; failed pre-CAS prevents Writer invocation',async()=>{
 let writes=0,checks=0;const good=async()=>({status:'PASS'});const read=()=>{writes++;return observed();};
 assert.equal((await observeWriterWithCas({request,observeCas:()=>({status:'UNKNOWN'}),observeWriter:read})).status,'UNKNOWN');assert.equal(writes,0);
 assert.equal((await observeWriterWithCas({request,observeCas:()=>++checks===1?{status:'PASS'}:{status:'UNKNOWN'},observeWriter:read})).status,'UNKNOWN');
 assert.equal((await observeWriterWithCas({request,observeCas:good,observeWriter:read})).status,'PASS');
});
test('11-module upgrade binds every prior hash and rejects collisions',()=>{
 const files=priorWriterCasFiles.map(path=>({path,sha256:'a'.repeat(64)})),bundle={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files};
 const installed={independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest:bundle,bundleManifestSha256:createHash('sha256').update(JSON.stringify(bundle)).digest('hex'),receiptPathAclSha256:'b'.repeat(64)}};
 const actual=Object.fromEntries(files.map(f=>[f.path,f.sha256]));assert.equal(priorWriterCasFiles.length,11);assert.equal(validateTenModuleUpgradePreimage(installed,actual,false,true),true);
 assert.equal(validateTenModuleUpgradePreimage(installed,actual,true,true),false);const bad={...actual,[files[0].path]:'c'.repeat(64)};assert.equal(validateTenModuleUpgradePreimage(installed,bad,false,true),false);
 const approval={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_V1',approved:true,scope:'OPERATOR_WATCHDOG_CAS_READONLY_WITH_ONE_GUARDIAN_ROTATION',mode:'UPGRADE_11_TO_16_WRITER_A',sourceSha:'a'.repeat(40),requestId:request.requestId,preimageManifestSha256:'a'.repeat(64),preimageSourceSha256:'a'.repeat(64),receiptPathAclSha256:'a'.repeat(64),preimageBundleManifestSha256:'a'.repeat(64),preimageBundleFiles:actual,files:Object.fromEntries(installSourceFiles.map(p=>[p,'b'.repeat(64)]))};assert.ok(validateInstallApproval(approval));delete approval.preimageBundleFiles[files[0].path];assert.throws(()=>validateInstallApproval(approval));
});
