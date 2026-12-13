import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';
import {independentControllerPolicy,independentControllerEnabled,independentExecutionRoute,executeIndependentJob,pollIndependentController,independentRuntimeManifestPinSchema,validIndependentRuntimeManifestPins,verifyIndependentRuntimeManifest,projectIndependentDiagnostic,projectCurrentDataAlerts} from '../tools/independent-cas-watchdog-runtime.mjs';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {publishIndependentCoreSourceResultPair} from '../tools/independent-cas-watchdog-runtime.mjs';
import {canReuseTerminalIndependentIssue} from '../tools/independent-cas-watchdog-runtime.mjs';
import {renderBoundedReport} from '../controller/report-upload-verified.mjs';
import {independentPublicReceipt,projectIndependentMaintenanceDiagnostics} from '../tools/independent-cas-watchdog-runtime.mjs';

test('Writer failures expose code, stage, dependency and original result links without raw secrets',()=>{
 const diagnostic={sourceKind:'APPROVED_AFTER',sourcePath:'worker/market-operational-refresh.mjs',dependencyPath:'worker/market-retired-breadth-domain.mjs',reason:'NOT_FOUND'};
 const maintenanceDiagnostics={lastPass:'REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED',firstFail:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',importDiagnostics:{code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic},error:'SECRET_TOKEN',config:{token:'SECRET_TOKEN'}};
 const body=independentPublicReceipt({issueNumber:6545,grade:'B',status:'BLOCKED',code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',maintenanceRequestId:'21680000-2026-4910-8000-000000000003',maintenanceDiagnostics});
 assert.match(body,/code=WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP/);
 assert.match(body,/REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED/);
 assert.match(body,/worker\/market-retired-breadth-domain.mjs/);
 assert.match(body,/maintenance-21680000-2026-4910-8000-000000000003.json/);
 assert.doesNotMatch(body,/RESULT_REDACTED|SECRET_TOKEN/);
 for(const code of ['WRITER_B_FUTURE_CONTRACT_STOP','INDEPENDENT_MAINTENANCE_PENDING','WRITER_NATIVE_CORE_REGISTERED'])
  assert.match(independentPublicReceipt({issueNumber:1,grade:'B',status:'BLOCKED',code}),new RegExp('code='+code));
 for(const bad of ['C:/Users/private.json','worker/../../private.json','worker/secret\nTOKEN'])
  assert.equal(projectIndependentMaintenanceDiagnostics({importDiagnostics:{code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:{...diagnostic,dependencyPath:bad}}}).importDiagnostics,undefined);
});
const sha=x=>createHash('sha256').update(x).digest('hex');
const owner={id:327938088,login:'ansqhd5774-Choi'};
const externalPins=()=>({schema:independentRuntimeManifestPinSchema,
 controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'1'.repeat(40),sha256:'2'.repeat(64)},
 maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),sha256:'4'.repeat(64)}});
