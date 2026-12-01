import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {writerScope,observeIndependentWriter,validWriterObservation,projectWriterObservation,observeIndependentWriterBundleRefresh,validWriterBundleRefreshObservation,formatWriterBundleRefreshReceipt} from '../tools/independent-cas-writer-observation.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {validateRequest} from '../tools/independent-cas-contract.mjs';
import {makeIndependentCasReceipt,classifyIndependentCasReceipt} from '../tools/independent-cas-watchdog-adapter.mjs';
import {processIndependentCasReadOnly} from '../tools/independent-cas-readonly-dispatch.mjs';
import {observeWriterWithCas,observeWriterBundleRefreshWithCas,publishIndependentWriterReceipt} from '../tools/independent-cas-watchdog-runtime.mjs';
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
test('automatic GitHub return posts only sanitized terminal data and reconciles upload without execution',async()=>{
 const receipt=makeIndependentCasReceipt({request,issueNumber:42,status:'PASS',code:'WRITER_PREIMAGE_READONLY_OBSERVED',at:new Date().toISOString(),observation:observed().observation});let posted;
 const run=(_exe,args)=>{if(args.includes('POST')){posted=args;return JSON.stringify({id:100});}return '[[]]';};
 assert.equal(await publishIndependentWriterReceipt({receipt},{run}),'POSTED');assert.ok(posted.find(x=>x.startsWith('body=')).includes('installationAuthorized'));
 const reconcile=(_exe,args)=>{assert.equal(args.includes('POST'),false);return JSON.stringify([[{user:{id:327938088},body:'<!-- zgmini-independent-writer:'+request.requestId+' -->'}]]);};
 assert.equal(await publishIndependentWriterReceipt({receipt},{run:reconcile}),'EXISTING');
 assert.equal(await publishIndependentWriterReceipt({receipt:{...receipt,token:'secret'}},{run:()=>{throw Error('must not call');}}),'NOT_APPLICABLE');
 assert.equal(await publishIndependentWriterReceipt({receipt},{run:()=>{throw Error('network');}}),'UNVERIFIED');
});
test('Writer dispatch durably preserves projection and never reexecutes consumed request',async t=>{
 const dir=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'writer-cas-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let calls=0;
 const input={repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false},issues:[{number:42,title:'pc-independent-cas-readonly',state:'open',user:{id:327938088,login:'ansqhd5774-Choi'},body:JSON.stringify(request)}],readerVerified:true,receiptDirectory:dir,at:new Date().toISOString(),observe:()=>{calls++;return observed();}};
 const first=await processIndependentCasReadOnly(input);assert.equal(first.status,'PASS');assert.equal(validWriterObservation(first.receipt.observation),true);
 const replay=await processIndependentCasReadOnly(input);
 assert.equal(replay.status,'PASS');assert.equal(replay.replayed,true);
 assert.deepEqual(replay.receipt,first.receipt);assert.equal(calls,1);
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

function makeRefreshFixture(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'writer-refresh-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const moduleBytes=independentCasFiles.map((p,i)=>Buffer.from('module-'+i+'-'+p));
 const files=independentCasFiles.map((p,i)=>({path:p,sha256:createHash('sha256').update(moduleBytes[i]).digest('hex')}));
 const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files};
 const bundleManifestSha256=createHash('sha256').update(JSON.stringify(bundleManifest)).digest('hex');
 const watchdogBytes=Buffer.from('pinned-runner-watchdog-source');
 const aclSha='c'.repeat(64);
 const policy={schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',
  enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,
  bundleManifest,bundleManifestSha256,receiptPathAclSha256:aclSha};
 const installed={schema:'ZGMINI_RUNNER_WATCHDOG_INSTALL_V1',scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',
  approvedTargetSourceSha:'d'.repeat(40),sha256:createHash('sha256').update(watchdogBytes).digest('hex'),independentCasPolicy:policy};
 const installBytes=Buffer.from(JSON.stringify(installed));
 const watchdogRoot=path.join(root,'pc-watchdog');
 fs.mkdirSync(watchdogRoot,{recursive:true});
 fs.writeFileSync(path.join(watchdogRoot,'INSTALL.json'),installBytes);
 fs.writeFileSync(path.join(watchdogRoot,'runner-watchdog.mjs'),watchdogBytes);
 for(let i=0;i<independentCasFiles.length;i++){
  const p=path.join(root,independentCasFiles[i]);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,moduleBytes[i]);
 }
 return {root,watchdogRoot,policy,aclSha,installed,installBytes,watchdogBytes,moduleBytes,
  readAcl:()=>({status:'OBSERVED',sha256:aclSha})};
}
test('independent bundle refresh observes the exact installed module preimage without writes',t=>{
 const f=makeRefreshFixture(t),before=fs.readdirSync(f.root,{recursive:true}).sort();
 const r=observeIndependentWriterBundleRefresh({root:f.root,watchdogRoot:f.watchdogRoot,policy:f.policy,readAcl:f.readAcl});
 assert.equal(r.status,'PASS');assert.equal(r.executionAuthorized,false);
 assert.equal(validWriterBundleRefreshObservation(r.observation),true);
 assert.equal(r.observation.moduleHashes.length,independentCasFiles.length);
 assert.equal(r.observation.installManifestSha256,createHash('sha256').update(f.installBytes).digest('hex'));
 assert.equal(r.observation.watchdogSourceSha256,createHash('sha256').update(f.watchdogBytes).digest('hex'));
 assert.deepEqual(fs.readdirSync(f.root,{recursive:true}).sort(),before);
});
test('bundle refresh fails closed on module drift, install drift, watchdog drift, or ACL mismatch',t=>{
 const f=makeRefreshFixture(t);
 const target=path.join(f.root,independentCasFiles[4]);fs.writeFileSync(target,'drifted');
 assert.equal(observeIndependentWriterBundleRefresh({root:f.root,watchdogRoot:f.watchdogRoot,policy:f.policy,readAcl:f.readAcl}).status,'UNKNOWN');
 const g=makeRefreshFixture(t);fs.appendFileSync(path.join(g.watchdogRoot,'INSTALL.json'),'not-json');
 assert.equal(observeIndependentWriterBundleRefresh({root:g.root,watchdogRoot:g.watchdogRoot,policy:g.policy,readAcl:g.readAcl}).status,'UNKNOWN');
 const h=makeRefreshFixture(t);fs.appendFileSync(path.join(h.watchdogRoot,'runner-watchdog.mjs'),' ');
 assert.equal(observeIndependentWriterBundleRefresh({root:h.root,watchdogRoot:h.watchdogRoot,policy:h.policy,readAcl:h.readAcl}).status,'UNKNOWN');
 const k=makeRefreshFixture(t);assert.equal(observeIndependentWriterBundleRefresh({root:k.root,watchdogRoot:k.watchdogRoot,policy:k.policy,readAcl:()=>({status:'OBSERVED',sha256:'d'.repeat(64)})}).status,'UNKNOWN');
});
test('refresh receipt is strict, sanitized and never carries installation authorization',t=>{
 const f=makeRefreshFixture(t),observedRefresh=observeIndependentWriterBundleRefresh({root:f.root,watchdogRoot:f.watchdogRoot,policy:f.policy,readAcl:f.readAcl});
 const refreshRequest={...request,operation:'writer-bundle-refresh-preimage-readonly'};
 const receipt=makeIndependentCasReceipt({request:refreshRequest,issueNumber:84,status:'PASS',
  code:'WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED',at:new Date().toISOString(),observation:observedRefresh.observation});
 assert.ok(receipt);const body=formatWriterBundleRefreshReceipt(receipt);assert.ok(body);
 assert.ok(body.includes('<!-- zgmini-independent-writer-refresh:'));
 assert.ok(body.includes('WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED'));
 assert.equal(body.includes(f.root),false);assert.equal(body.includes('installationAuthorized\\": true'),false);
 assert.equal(formatWriterBundleRefreshReceipt({...receipt,command:'evil'}),null);
 const bad=structuredClone(receipt);bad.observation.moduleHashes[0].path='../escape';assert.equal(formatWriterBundleRefreshReceipt(bad),null);
});
test('bundle refresh uses independent pre- and post-CAS and blocks on either drift',async()=>{
 const f=makeRefreshFixture({after:fn=>fn()});let calls=0;
 const ok=async()=>({status:'PASS'});
 const out=await observeWriterBundleRefreshWithCas({request:{...request,operation:'writer-bundle-refresh-preimage-readonly'},
  policy:f.policy,readAcl:f.readAcl,observeCas:async()=>{calls++;return {status:'PASS'};},
  observeBundle:()=>observeIndependentWriterBundleRefresh({root:f.root,watchdogRoot:f.watchdogRoot,policy:f.policy,readAcl:f.readAcl})});
 assert.equal(out.status,'PASS');assert.equal(calls,2);
 let writes=0,checks=0;
 const blocked=await observeWriterBundleRefreshWithCas({request,policy:f.policy,readAcl:f.readAcl,
  observeCas:async()=>++checks===1?{status:'PASS'}:{status:'UNKNOWN'},
  observeBundle:()=>{writes++;return out;}});
 assert.equal(blocked.status,'UNKNOWN');assert.equal(writes,1);
});