function fixture(t,{title='pc-independent-job'}={}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'independent-abc-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const controlRoot=path.join(root,'control'),receipts=path.join(root,'receipts');fs.mkdirSync(receipts);
 const files=independentCasFiles.map(rel=>{const file=path.join(controlRoot,rel),bytes=Buffer.from('fixture:'+rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);return {path:rel,sha256:sha(bytes)};});
 const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files};
 const installed={scope:'RUNNER_RECOVERY_AND_MAINTENANCE_HANDOFF_V1',sha256:'a'.repeat(64),startupSha256:'b'.repeat(64),priorStartupSha256:'c'.repeat(64),approvedTargetSourceSha:'d'.repeat(40),standby:{mode:'ACTIVE_1_STANDBY_2',approved:true},independentCasPolicy:{schema:'ZGMINI_INDEPENDENT_CAS_WATCHDOG_POLICY_V1',scope:'INDEPENDENT_CAS_READONLY_V1',enabled:true,repository:'ansqhd5774-Choi/zgmini-pc-control',repositoryId:1442936296,ownerId:327938088,bundleManifest,bundleManifestSha256:sha(JSON.stringify(bundleManifest)),receiptPathAclSha256:'f'.repeat(64)},independentControllerPolicy,externalRuntimeManifestPins:externalPins()};
 const issue={number:900,title,state:'open',user:owner,body:'{}',labels:[{name:'pc-independent'},{name:'pc-maintenance'}]};
 const issues=[issue],comments=[],commentReads=[];let effects=0,failDelivery=false;
 const opts={installed,platform:'win32',env:{},controlRoot,maintenanceRoot:path.join(root,'maintenance'),watchdogRoot:path.join(root,'watchdog'),getReceiptDirectory:()=>receipts,
  executeAPort:async()=>{effects++;return {status:'PASS',code:'FIXTURE_READ'};},
  executeBPort:async()=>{effects++;return {status:'PASS',code:'FIXTURE_WRITE'};},
  run:(_bin,args)=>{
   if(args.includes('graphql')){
    const author={__typename:'User',login:owner.login,databaseId:owner.id};
    return JSON.stringify({data:{viewer:author,repository:{nameWithOwner:'ansqhd5774-Choi/zgmini-pc-control',databaseId:1442936296,isPrivate:false,owner:author,
     issues:{totalCount:issues.length,pageInfo:{hasNextPage:false,endCursor:null},nodes:issues.map(i=>({number:i.number,title:i.title,state:'OPEN',body:i.body??'',
      author:i.user?{__typename:'User',login:i.user.login,databaseId:i.user.id}:null,
      labels:{totalCount:i.labels.length,pageInfo:{hasNextPage:false},nodes:i.labels}}))}},
     rateLimit:{cost:1,remaining:4900,resetAt:'2030-01-01T00:00:00Z'}}});
   }
   if(args.includes('user'))return JSON.stringify(owner);
   if(args.includes('repos/ansqhd5774-Choi/zgmini-pc-control'))return JSON.stringify({id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',owner,private:false});
   if(args.includes('--method')){if(failDelivery)throw Error('fixture delivery failure');const body=args.find(x=>x.startsWith('body=')).slice(5);const c={user:owner,body};comments.push(c);return JSON.stringify(c);}
   if(args.some(x=>x.includes('/comments?'))){commentReads.push(args.find(x=>x.includes('/comments?')));return JSON.stringify([comments]);}
   if(args.some(x=>x.includes('?state=open')))return JSON.stringify([issues]);
   const number=Number(args.at(-1)?.split('/').at(-1));
   return JSON.stringify(issues.find(x=>x.number===number)??issue);
  }};
 return {opts,issue,issues,comments,commentReads,receipts,get effects(){return effects;},set failDelivery(v){failDelivery=v;}};
}
test('capabilities enable A, B and C without widening legacy CAS observation',()=>{
 assert.equal(independentControllerEnabled({independentControllerPolicy}),true);
 assert.equal(independentControllerEnabled({}),undefined);
 for(const grade of ['A','B','C'])assert.ok(independentControllerPolicy.grades.includes(grade));
 assert.equal(independentControllerPolicy.arbitraryCommands,false);
 assert.equal(independentControllerEnabled({independentControllerPolicy:{...independentControllerPolicy,arbitraryCommands:true}}),false);
});
for(const [title,grade]of [['pc-independent-job','A'],['pc-controller-update','B'],['pc-source-bundle-register','B'],['pc-controller-s6-once','C']]){
 test(grade+' registered route executes once and reuses its durable outcome: '+title,async t=>{
  const f=fixture(t,{title});assert.equal(independentExecutionRoute(f.issue),grade);
  const first=await pollIndependentController(f.opts);assert.equal(first.status,'PASS');assert.equal(first.grade,grade);
  assert.equal(f.effects,1);assert.equal(f.comments.length,1);assert.match(f.comments[0].body,/INDEPENDENT_WATCHDOG/);
  await pollIndependentController(f.opts);assert.equal(f.effects,1);assert.equal(f.comments.length,1);
  f.issue.body='{"changed":true}';assert.equal((await pollIndependentController(f.opts)).code,'REQUEST_CHANGED_AFTER_CLAIM');assert.equal(f.effects,1);
 });
}
test('a non-Owner request is ignored before any claim or effect',async t=>{
 const f=fixture(t);f.issue.user={id:2,login:'other'};assert.equal((await pollIndependentController(f.opts)).status,'IDLE');assert.equal(f.effects,0);assert.deepEqual(fs.readdirSync(f.receipts),[]);
});
test('unattested bundle blocks before loading an executor',async t=>{
 const f=fixture(t);fs.writeFileSync(path.join(f.opts.controlRoot,independentCasFiles[0]),'drift');assert.equal((await pollIndependentController(f.opts)).code,'INDEPENDENT_CAS_BUNDLE_UNVERIFIED');assert.equal(f.effects,0);
});
test('effect error persists UNKNOWN and never grants a replay',async t=>{
 const f=fixture(t);let calls=0;f.opts.executeAPort=async()=>{calls++;throw Error('SECRET RAW ERROR');};
 assert.equal((await pollIndependentController(f.opts)).status,'UNKNOWN');await pollIndependentController(f.opts);assert.equal(calls,1);assert.doesNotMatch(f.comments[0].body,/SECRET/);
});
test('failed result delivery resumes from receipt without executing again',async t=>{
 const f=fixture(t);f.failDelivery=true;await pollIndependentController(f.opts);assert.equal(f.effects,1);assert.equal(f.comments.length,0);
 f.failDelivery=false;await pollIndependentController(f.opts);assert.equal(f.effects,1);assert.equal(f.comments.length,1);
});
test('external system handoff retains its existing independent transaction and claim',async()=>{
 let calls=0;const r=await executeIndependentJob({title:'pc-maintenance-handoff'},{executeB:()=>{calls++;}});assert.equal(r.grade,'C');assert.equal(r.status,'QUEUED');assert.equal(calls,0);
});
test('unsupported instructions never become arbitrary commands',async()=>{
 assert.equal(independentExecutionRoute({title:'powershell command'}),null);
 assert.equal((await executeIndependentJob({title:'powershell command'})).code,'UNREGISTERED_OPERATION');
});
test('Controller engine report envelopes are normalized without losing the actual outcome',async()=>{
 const r=await executeIndependentJob({title:'pc-independent-job'},{executeA:async()=>({report:{status:'FAIL',code:'ACTUAL_ENGINE_FAILURE'},file:'private local evidence'})});
 assert.equal(r.status,'FAIL');assert.equal(r.code,'ACTUAL_ENGINE_FAILURE');assert.equal(Object.hasOwn(r,'file'),false);
});
test('known pre-effect queue resumes the same request; a terminal effect is not repeated',async t=>{
 const f=fixture(t);let calls=0;f.opts.executeAPort=async()=>++calls===1?{status:'QUEUED',code:'ALL_EXECUTION_SLOTS_BUSY'}:{status:'PASS',code:'FIXTURE_READ'};
 assert.equal((await pollIndependentController(f.opts)).status,'QUEUED');assert.equal((await pollIndependentController(f.opts)).status,'PASS');await pollIndependentController(f.opts);assert.equal(calls,2);
});

test('legacy published blocked receipt gains diagnostic without replay',async t=>{
 const f=fixture(t);f.opts.executeAPort=async()=>{throw Error('must not execute');};
 const file=path.join(f.receipts,'independent-job-900.json');
 fs.writeFileSync(file,JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:900,grade:'A',bodyDigest:sha(f.issue.body),status:'BLOCKED',code:'CONTROLLER_TRANSITION_ACTIVE',reportPublished:true}));
 await pollIndependentController(f.opts);
 assert.equal(f.effects,0);assert.equal(f.comments.length,1);
 assert.match(f.comments[0].body,/code=CONTROLLER_TRANSITION_ACTIVE/);
 assert.equal(JSON.parse(fs.readFileSync(file)).diagnosticPublished,true);
 await pollIndependentController(f.opts);assert.equal(f.comments.length,1);
});
test('unknown diagnostic code is redacted even if uppercase',async t=>{
 const f=fixture(t);f.opts.executeAPort=async()=>({status:'BLOCKED',code:'SECRET_PRIVATE_VALUE'});
 await pollIndependentController(f.opts);
 assert.match(f.comments[0].body,/code=RESULT_REDACTED/);
 assert.doesNotMatch(f.comments[0].body,/SECRET_PRIVATE_VALUE/);
});

test('old B blocked receipt publishes retained Receiver diagnostics once without another effect',async t=>{
 const f=fixture(t,{title:'pc-writer-source-install'});
 const requestId='21680000-2026-4910-8000-000000000003';
 f.issue.body=JSON.stringify({requestId});
 f.opts.executeBPort=async()=>{throw Error('MUST_NOT_REPLAY');};
 const file=path.join(f.receipts,'independent-job-900.json');
 fs.writeFileSync(file,JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:900,grade:'B',bodyDigest:sha(f.issue.body),status:'BLOCKED',code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',reportPublished:true,diagnosticPublished:true}));
 const requests=path.join(f.opts.maintenanceRoot,'requests');fs.mkdirSync(requests,{recursive:true});
 fs.writeFileSync(path.join(requests,sha(requestId)+'.json'),JSON.stringify({issueNumber:900,actor:owner.login,bodyDigest:sha(f.issue.body),result:{firstFail:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',importDiagnostics:{code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP',diagnostic:{sourceKind:'APPROVED_AFTER',sourcePath:'worker/a.mjs',dependencyPath:'worker/missing.mjs',reason:'NOT_FOUND'}}}}));
 await pollIndependentController(f.opts);
 assert.equal(f.effects,0);assert.equal(f.comments.length,1);
 assert.match(f.comments[0].body,/worker\/missing.mjs/);
 await pollIndependentController(f.opts);
 assert.equal(f.effects,0);assert.equal(f.comments.length,1);
});

test('fresh B outcome retains diagnostics across executor, durable receipt and public comment',async t=>{
 const f=fixture(t,{title:'pc-writer-source-install'});
 f.issue.body=JSON.stringify({requestId:'21680000-2026-4910-8000-000000000003'});
 f.opts.executeBPort=async()=>({status:'BLOCKED',code:'WRITER_B_INSERT_CONTRACT_STOP',maintenanceDiagnostics:{firstFail:'WRITER_B_INSERT_CONTRACT_STOP',guardCheck:'INSERT_POSITION_UNSUPPORTED',error:'SECRET_RAW_ERROR'}});
 await pollIndependentController(f.opts);
 assert.match(f.comments[0].body,/INSERT_POSITION_UNSUPPORTED/);
 assert.doesNotMatch(f.comments[0].body,/SECRET_RAW_ERROR/);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json'))).maintenanceDiagnostics.guardCheck,'INSERT_POSITION_UNSUPPORTED');
});

test('large general A result survives durable receipt and comment parts without a second execution',async t=>{
 const f=fixture(t);let executions=0;
 f.opts.executeAPort=async()=>{executions++;return {report:{schema:'ZGMINI_PC_RESULT_V1',status:'PASS',code:'SOURCE_INVENTORY_READONLY',result:{files:Array.from({length:300},(_,i)=>({path:'worker/part-'+i+'.mjs',state:'PRESENT',sha256:'a'.repeat(64)}))}}};};
 await pollIndependentController(f.opts);
 const file=path.join(f.receipts,'independent-job-900.json'),saved=JSON.parse(fs.readFileSync(file));
 assert.ok(fs.statSync(file).size<16384);assert.equal(saved.operationEvidenceDelivery.status,'DELIVERED');
 const parts=f.comments.filter(x=>x.body.startsWith('<!-- zgmini-operation-evidence:')).map(x=>JSON.parse(x.body.split('```json\n')[1].split('\n```')[0]));
 assert.ok(parts.length>1);assert.equal(parts.length,saved.operationEvidenceDelivery.partCount);
 const bytes=Buffer.concat(parts.map(p=>Buffer.from(p.data,'base64')));
 assert.equal(sha(bytes),saved.operationEvidenceRef.sha256);assert.equal(JSON.parse(bytes).value.files.length,300);
 const before=f.comments.length;await pollIndependentController(f.opts);
 assert.equal(executions,1);assert.equal(f.comments.length,before);
});

test('external runtime manifest pins require exact schema, identities and both independent digests',()=>{
 const pins=externalPins();assert.equal(validIndependentRuntimeManifestPins(pins),true);
 for(const mutate of [x=>delete x.controller,x=>x.maintenance.sha256='z'.repeat(64),
  x=>x.controller.schema='OTHER',x=>x.extra=true,x=>x.controller.sourceSha='short']){
  const bad=structuredClone(pins);mutate(bad);assert.equal(validIndependentRuntimeManifestPins(bad),false);
 }
});
test('external runtime roots are admitted only when exact manifest bytes and source identities match pins',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'external-runtime-pins-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const controllerRoot=path.join(root,'controller'),maintenanceRoot=path.join(root,'maintenance');
 fs.mkdirSync(controllerRoot);fs.mkdirSync(maintenanceRoot);
 const controllerBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:'1'.repeat(40),controllerFiles:{}}));
 const maintenanceBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),files:{}}));
 fs.writeFileSync(path.join(controllerRoot,'host.json'),controllerBytes);
 fs.writeFileSync(path.join(maintenanceRoot,'MAINTENANCE_INSTALL.json'),maintenanceBytes);
 const installed={externalRuntimeManifestPins:{schema:independentRuntimeManifestPinSchema,
  controller:{schema:'ZGMINI_PC_HOST_V1',sourceSha:'1'.repeat(40),sha256:sha(controllerBytes)},
  maintenance:{schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'3'.repeat(40),sha256:sha(maintenanceBytes)}}};
 assert.deepEqual(verifyIndependentRuntimeManifest({installed,kind:'controller',root:controllerRoot}).bytes,controllerBytes);
 assert.deepEqual(verifyIndependentRuntimeManifest({installed,kind:'maintenance',root:maintenanceRoot}).bytes,maintenanceBytes);
 fs.appendFileSync(path.join(controllerRoot,'host.json'),' ');
 assert.throws(()=>verifyIndependentRuntimeManifest({installed,kind:'controller',root:controllerRoot}),/INDEPENDENT_RUNTIME_MANIFEST_DIGEST_MISMATCH/);
 fs.unlinkSync(path.join(maintenanceRoot,'MAINTENANCE_INSTALL.json'));
 assert.throws(()=>verifyIndependentRuntimeManifest({installed,kind:'maintenance',root:maintenanceRoot}));
});
test('missing external runtime pins block independent execution before an issue claim',async t=>{
 const f=fixture(t);delete f.opts.installed.externalRuntimeManifestPins;
 const result=await pollIndependentController(f.opts);
 assert.equal(result.code,'INDEPENDENT_RUNTIME_MANIFEST_PINS_INVALID');
 assert.equal(f.effects,0);assert.deepEqual(fs.readdirSync(f.receipts),[]);
});