test('refresh receipt auto publication uses a separate idempotency marker and never reruns',async t=>{
 const f=makeRefreshFixture(t),obs=observeIndependentWriterBundleRefresh({root:f.root,watchdogRoot:f.watchdogRoot,policy:f.policy,readAcl:f.readAcl});
 const req={...request,operation:'writer-bundle-refresh-preimage-readonly'};
 const receipt=makeIndependentCasReceipt({request:req,issueNumber:91,status:'PASS',
  code:'WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED',at:new Date().toISOString(),observation:obs.observation});
 let posted;
 const run=(_exe,args)=>{if(args.includes('POST')){posted=args;return JSON.stringify({id:901});}return '[[]]';};
 assert.equal(await publishIndependentWriterReceipt({receipt},{run}),'POSTED');
 const body=posted.find(x=>x.startsWith('body='));
 assert.ok(body.includes('zgmini-independent-writer-refresh:'+req.requestId));
 const existing=(_exe,args)=>JSON.stringify([[{user:{id:327938088},body:'<!-- zgmini-independent-writer-refresh:'+req.requestId+' -->'}]]);
 assert.equal(await publishIndependentWriterReceipt({receipt},{run:existing}),'EXISTING');
 assert.equal(await publishIndependentWriterReceipt({receipt:{...receipt,observation:{...receipt.observation,installationAuthorized:true}}},{run:()=>{throw Error('must not call');}}),'NOT_APPLICABLE');
});
test('refresh terminal receipt cannot be replayed under the Writer A operation',t=>{
 const f=makeRefreshFixture(t),obs=observeIndependentWriterBundleRefresh({root:f.root,watchdogRoot:f.watchdogRoot,policy:f.policy,readAcl:f.readAcl});
 const req={...request,operation:'writer-bundle-refresh-preimage-readonly'};
 const receipt=makeIndependentCasReceipt({request:req,issueNumber:92,status:'PASS',code:'WRITER_BUNDLE_REFRESH_PREIMAGE_OBSERVED',
  at:new Date().toISOString(),observation:obs.observation});
 const reused={...req,operation:'writer-install-preimage-readonly'};
 assert.equal(classifyIndependentCasReceipt({receipt,request:reused,issueNumber:92}).status,'BLOCKED');
});