test('both external execution routes recheck pinned manifests and runtime bytes immediately before dynamic import',()=>{
 const source=fs.readFileSync(new URL('../tools/independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
 const aImport=source.indexOf("await import(pathToFileURL(path.join(control,'controller/engine.mjs')).href)");
 const bImport=source.indexOf("const {createMaintenanceAgent}=await import(pathToFileURL(path.join(maintenance,'tools/maintenance-agent.mjs')).href)");
 assert.ok(aImport>0&&bImport>0);
 assert.ok(source.lastIndexOf("verifyInstalledExecutionFiles(control,host.controllerFiles",aImport)>=0&&source.lastIndexOf("verifyInstalledExecutionFiles(control,host.controllerFiles",aImport)<aImport);
 assert.ok(source.lastIndexOf("verifyIndependentRuntimeManifest({installed,kind:'controller',root:control})",aImport)>=0&&source.lastIndexOf("verifyIndependentRuntimeManifest({installed,kind:'controller',root:control})",aImport)<aImport);
 assert.ok(source.lastIndexOf("verifyInstalledExecutionFiles(maintenance,manifest.files",bImport)>=0&&source.lastIndexOf("verifyInstalledExecutionFiles(maintenance,manifest.files",bImport)<bImport);
 assert.ok(source.lastIndexOf("verifyIndependentRuntimeManifest({installed,kind:'maintenance',root:maintenance})",bImport)>=0&&source.lastIndexOf("verifyIndependentRuntimeManifest({installed,kind:'maintenance',root:maintenance})",bImport)<bImport);
 assert.ok(source.indexOf("if(!seat)return {status:'QUEUED',code:'ALL_EXECUTION_SLOTS_BUSY'};")<aImport);
});

test('validated successful A engine identity is retained in receipt without publishing raw result',async t=>{
 const f=fixture(t);const source='a'.repeat(40);
 f.opts.executeAPort=async()=>({report:{schema:'ZGMINI_PC_RESULT_V1',status:'PASS',code:'FIXTURE_READ',actualExecutionSha:source,privateDetail:'PRIVATE_FIXTURE'}});
 const result=await pollIndependentController(f.opts);
 assert.equal(result.actualExecutionSha,source);
 const receipt=JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json'),'utf8'));
 assert.equal(receipt.actualExecutionSha,source);
 assert.ok(!JSON.stringify(receipt).includes('PRIVATE_FIXTURE'));
 assert.ok(!f.comments[0].body.includes('PRIVATE_FIXTURE'));
 assert.ok(f.comments[0].body.includes('; actualExecutionSha='+source));
});
test('invalid or unsuccessful execution identities are omitted',async()=>{
 for(const [status,actualExecutionSha] of [['PASS','invalid'],['FAIL','a'.repeat(40)]]){
  const result=await executeIndependentJob({title:'pc-independent-job'},{executeA:async()=>({report:{schema:'ZGMINI_PC_RESULT_V1',status,actualExecutionSha}})});
  assert.equal(Object.hasOwn(result,'actualExecutionSha'),false);
 }
});

test('public receipt omits invalid identities and non-A results',async t=>{
 for(const [title,status,actualExecutionSha] of [['pc-independent-job','PASS','invalid'],['pc-independent-job','FAIL','a'.repeat(40)],['pc-controller-update','PASS','a'.repeat(40)]]){
  const f=fixture(t,{title});const port=async()=>({report:{schema:'ZGMINI_PC_RESULT_V1',status,code:'FIXTURE_READ',actualExecutionSha}});
  f.opts.executeAPort=port;f.opts.executeBPort=port;
  await pollIndependentController(f.opts);
  assert.equal(f.comments.length,1);
  assert.ok(!f.comments[0].body.includes('actualExecutionSha='));
 }
});


test('fixed operating audit result codes are public while raw details stay private',async t=>{
 for(const [status,code] of [['PASS','OPERATING_AUDIT_READONLY_VERIFIED'],['STATE_UNKNOWN','OPERATING_AUDIT_EVIDENCE_INCOMPLETE'],['PASS','RUNNER_COMMAND_EXECUTED']]){
  const f=fixture(t);
  f.opts.executeAPort=async()=>({status,code,privateDetail:'PRIVATE_AUDIT_FIXTURE'});
  await pollIndependentController(f.opts);
  assert.ok(f.comments[0].body.includes('code='+code));
  assert.ok(!f.comments[0].body.includes('PRIVATE_AUDIT_FIXTURE'));
  const file=path.join(f.receipts,'independent-job-900.json');
  assert.equal(JSON.parse(fs.readFileSync(file)).publishedAuditCode,code);
  await pollIndependentController(f.opts);assert.equal(f.comments.length,1);
 }
});
test('previously redacted operating audit receipt republishes once without reexecution',async t=>{
 const f=fixture(t);const code='OPERATING_AUDIT_READONLY_VERIFIED';
 f.opts.executeAPort=async()=>{throw Error('must not execute');};
 const file=path.join(f.receipts,'independent-job-900.json');
 fs.writeFileSync(file,JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:900,grade:'A',bodyDigest:sha(f.issue.body),status:'PASS',code,reportPublished:true,diagnosticPublished:true}));
 f.comments.push({user:owner,body:'<!-- zgmini-independent-job:900 -->\nIndependent Controller A — PASS\n\nexecutionRoute=INDEPENDENT_WATCHDOG; issue=900; code=RESULT_REDACTED'});
 await pollIndependentController(f.opts);
 assert.equal(f.comments.length,2);assert.ok(f.comments[1].body.includes('code='+code));
 assert.equal(JSON.parse(fs.readFileSync(file)).publishedAuditCode,code);
 await pollIndependentController(f.opts);assert.equal(f.comments.length,2);assert.equal(f.effects,0);
});

for(const [kind,code] of [
 ['changed','REQUEST_CHANGED_AFTER_CLAIM'],
 ['json','RECEIPT_JSON_INVALID'],
 ['null','RECEIPT_BINDING_UNVERIFIED'],
 ['binding','RECEIPT_BINDING_UNVERIFIED'],
 ['directory','RECEIPT_PATH_UNTRUSTED'],
 ['hardlink','RECEIPT_PATH_UNTRUSTED']
]){
 test('isolates '+kind+' receipt without replay or losing the next request',async t=>{
  const f=fixture(t),file=path.join(f.receipts,'independent-job-900.json');
  const old={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:900,grade:'A',bodyDigest:sha(f.issue.body),status:'PASS',reportPublished:true};
  if(kind==='directory')fs.mkdirSync(file);
  else if(kind==='hardlink'){const target=path.join(f.receipts,'original.json');fs.writeFileSync(target,JSON.stringify(old));fs.linkSync(target,file);}
  else fs.writeFileSync(file,kind==='json'?'invalid':kind==='null'?'null':JSON.stringify({...old,...(kind==='binding'?{issueNumber:999}:{})}));
  if(kind==='changed')f.issue.body='{"changed":true}';
  const prior=kind==='directory'?null:fs.readFileSync(file);
  const calls=[];
  f.opts.executeAPort=async i=>{calls.push(i.number);return {status:'PASS',code:'FIXTURE_READ'};};
  const single=await pollIndependentController(f.opts);
  assert.equal(single.code,code);assert.equal(single.issueNumber,900);assert.deepEqual(calls,[]);
  f.issues.push({...f.issue,number:901,body:'{"next":true}'});
  const next=await pollIndependentController(f.opts);
  assert.equal(next.status,'PASS');assert.equal(next.issueNumber,901);
  assert.deepEqual(next.isolatedIssues,[{status:kind==='changed'?'BLOCKED':'UNKNOWN',code,issueNumber:900}]);
  assert.deepEqual(calls,[901]);
  await pollIndependentController(f.opts);assert.deepEqual(calls,[901]);
  if(prior)assert.deepEqual(fs.readFileSync(file),prior);else assert.ok(fs.statSync(file).isDirectory());
 });
}
test('shared missing receipt directory does not execute another request',async t=>{
 const f=fixture(t);f.issues.push({...f.issue,number:901});
 fs.rmSync(f.receipts,{recursive:true});
 const r=await pollIndependentController(f.opts);assert.equal(r.code,'INDEPENDENT_CONTROLLER_POLL_FAILED');assert.equal(f.effects,0);
});
test('terminal receipt write failure does not replay or continue in the same poll',async t=>{
 const f=fixture(t);f.issues.push({...f.issue,number:901});const calls=[];
 f.opts.executeAPort=async i=>{calls.push(i.number);fs.writeFileSync(path.join(f.receipts,'independent-job-'+i.number+'.json.tmp'),'occupied');return {status:'PASS',code:'FIXTURE_READ'};};
 assert.equal((await pollIndependentController(f.opts)).code,'INDEPENDENT_CONTROLLER_POLL_FAILED');
 assert.deepEqual(calls,[900]);assert.equal(JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json'))).status,'RUNNING');
});

// #5480: a pending Receiver ledger is not a second maintenance effect.
// Only that precise B queue outcome can let a later independent A proceed.
const pendingReceiver=()=>({status:'QUEUED',code:'INDEPENDENT_MAINTENANCE_PENDING'});
function receiverWaitFixture(t){
 const f=fixture(t,{title:'pc-controller-update'});
 f.issues.push({...f.issue,title:'pc-independent-job',number:902,body:'{"a":true}'});
 const calls=[];
 f.opts.executeBPort=async i=>{calls.push('B:'+i.number);return pendingReceiver();};
 f.opts.executeAPort=async i=>{calls.push('A:'+i.number);return {status:'PASS',code:'FIXTURE_READ'};};
 return Object.assign(f,{calls});
}

test('Receiver-only B waiting retains QUEUED receipt and lets one later independent A execute',async t=>{
 const f=receiverWaitFixture(t);
 f.issues.push({...f.issue,number:901,body:'{"otherB":true}'},
  {...f.issues[1],number:903,body:'{"otherA":true}'});
 const r=await pollIndependentController(f.opts);
 assert.equal(r.status,'PASS');assert.equal(r.issueNumber,902);
 assert.deepEqual(r.isolatedIssues,[{status:'QUEUED',code:'INDEPENDENT_MAINTENANCE_PENDING',issueNumber:900}]);
 assert.deepEqual(f.calls,['B:900','A:902']);
 const prior=JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json')));
 assert.equal(prior.status,'QUEUED');assert.equal(prior.resumeAllowed,true);
 assert.equal(prior.bodyDigest,sha(f.issue.body));assert.equal(prior.reportPublished,true);
 assert.equal(fs.existsSync(path.join(f.receipts,'independent-job-901.json')),false);
 const next=await pollIndependentController(f.opts);
 assert.equal(next.status,'PASS');assert.equal(next.issueNumber,903);
 assert.deepEqual(f.calls,['B:900','A:902','B:900','A:903']);
 assert.equal(f.commentReads.filter(x=>x.includes('/900/comments?')).length,1);
 assert.equal(f.comments.filter(x=>x.body.includes('issue=900;')).length,1);
});

test('when the Receiver later completes, original B result is published and another B is not started in that poll',async t=>{
 const f=receiverWaitFixture(t);
 await pollIndependentController(f.opts);
 f.issues.push({...f.issue,number:901,body:'{"otherB":true}'});
 f.opts.executeBPort=async i=>{f.calls.push('B:'+i.number);return {status:'SUCCEEDED',code:'FIXTURE_DONE'};};
 const r=await pollIndependentController(f.opts);
 assert.equal(r.status,'SUCCEEDED');assert.equal(r.issueNumber,900);
 assert.deepEqual(f.calls,['B:900','A:902','B:900']);
 assert.equal(f.commentReads.filter(x=>x.includes('/900/comments?')).length,2);
 assert.equal(f.comments.filter(x=>x.body.includes('issue=900;')).length,2);
 const receipt=JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json')));
 assert.equal(receipt.status,'SUCCEEDED');assert.equal(receipt.resumeAllowed,false);
 await pollIndependentController(f.opts);
 assert.deepEqual(f.calls,['B:900','A:902','B:900','B:901']);
});

test('Receiver wait without later A preserves the original queued result and avoids duplicate delivery',async t=>{
 const f=receiverWaitFixture(t);f.issues.pop();
 const first=await pollIndependentController(f.opts);
 const second=await pollIndependentController(f.opts);
 assert.equal(first.status,'QUEUED');assert.equal(second.status,'QUEUED');
 assert.equal(second.issueNumber,900);assert.equal(second.resumeAllowed,true);
 assert.equal(Object.hasOwn(second,'isolatedIssues'),false);
 assert.deepEqual(f.calls,['B:900','B:900']);
 assert.equal(f.comments.length,1);assert.equal(f.commentReads.length,1);
});

for(const marker of ['pause','drain','install']){
 test('Receiver wait does not consume later A during existing '+marker+' transition',async t=>{
  const f=receiverWaitFixture(t);
  const file=marker==='pause'?path.join(f.opts.watchdogRoot,'PAUSE'):
   marker==='drain'?path.join(f.opts.controlRoot,'DRAIN'):
    path.join(f.opts.maintenanceRoot,'leases/controller-install');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'fixture');
  const r=await pollIndependentController(f.opts);
  assert.equal(r.status,'QUEUED');assert.equal(r.issueNumber,900);
  assert.deepEqual(f.calls,['B:900']);
  assert.equal(fs.existsSync(path.join(f.receipts,'independent-job-902.json')),false);
  fs.unlinkSync(file);
  assert.equal((await pollIndependentController(f.opts)).issueNumber,902);
  assert.deepEqual(f.calls,['B:900','B:900','A:902']);
 });
}

for(const [status,code] of [['QUEUED','MAINTENANCE_INSTALL_IN_PROGRESS'],['UNKNOWN','INDEPENDENT_EXECUTION_OUTCOME_UNKNOWN'],['BLOCKED','INDEPENDENT_MAINTENANCE_RECEIPT_MISMATCH']]){
 test('non-Receiver-wait '+code+' retains original stop boundary',async t=>{
  const f=receiverWaitFixture(t);f.opts.executeBPort=async i=>{f.calls.push('B:'+i.number);return {status,code};};
  const r=await pollIndependentController(f.opts);
  assert.equal(r.status,status);assert.equal(r.issueNumber,900);assert.equal(r.code,code);
  assert.deepEqual(f.calls,['B:900']);assert.equal(fs.existsSync(path.join(f.receipts,'independent-job-902.json')),false);
 });
}

test('Receiver wait delivery failure does not suppress later A or cause an effect replay',async t=>{
 const f=receiverWaitFixture(t);f.failDelivery=true;
 const first=await pollIndependentController(f.opts);assert.equal(first.issueNumber,902);
 assert.deepEqual(f.calls,['B:900','A:902']);assert.equal(f.comments.length,0);
 f.failDelivery=false;
 const second=await pollIndependentController(f.opts);assert.equal(second.issueNumber,900);
 assert.deepEqual(f.calls,['B:900','A:902','B:900']);
 assert.equal(f.comments.length,2);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-902.json'))).status,'PASS');
});

test('Receiver wait receipt finalization failure remains fail-closed before later A',async t=>{
 const f=receiverWaitFixture(t);
 f.opts.executeBPort=async i=>{f.calls.push('B:'+i.number);fs.writeFileSync(path.join(f.receipts,'independent-job-900.json.tmp'),'occupied');return pendingReceiver();};
 const r=await pollIndependentController(f.opts);assert.equal(r.code,'INDEPENDENT_CONTROLLER_POLL_FAILED');
 assert.deepEqual(f.calls,['B:900']);assert.equal(fs.existsSync(path.join(f.receipts,'independent-job-902.json')),false);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json'))).status,'RUNNING');
});

test('Writer calculation failures survive durable independent delivery without replay',async t=>{
 const f=fixture(t);f.issue.body=JSON.stringify({operation:'writer-publication-evidence-readonly'});
 let calls=0;
 f.opts.executeAPort=async()=>{calls++;return {report:{schema:'ZGMINI_PC_RESULT_V1',operation:'writer-publication-evidence-readonly',status:'PASS',code:'FIXTURE_READ',result:{writer:{at:'2026-12-03T15:28:38.988Z',source:'a'.repeat(40),secret:'PRIVATE'},w01:{status:'PARTIAL',missingFactors:['1','22'],reasons:{'1':'STORED_SERIES_UNAVAILABLE','22':'ALIGNED_YOY_OR_REFERENCE_UNAVAILABLE'},raw:'PRIVATE'},raw:'PRIVATE'}}};};
 f.failDelivery=true;
 await pollIndependentController(f.opts);
 const file=path.join(f.receipts,'independent-job-900.json');
 assert.equal(JSON.parse(fs.readFileSync(file)).writerSummary.w01.status,'PARTIAL');
 f.failDelivery=false;
 await pollIndependentController(f.opts);
 assert.equal(calls,1);assert.equal(f.comments.length,1);
 assert.match(f.comments[0].body,/STORED_SERIES_UNAVAILABLE/);
 assert.match(f.comments[0].body,/ALIGNED_YOY_OR_REFERENCE_UNAVAILABLE/);
 assert.doesNotMatch(f.comments[0].body,/PRIVATE/);
 await pollIndependentController(f.opts);assert.equal(calls,1);assert.equal(f.comments.length,1);
});

test('Writer diagnostic projection rejects wrong operations and sanitizes persisted receipts',async()=>{
 const {projectIndependentWriterSummary,independentPublicReceipt}=await import('../tools/independent-cas-watchdog-runtime.mjs');
 const value={writer:{at:'SECRET',source:'SECRET'},w01:{status:'PARTIAL',missingFactors:['22'],reasons:{22:'SECRET'},raw:'SECRET'}};
 const safe=projectIndependentWriterSummary(value);
 assert.deepEqual(safe.writer,{at:null,source:null});assert.equal(safe.w01.reasons['22'],null);
 assert.doesNotMatch(independentPublicReceipt({issueNumber:1,grade:'A',status:'PASS',writerSummary:value}),/SECRET/);
 assert.doesNotMatch(independentPublicReceipt({issueNumber:1,grade:'B',status:'PASS',writerSummary:value}),/WRITER_CALCULATION_DIAGNOSTICS/);
 for(const operation of ['core-status','SECRET']){
 const result=await executeIndependentJob({title:'pc-independent-job',body:JSON.stringify({operation})},{executeA:async()=>({report:{schema:'ZGMINI_PC_RESULT_V1',operation,result:value}})});
 assert.equal(Object.hasOwn(result,'writerSummary'),false);
 }
 assert.equal(projectIndependentWriterSummary({...value,w01:{status:'SECRET'}}),null);
 assert.equal(projectIndependentWriterSummary({...value,w01:{status:'PARTIAL',missingFactors:['SECRET']}}).w01.missingFactors,null);
});

test('fixed independent diagnostic binds original engine result and excludes raw/private fields',t=>{
 const f=fixture(t);
 f.issue.number=5545;
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-original-diagnostic-1',operation:'provider-activity-runtime-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)};
 f.issue.body=JSON.stringify(request);
 const receipt={grade:'A',issueNumber:5545,bodyDigest:sha(f.issue.body),status:'PASS',code:'PROVIDER_ACTIVITY_OBSERVED',actualExecutionSha:'b'.repeat(40)};
 const report={schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,operation:request.operation,requestedSourceSha:request.sourceSha,sourceRepository:request.sourceRepository,sourceBranch:'main',status:'PASS',code:receipt.code,actualExecutionSha:receipt.actualExecutionSha,jobId:'run-905545-1-seat-1',seat:1,operationalWrites:0,providerCalls:0,d1Writes:0,result:{hosts:[{host:'api.bls.gov',lastRunStatuses:{'503':2,SECRET_VALUE:7},raw:'SECRET_VALUE'},{host:'private.example.com',lastRunStatuses:{'200':1}}]}};
 const dir=path.join(f.opts.controlRoot,'ledger');fs.mkdirSync(dir,{recursive:true});
 const file=path.join(dir,request.requestId+'.json');
 fs.writeFileSync(file,JSON.stringify({payloadSha:sha(JSON.stringify(request)),report}));
 const result=projectIndependentDiagnostic(f.issue,receipt,f.opts.controlRoot);
 assert.deepEqual(result.hosts,[{host:'api.bls.gov',lastAttemptAt:null,statuses:{'503':2}}]);
 assert.equal(result.omittedHosts,1);
 assert.doesNotMatch(JSON.stringify(result),/SECRET_VALUE|private.example.com/);
 assert.equal(projectIndependentDiagnostic(f.issue,{...receipt,bodyDigest:'0'.repeat(64)},f.opts.controlRoot),null);
 assert.equal(projectIndependentDiagnostic(f.issue,{...receipt,actualExecutionSha:'c'.repeat(40)},f.opts.controlRoot),null);
 assert.equal(projectIndependentDiagnostic(f.issue,{...receipt,status:'RUNNING'},f.opts.controlRoot),null);
});
test('blocked report without execution SHA can be recovered from unique fixed workspace',t=>{
 const f=fixture(t);f.issue.number=5546;
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-original-diagnostic-2',operation:'core-status',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)};
 f.issue.body=JSON.stringify(request);
 const receipt={grade:'A',issueNumber:5546,bodyDigest:sha(f.issue.body),status:'BLOCKED',code:'CORE_CONFIG_PARSE_FAILED'};
 const report={schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,operation:request.operation,requestedSourceSha:request.sourceSha,sourceRepository:request.sourceRepository,sourceBranch:'main',status:'BLOCKED',code:receipt.code,jobId:'run-905546-1-seat-2',seat:2,operationalWrites:0,providerCalls:0,d1Writes:0,failureOperation:'CORE_STATE_READ'};
 const dir=path.join(f.opts.controlRoot,'jobs',report.jobId);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'RESULT.json'),JSON.stringify(report));
 assert.equal(projectIndependentDiagnostic(f.issue,receipt,f.opts.controlRoot).code,'CORE_CONFIG_PARSE_FAILED');
 assert.equal(projectIndependentDiagnostic(f.issue,receipt,f.opts.controlRoot).failureOperation,'CORE_STATE_READ');
 const other=path.join(f.opts.controlRoot,'jobs','run-905546-1-seat-3');fs.mkdirSync(other);fs.writeFileSync(path.join(other,'RESULT.json'),JSON.stringify({...report,seat:3,jobId:'run-905546-1-seat-3'}));
 assert.equal(projectIndependentDiagnostic(f.issue,receipt,f.opts.controlRoot),null);
});

test('current alert projection distinguishes missing, active, recovered and unrelated records',t=>{
 const f=fixture(t),root=path.join(f.opts.controlRoot,'data'),dir=path.join(root,'pc-writer');
 assert.equal(projectCurrentDataAlerts(root).state,'UNVERIFIED');
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'data-alert-state.json'),JSON.stringify({version:2,active:{consumption:{since:1000,lastSeen:2000,detail:'BLS 응답 503 · 2회 시도'},korea:{detail:'PRIVATE_TOKEN'}},pending:{'core-pce':{since:3000}},events:[{key:'publication',status:'RECOVERED',at:4000},{key:'other',status:'FAILED_BLOCKED',at:5000}]}));
 const result=projectCurrentDataAlerts(root);
 assert.equal(result.state,'OBSERVED');
 assert.equal(result.alerts.find(x=>x.key==='consumption').diagnostic.httpStatus,503);
 assert.equal(result.alerts.find(x=>x.key==='publication').status,'RECOVERED');
 assert.equal(result.alerts.find(x=>x.key==='core-pce').status,'RECOVERY_PENDING');
 assert.equal(result.alerts.find(x=>x.key==='market-data').status,'NOT_ACTIVE');
 assert.doesNotMatch(JSON.stringify(result),/PRIVATE_TOKEN/);
});

test('a running generic research job does not starve unrelated A requests',async t=>{
 const f=fixture(t,{title:'pc-independent-research'});
 f.issues.push({...f.issue,number:901,title:'pc-independent-job'});const visited=[];
 f.opts.executeAPort=async issue=>{visited.push(issue.number);return issue.number===900?{status:'QUEUED',code:'RESEARCH_RUNNING'}:{status:'PASS',code:'FIXTURE_READ'};};
 const result=await pollIndependentController(f.opts);
 assert.deepEqual(visited,[900,901]);assert.equal(result.issueNumber,901);
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.receipts,'independent-job-900.json'))).resumeAllowed,true);
});

test('a published research terminal gains full private delivery without executing the research again',async t=>{
 const f=fixture(t,{title:'pc-independent-research'}),requestId='pc-delivery-integration-0001',sourceSha='a'.repeat(40);
 const artifact=Buffer.from(JSON.stringify({schema:'ZGMINI_RESEARCH_PRIVATE_RESULT_V1',requestId,sourceSha,nonce:'bound',status:'COMPLETED',value:{arbitraryFutureField:'PRIVATE_DETAIL'}}));
 const summary={sourceSha,resultSha256:sha(artifact),completed:true,checks:[]};
 const terminal={status:'PASS',code:'RESEARCH_COMPLETED',researchSummary:summary};
 fs.writeFileSync(path.join(f.receipts,'research-result-900.json'),artifact);
 fs.writeFileSync(path.join(f.receipts,'research-'+requestId+'.json'),JSON.stringify({schema:'ZGMINI_RESEARCH_EXECUTION_V1',issueNumber:900,requestId,sourceSha,nonce:'bound',terminal}));
 fs.writeFileSync(path.join(f.receipts,'independent-job-900.json'),JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:900,bodyDigest:sha(f.issue.body),grade:'A',reportPublished:true,diagnosticPublished:true,...terminal}));
 let outage=true,stored,puts=0;const run=f.opts.run;
 f.opts.run=(bin,args,options)=>{
  if(args[1]?.startsWith('repos/ansqhd5774-Choi/zgmini-private-results')){
   if(outage)throw Error('offline');
   if(args[1]==='repos/ansqhd5774-Choi/zgmini-private-results')return JSON.stringify({id:1483026037,private:true,visibility:'private',owner,full_name:'ansqhd5774-Choi/zgmini-private-results',permissions:{push:true}});
   if(options.input){stored=Buffer.from(JSON.parse(options.input).content,'base64');puts++;}
   if(!stored)throw {stderr:'gh: Not Found (HTTP 404)'};
   return JSON.stringify({type:'file',size:stored.length,sha:createHash('sha1').update(Buffer.from('blob '+stored.length+'\0')).update(stored).digest('hex')});
  }return run(bin,args,options);
 };
 await pollIndependentController(f.opts);assert.equal(f.effects,0);assert.match(f.comments.at(-1).body,/PENDING/);
 outage=false;await pollIndependentController(f.opts);assert.equal(f.effects,0);assert.equal(puts,1);assert.deepEqual(stored,artifact);
 assert.match(f.comments.at(-1).body,/DELIVERED/);assert.doesNotMatch(JSON.stringify(f.comments),/PRIVATE_DETAIL|arbitraryFutureField/);
 const count=f.comments.length;await pollIndependentController(f.opts);assert.equal(f.effects,0);assert.equal(puts,1);assert.equal(f.comments.length,count);
});

function nativeReturnFixture(t){
 const f=fixture(t),request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-native-result-pair-fixture',operation:'core-status',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)};
 f.issue.body=JSON.stringify(request);const receipt={grade:'A',issueNumber:f.issue.number,bodyDigest:sha(f.issue.body),status:'PASS',code:'CORE_READONLY_DIAGNOSIS',actualExecutionSha:'b'.repeat(40)};
 const report={schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,operation:request.operation,requestedSourceSha:request.sourceSha,sourceRepository:request.sourceRepository,sourceBranch:'main',status:'PASS',code:receipt.code,actualExecutionSha:receipt.actualExecutionSha,jobId:'run-90'+f.issue.number+'-1-seat-3',seat:3,operationalWrites:0,providerCalls:0,d1Writes:0,result:{core:{nativeCore:{status:'PASS',mode:'NATIVE',selected:{status:'VERIFIED',sourceSha:'c'.repeat(40),manifestSha256:'d'.repeat(64),requestId:'12345678-1234-4234-8234-123456789abc',secret:'PRIVATE_RAW'},active:{status:'IDLE',verified:false},secret:'PRIVATE_RAW'}}}};
 fs.mkdirSync(path.join(f.opts.controlRoot,'ledger'));const file=path.join(f.opts.controlRoot,'ledger',request.requestId+'.json');fs.writeFileSync(file,JSON.stringify({payloadSha:sha(JSON.stringify(request)),report}));return {f,receipt,file};
}
test('Native independent result pair reuses fixed renderer/uploader and exact saved request/seat',async t=>{
 const {f,receipt,file}=nativeReturnFixture(t),before=fs.readFileSync(file);let calls=0;
 const ports={render:renderBoundedReport,upload:async args=>{calls++;const p=JSON.parse(args.json);assert.equal(p.executionRoute,'INDEPENDENT_WATCHDOG');assert.equal(p.nativeCore.selected.sourceSha,'c'.repeat(40));assert.equal(p.seat,3);assert.equal(args.seat,3);assert.equal(args.runId,'90'+f.issue.number);assert.match(args.txt,/nativeCore=/);assert.doesNotMatch(args.json+args.txt,/PRIVATE_RAW/);return {links:['verified.json','verified.txt']};}};
 assert.equal((await publishIndependentCoreSourceResultPair(f.issue,receipt,f.opts.controlRoot,{ports})).links.length,2);assert.equal(calls,1);assert.deepEqual(fs.readFileSync(file),before);
 assert.equal(await publishIndependentCoreSourceResultPair(f.issue,{...receipt,bodyDigest:'0'.repeat(64)},f.opts.controlRoot,{ports}),null);assert.equal(calls,1);
});
test('Native result delivery failure preserves original ledger and cannot replay calculation',async t=>{
 const {f,receipt,file}=nativeReturnFixture(t),before=fs.readFileSync(file);await assert.rejects(publishIndependentCoreSourceResultPair(f.issue,receipt,f.opts.controlRoot,{ports:{render:renderBoundedReport,upload:async()=>{throw Error('DELIVERY_FAILED')}}}),/DELIVERY_FAILED/);assert.deepEqual(fs.readFileSync(file),before);
});

test('28 unchanged terminal requests use one authenticated list, zero detail GETs and zero effects',async t=>{
 const f=fixture(t),base=f.issue;f.issues.length=0;
 for(let i=0;i<28;i++){const issue={...base,number:900+i};f.issues.push(issue);fs.writeFileSync(path.join(f.receipts,'independent-job-'+issue.number+'.json'),JSON.stringify({schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:issue.number,grade:'A',status:'PASS',code:'FIXTURE_READ',bodyDigest:sha(issue.body),reportPublished:true,diagnosticPublished:true}));}
 let detailGets=0,listGets=0;const run=f.opts.run;f.opts.run=(bin,args,opts)=>{if(args.some(x=>/^repos\/[^/]+\/[^/]+\/issues\/\d+$/.test(x)))detailGets++;if(args.includes('graphql'))listGets++;return run(bin,args,opts);};await pollIndependentController(f.opts);assert.equal(listGets,1);assert.equal(detailGets,0);assert.equal(f.effects,0);
});
test('new, queued, changed or incomplete requests cannot reuse a terminal snapshot',()=>{
 const issue={number:900,state:'open',title:'pc-independent-job',body:'{}',user:owner,labels:[{name:'pc-independent'}]},r={schema:'ZGMINI_INDEPENDENT_JOB_RECEIPT_V1',issueNumber:900,grade:'A',status:'PASS',bodyDigest:sha('{}')};assert.equal(canReuseTerminalIndependentIssue(issue,r),true);
 for(const patch of [{status:'RUNNING'},{status:'QUEUED',resumeAllowed:true},{grade:'B'},{bodyDigest:'0'.repeat(64)}])assert.equal(canReuseTerminalIndependentIssue(issue,{...r,...patch}),false);
 for(const patch of [{body:'changed'},{body:undefined},{user:{id:2,login:'other'}},{labels:[]},{state:'closed'}])assert.equal(canReuseTerminalIndependentIssue({...issue,...patch},r),false);
});
test('a fresh request still performs its own detail GET before its single effect',async t=>{
 const f=fixture(t);let gets=0;const run=f.opts.run;f.opts.run=(bin,args,opts)=>{if(args.includes('repos/ansqhd5774-Choi/zgmini-pc-control/issues/900'))gets++;return run(bin,args,opts);};await pollIndependentController(f.opts);assert.equal(gets,1);assert.equal(f.effects,1);await pollIndependentController(f.opts);assert.equal(gets,1);assert.equal(f.effects,1);
});

import {isIndependentControllerCandidate,independentControllerDetailFailure} from '../tools/independent-cas-watchdog-runtime.mjs';
test('authenticated non-controller inventory is excluded before detail reads; registered new work still uses exact GET',async t=>{
 const f=fixture(t),base=f.issue;f.issues.length=0;
 for(let i=0;i<28;i++)f.issues.push({...base,number:800+i,title:'pc-independent-cas-readonly'});
 f.issues.push({...base,number:830,title:'pc-watchdog-current-refresh'},{...base,number:831,title:'pc-maintenance-handoff'},
  {...base,number:832,title:'pc-independent-installed-recovery'},{...base,number:833,user:{id:2,login:'other'}},base);
 const detail=[];const run=f.opts.run;f.opts.run=(bin,args,opts)=>{const a=args.find(x=>x.startsWith('repos/ansqhd5774-Choi/zgmini-pc-control/issues/')&&/^[0-9]+$/.test(x.split('/').at(-1)));if(a)detail.push(Number(a.split('/').at(-1)));return run(bin,args,opts);};
 const first=await pollIndependentController(f.opts);assert.equal(first.status,'PASS');assert.equal(f.effects,1);assert.deepEqual(detail,[900]);
 await pollIndependentController(f.opts);assert.deepEqual(detail,[900]);assert.equal(f.effects,1);
 f.issues[0].title='pc-independent-job';const next=await pollIndependentController(f.opts);assert.equal(next.issueNumber,800);assert.deepEqual(detail,[900,800]);assert.equal(f.effects,2);
});
test('fixed identity collection remains a candidate; unrelated lane and non-owner are not candidates',()=>{
 const i={number:1,state:'open',user:owner,labels:[{name:'pc-independent'}],title:'pc-company-identity-collection'};
 assert.equal(isIndependentControllerCandidate(i),true);
 for(const title of ['pc-watchdog-current-refresh','pc-independent-cas-readonly','pc-maintenance-handoff','pc-independent-installed-recovery','unrelated'])assert.equal(isIndependentControllerCandidate({...i,title}),false);
 assert.equal(isIndependentControllerCandidate({...i,user:{id:2,login:'other'}}),false);
});
test('REST detail failure is explicit and no new claim or effect is made',async t=>{
 const f=fixture(t),run=f.opts.run;
 f.opts.run=(bin,args,opts)=>{if(args.includes('repos/ansqhd5774-Choi/zgmini-pc-control/issues/900'))throw Object.assign(Error('private diagnostic'),{stderr:'gh: API rate limit exceeded (HTTP 403)'});return run(bin,args,opts);};
 const result=await pollIndependentController(f.opts);assert.equal(result.code,'INDEPENDENT_CONTROLLER_DETAIL_RATE_LIMIT');assert.equal(result.issueNumber,900);assert.equal(f.effects,0);assert.deepEqual(fs.readdirSync(f.receipts),[]);assert.doesNotMatch(JSON.stringify(result),/private diagnostic/);
 assert.equal(independentControllerDetailFailure({stderr:'gh: Forbidden (HTTP 403)'}),'INDEPENDENT_CONTROLLER_DETAIL_UNVERIFIED');
 assert.equal(independentControllerDetailFailure({stderr:'gh: Bad Gateway (HTTP 502)'}),'INDEPENDENT_CONTROLLER_DETAIL_TRANSPORT_UNAVAILABLE');
});

import {pollIndependentResearch} from '../tools/independent-cas-operation-handlers.mjs';
test('research preparation cause survives durable receipt and failed delivery without repeating preparation',async t=>{
 const f=fixture(t,{title:'pc-independent-research'}),dataRoot=path.join(f.receipts,'data');fs.mkdirSync(dataRoot);
 f.issue.body=JSON.stringify({schema:'ZGMINI_INDEPENDENT_RESEARCH_V1',requestId:'pc-research-diagnostic-fixture-7070',sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:'a'.repeat(40),entry:'scripts/fixture.mjs',exportName:'inspect',args:[],readPaths:['missing-input.json'],packages:[],timeoutSeconds:10,checks:[]});
 let preparations=0;f.opts.executeAPort=async()=>{preparations++;return pollIndependentResearch(f.issue,{receipts:f.receipts,dataRoot,readJson:async()=>assert.fail('source must not be fetched'),launch:()=>assert.fail('child must not launch')});};
 f.failDelivery=true;await pollIndependentController(f.opts);assert.equal(preparations,1);assert.equal(f.comments.length,0);
 const file=path.join(f.receipts,'independent-job-900.json'),saved=JSON.parse(fs.readFileSync(file));assert.equal(saved.status,'BLOCKED');assert.ok(saved.operationEvidenceRef);
 f.failDelivery=false;f.opts.executeAPort=async()=>assert.fail('terminal result must never be reexecuted');await pollIndependentController(f.opts);
 const body=f.comments.find(x=>x.body.includes('OPERATION_EVIDENCE: ')).body,evidence=JSON.parse(body.split('OPERATION_EVIDENCE: ')[1].split('\n')[0]);
 assert.equal(evidence.value.stage,'READ_SCOPE');assert.deepEqual(evidence.value.cause,{code:'ENOENT',path:'missing-input.json'});assert.equal(evidence.value.executionStarted,false);assert.equal(evidence.returnContract.status,'COMPLETE');assert.equal(preparations,1);
 const count=f.comments.length;await pollIndependentController(f.opts);assert.equal(f.comments.length,count);assert.equal(preparations,1);
});