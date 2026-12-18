import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {NATIVE_DUPLICATE_SCHEMA,NATIVE_DUPLICATE_AFTER,NATIVE_DUPLICATE_ENTRY,NATIVE_STATUS_SCHEMA,NATIVE_STATUS_AFTER,NATIVE_STATUS_ENTRY,NATIVE_ORIGIN_SCHEMA,NATIVE_ORIGIN_AFTER,NATIVE_ORIGIN_ENTRY,nativeSidecarEntrySha256,V3_AFTER,TARGET,sha256,validateManifest,verifyCandidateBytes,verifyObservation,applyOneFile} from './contract.mjs';
import {classifyProtectedSidecarSnapshot,projectSidecarBManifestPreimageReadonly} from './operating-probe.mjs';
import {validateArchive6876OwnerRequest,archive6876Terminal,attestArchive6876Closure} from './public-native-duplicate-owner-b-6876.mjs';
const bytes=fs.readFileSync(new URL('./approved/archive-run-native-aware-6876.mjs',import.meta.url));
const manifest=()=>({schema:NATIVE_DUPLICATE_SCHEMA,status:'APPROVED_B',requestId:'11111111-1111-4111-8111-111111111111',target:TARGET,beforeSha256:V3_AFTER,afterSha256:NATIVE_DUPLICATE_AFTER,approvedContentSha256:NATIVE_DUPLICATE_AFTER,approvedSourceSha:'a'.repeat(40),installedHead:'b'.repeat(40),installedConfigSource:'b'.repeat(40),taskDefinitionSha256:'c'.repeat(64),wrapperSha256:'d'.repeat(64),allowProviderCalls:false,allowDbChanges:false,allowD1Writes:false,allowTaskChanges:false,runCount:1});
const observed=m=>({target:TARGET,regularFile:true,realPathMatches:true,beforeSha256:V3_AFTER,head:m.installedHead,configSource:m.installedConfigSource,taskDefinitionSha256:m.taskDefinitionSha256,wrapperSha256:m.wrapperSha256,active:false,leaseOwned:true,sharedInstallLockOwned:true,sourceApproved:true,nativeEntrySha256:NATIVE_DUPLICATE_ENTRY});
const statusManifest=()=>({...manifest(),schema:NATIVE_STATUS_SCHEMA,beforeSha256:NATIVE_DUPLICATE_AFTER,afterSha256:NATIVE_STATUS_AFTER,approvedContentSha256:NATIVE_STATUS_AFTER});
const statusBytes=fs.readFileSync(new URL('./approved/archive-run-native-aware-6876-v5.mjs',import.meta.url));
const originManifest=()=>({...manifest(),schema:NATIVE_ORIGIN_SCHEMA,beforeSha256:NATIVE_STATUS_AFTER,afterSha256:NATIVE_ORIGIN_AFTER,approvedContentSha256:NATIVE_ORIGIN_AFTER});
const originBytes=fs.readFileSync(new URL('./approved/archive-run-native-aware-6876-v6.mjs',import.meta.url));
test('actual operating probe factory reads the fixed entry for all reviewed Native schemas before classification',()=>{
 const source=fs.readFileSync(new URL('./operating-probe.mjs',import.meta.url),'utf8');
 const match=/export function createOperatingSidecarProbe\([\s\S]+?\n}/.exec(source);assert.ok(match);
 for(const m of [manifest(),statusManifest(),originManifest()]){
  const entry=nativeSidecarEntrySha256(m.schema),reads=[];
  const context={process:{platform:'win32'},need:(ok,code)=>assert.ok(ok,code),path,nativeSidecarEntrySha256,
   observedHead:()=>m.installedHead,configSource:()=>m.installedConfigSource,taskXML:()=>m.taskDefinitionSha256,
   WRITER:'E:\\ZGmini\\data\\pc-writer',WRAPPER:'fixed-wrapper',TARGET,SHARED_LOCK:'fixed-lock',DATA:'fixed-data',
   fileBytes:file=>{reads.push(file);return {digest:file==='fixed-wrapper'?m.wrapperSha256:file===TARGET?m.beforeSha256:entry};},sha256:b=>b.digest,
   taskQuiet:()=>true,sidecarActive:()=>false,maintenanceLockStatus:()=>({held:false}),fs:{readFileSync:()=>m.requestId},classifyProtectedSidecarSnapshot};
  const factory=vm.runInNewContext('('+match[0].replace('export function','function')+')',context);
  const out=factory({manifest:m,requestId:m.requestId,sourceApproved:true})();
  assert.equal(out.nativeEntrySha256,entry);assert.equal(out.beforeSha256,m.beforeSha256);
  assert.ok(reads.includes('E:\\ZGmini\\data\\pc-writer\\core-release-entry.mjs'));
 }
});
test('V6 accepts only the exact V5 successor and keeps the entire historical Legacy branch byte-identical',()=>{
 const m=originManifest();assert.equal(validateManifest(m),m);assert.deepEqual(verifyCandidateBytes(m,originBytes),originBytes);
 assert.equal(sha256(originBytes),NATIVE_ORIGIN_AFTER);assert.equal(sha256(statusBytes),NATIVE_STATUS_AFTER);
 const marker='  const cfg=approvedCheck();';
 assert.equal(originBytes.toString().slice(originBytes.indexOf(marker)),statusBytes.toString().slice(statusBytes.indexOf(marker)));
 for(const delta of [{beforeSha256:NATIVE_DUPLICATE_AFTER},{afterSha256:NATIVE_STATUS_AFTER},{allowDbChanges:true},{runCount:2}])assert.throws(()=>validateManifest({...m,...delta}));
 assert.throws(()=>verifyCandidateBytes(m,statusBytes));
 const s={head:m.installedHead,configSource:m.installedConfigSource,taskDefinitionSha256:m.taskDefinitionSha256,wrapperSha256:m.wrapperSha256,targetSha256:NATIVE_STATUS_AFTER,clean:true,sourceApproved:true,coreQuiet:true,sidecarActive:false,maintenanceBusy:false,lockOwner:m.requestId,nativeEntrySha256:NATIVE_ORIGIN_ENTRY};
 assert.equal(projectSidecarBManifestPreimageReadonly(s).code,'CNN_B_V6_PREIMAGE_PINS_COLLECTED');
 assert.equal(verifyObservation(m,classifyProtectedSidecarSnapshot(s,m,m.requestId)).nativeEntrySha256,NATIVE_ORIGIN_ENTRY);
 assert.throws(()=>classifyProtectedSidecarSnapshot({...s,nativeEntrySha256:NATIVE_STATUS_ENTRY},m,m.requestId));
});
test('V6 exact CAS/readback and failure rollback use the existing one-shot transaction',async()=>{
 const m=originManifest(),o={...observed(m),beforeSha256:m.beforeSha256,nativeEntrySha256:NATIVE_ORIGIN_ENTRY};
 for(const fail of [false,true]){
  let current=m.beforeSha256,claimed=0,restored=0;
  const io={acquire:async()=>{},observe:async()=>o,claimOnce:async()=>claimed++,backup:async()=>{},
   atomicReplace:async b=>{assert.deepEqual(b,originBytes);current=m.afterSha256;},readbackSha256:async()=>fail&&current===m.afterSha256?'e'.repeat(64):current,
   restoreBackup:async h=>{current=h;restored++;},release:async()=>{}};
  if(fail)await assert.rejects(applyOneFile(m,originBytes,io),{code:'SIDECAR_B_READBACK_STOP'});
  else assert.equal((await applyOneFile(m,originBytes,io)).status,'APPLIED_SOURCE_ONLY');
  assert.equal(claimed,1);assert.equal(restored,Number(fail));assert.equal(current,fail?m.beforeSha256:m.afterSha256);
 }
});
test('V5 is exactly V4 with the reviewed Native entry pin replaced; historical V4 remains valid',()=>{
 const m=statusManifest();assert.equal(validateManifest(m),m);assert.deepEqual(verifyCandidateBytes(m,statusBytes),statusBytes);
 assert.equal(sha256(statusBytes),NATIVE_STATUS_AFTER);assert.equal(sha256(bytes),NATIVE_DUPLICATE_AFTER);
 assert.equal(statusBytes.toString().replace(NATIVE_STATUS_ENTRY,NATIVE_DUPLICATE_ENTRY),bytes.toString());
 for(const delta of [{beforeSha256:V3_AFTER},{afterSha256:NATIVE_DUPLICATE_AFTER},{allowDbChanges:true},{allowTaskChanges:true},{runCount:2}])assert.throws(()=>validateManifest({...m,...delta}));
 assert.throws(()=>verifyCandidateBytes(m,bytes));assert.throws(()=>verifyCandidateBytes(m,Buffer.concat([statusBytes,Buffer.from('// changed')])));
});
test('V5 actual preimage projection recognizes only reviewed V4 bytes and requires the corrected entry',()=>{
 const m=statusManifest(),s={head:m.installedHead,configSource:m.installedConfigSource,taskDefinitionSha256:m.taskDefinitionSha256,wrapperSha256:m.wrapperSha256,targetSha256:NATIVE_DUPLICATE_AFTER,clean:true,sourceApproved:true,coreQuiet:true,sidecarActive:false,maintenanceBusy:false,lockOwner:m.requestId,nativeEntrySha256:NATIVE_STATUS_ENTRY};
 assert.equal(projectSidecarBManifestPreimageReadonly(s).code,'CNN_B_V5_PREIMAGE_PINS_COLLECTED');
 assert.equal(verifyObservation(m,classifyProtectedSidecarSnapshot(s,m,m.requestId)).nativeEntrySha256,NATIVE_STATUS_ENTRY);
 for(const delta of [{nativeEntrySha256:NATIVE_DUPLICATE_ENTRY},{targetSha256:V3_AFTER},{coreQuiet:false},{lockOwner:'other'}])assert.throws(()=>classifyProtectedSidecarSnapshot({...s,...delta},m,m.requestId));
 assert.equal(projectSidecarBManifestPreimageReadonly({...s,targetSha256:'e'.repeat(64)}).status,'STATE_UNKNOWN');
});
test('V5 reuses exact one-shot backup/CAS/readback and restores V4 after a failed readback',async()=>{
 const m=statusManifest(),o={...observed(m),beforeSha256:m.beforeSha256,nativeEntrySha256:NATIVE_STATUS_ENTRY};
 for(const failReadback of [false,true]){
  let current=m.beforeSha256,claimed=0,restored=0,released=0;
  const io={acquire:async()=>{},observe:async()=>o,claimOnce:async()=>claimed++,backup:async hash=>assert.equal(hash,m.beforeSha256),
   atomicReplace:async(b,before,after)=>{assert.deepEqual(b,statusBytes);assert.equal(current,before);current=after;},
   readbackSha256:async()=>failReadback&&current===m.afterSha256?'f'.repeat(64):current,
   restoreBackup:async hash=>{restored++;current=hash;},release:async()=>released++};
  if(failReadback)await assert.rejects(applyOneFile(m,statusBytes,io),{code:'SIDECAR_B_READBACK_STOP'});
  else assert.equal((await applyOneFile(m,statusBytes,io)).status,'APPLIED_SOURCE_ONLY');
  assert.equal(current,failReadback?m.beforeSha256:m.afterSha256);assert.equal(claimed,1);assert.equal(restored,Number(failReadback));assert.equal(released,1);
 }
});
test('V4 accepts only the exact reviewed successor of installed V3, not arbitrary replacement logic',()=>{
 const m=manifest();assert.equal(validateManifest(m),m);assert.equal(sha256(bytes),NATIVE_DUPLICATE_AFTER);assert.deepEqual(verifyCandidateBytes(m,bytes),bytes);
 for(const delta of [{beforeSha256:'e'.repeat(64)},{afterSha256:'e'.repeat(64),approvedContentSha256:'e'.repeat(64)},{allowDbChanges:true},{allowTaskChanges:true},{target:'other'},{runCount:2}])assert.throws(()=>validateManifest({...m,...delta}));
 assert.throws(()=>verifyCandidateBytes(m,Buffer.concat([bytes,Buffer.from('// changed')])));
});
test('V4 needs the exact installed new native entry before any one-shot installation claim',async()=>{
 const m=manifest(),o=observed(m);assert.equal(verifyObservation(m,o),o);
 for(const value of [undefined,null,'f'.repeat(64)])assert.throws(()=>verifyObservation(m,{...o,nativeEntrySha256:value}));
 let claimed=0;const io={acquire:async()=>{},observe:async()=>({...o,nativeEntrySha256:'f'.repeat(64)}),claimOnce:async()=>claimed++,backup:async()=>assert.fail('backup'),atomicReplace:async()=>assert.fail('replace'),readbackSha256:async()=>assert.fail('readback'),restoreBackup:async()=>assert.fail('restore'),release:async()=>{}};
 await assert.rejects(applyOneFile(m,bytes,io),{code:'SIDECAR_B_NATIVE_ENTRY_STOP'});assert.equal(claimed,0);
});
test('V4 operating probe retains source, Task, wrapper, natural idle and shared lock requirements',()=>{
 const m=manifest(),s={head:m.installedHead,configSource:m.installedConfigSource,taskDefinitionSha256:m.taskDefinitionSha256,wrapperSha256:m.wrapperSha256,targetSha256:V3_AFTER,clean:true,sourceApproved:true,coreQuiet:true,sidecarActive:false,maintenanceBusy:false,lockOwner:m.requestId,nativeEntrySha256:NATIVE_DUPLICATE_ENTRY};
 assert.equal(verifyObservation(m,classifyProtectedSidecarSnapshot(s,m,m.requestId)).nativeEntrySha256,NATIVE_DUPLICATE_ENTRY);
 for(const delta of [{coreQuiet:false},{sidecarActive:true},{maintenanceBusy:true},{lockOwner:'other'},{clean:false},{nativeEntrySha256:'e'.repeat(64)}])assert.throws(()=>classifyProtectedSidecarSnapshot({...s,...delta},m,m.requestId));
 const r=projectSidecarBManifestPreimageReadonly({...s,targetSha256:V3_AFTER});assert.equal(r.code,'CNN_B_V4_PREIMAGE_PINS_COLLECTED');assert.equal(r.operationalWrites,0);
});
function isolatedRun(native,cfg={coreRelease:{}},failSource=false,candidate=bytes){
 const source=candidate.toString('utf8'),start=source.indexOf('export async function run('),end=source.indexOf('\nif(process.argv[1]',start);
 assert.ok(start>0&&end>start);let dbOpened=0,checked=0,inspected=0;
 const context={Object,Date,Error,JSON,APPROVED:'c8ed53a3991212dd1778742cda8a86ac133e0796',HOME:'fixed-home',out:'fixed-last-run.json',path,fs:{existsSync:()=>false},fileOrNull:()=>cfg,
  nativeArchiveDisposition6876:async()=>{inspected++;return native;},approvedCheck:()=>{checked++;if(failSource)throw Error('SOURCE_SHA_CHANGED');return cfg;},activeCycle:()=>false,
  DatabaseSync:class{constructor(){dbOpened++;throw Error('FIXTURE_NO_DB');}}};
 const run=vm.runInNewContext('('+source.slice(start,end).replace('export async function run','async function run')+')',context);
 return {run,counts:()=>({dbOpened,checked,inspected})};
}
test('V6 preserves the real Native failed predicate before the unrelated Legacy source check',async()=>{
 const x=isolatedRun({status:'BLOCKED',code:'ARCHIVE_NATIVE_COMPLETION_NOT_VERIFIED'},{coreRelease:{}},true,originBytes);
 const r=await x.run();assert.equal(r.status,'BLOCKED');assert.equal(r.reason,'ARCHIVE_NATIVE_COMPLETION_NOT_VERIFIED');
 assert.deepEqual(x.counts(),{dbOpened:0,checked:0,inspected:1});
 const privateError=await isolatedRun({status:'BLOCKED',code:'PRIVATE_VALUE'},{coreRelease:{}},true,originBytes).run();
 assert.equal(privateError.reason,'ARCHIVE_NATIVE_INVOCATION_UNVERIFIED');
});
test('V6 selection alone cannot grant retirement; Legacy and dry-run still enforce their original source guard',async()=>{
 for(const dryRun of [false,true]){
  const x=isolatedRun({status:'BLOCKED',code:'ARCHIVE_CORE_RECEIPT_CHANGED'},dryRun?{coreRelease:{}}:{},true,originBytes);
  const r=await x.run({dryRun});assert.equal(r.reason,'SOURCE_SHA_CHANGED');assert.equal(x.counts().dbOpened,0);
 }
 const x=isolatedRun({status:'RETIRED_NATIVE_DUPLICATE',checkedHistoryProduction:'NOT_PRODUCED'},{coreRelease:{}},true,originBytes);
 assert.equal((await x.run()).status,'RETIRED_NATIVE_DUPLICATE');assert.equal(x.counts().checked,0);assert.equal(x.counts().dbOpened,0);
});
test('same-invocation Native success returns distinct retirement before old source guard and opens no DB',async()=>{
 const x=isolatedRun({status:'RETIRED_NATIVE_DUPLICATE',coreCycleId:'fixed-cycle',checkedHistoryProduction:'NOT_PRODUCED',historicalDataPreserved:true,databaseWrites:0,d1Writes:0});
 const result=await x.run();assert.equal(result.status,'RETIRED_NATIVE_DUPLICATE');assert.equal(result.publication,'VERIFIED_BY_NATIVE_CORE');
 assert.equal(result.checkedHistoryProduction,'NOT_PRODUCED');assert.deepEqual(x.counts(),{dbOpened:0,checked:0,inspected:1});
});
test('unknown Native cannot suppress failure or fall through to a DB write',async()=>{
 const x=isolatedRun({status:'BLOCKED'});const result=await x.run();assert.equal(result.status,'BLOCKED');assert.equal(result.reason,'ARCHIVE_NATIVE_INVOCATION_UNVERIFIED');assert.equal(x.counts().dbOpened,0);
});
test('historical Legacy source failure remains visible, with no fake LOCAL_STORED',async()=>{
 const x=isolatedRun({status:'BLOCKED'},{},true);const result=await x.run();assert.equal(result.status,'BLOCKED');assert.equal(result.reason,'SOURCE_SHA_CHANGED');assert.equal(x.counts().dbOpened,0);
});
test('dry-run keeps original V3 source check and never invokes the Native consumer',async()=>{
 const x=isolatedRun({status:'RETIRED_NATIVE_DUPLICATE'},{},true);const result=await x.run({dryRun:true});assert.equal(result.status,'BLOCKED');assert.equal(result.reason,'SOURCE_SHA_CHANGED');assert.equal(x.counts().inspected,0);
});
function requestContext(){
 const request={schema:'ZGMINI_ARCHIVE_NATIVE_DUPLICATE_OWNER_B_V1',requestId:'11111111-1111-4111-8111-111111111111',controlSha:'a'.repeat(40),manifestPath:'approvals/sidecar-b/6876-native-duplicate-20261218.json',manifestSha256:'b'.repeat(64)};
 return {repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088}},identity:{id:327938088,login:'ansqhd5774-Choi'},issue:{number:999,title:'cnn-sidecar-onefile-b-install',state:'open',user:{id:327938088,login:'ansqhd5774-Choi'},labels:[{name:'pc-writer-b-install'}],body:JSON.stringify(request)},head:request.controlSha,number:999};
}
test('public Owner B requires actual owner/repository/Issue identity and exact committed request, not a consent flag',()=>{
 const c=requestContext();assert.equal(validateArchive6876OwnerRequest(c).controlSha,c.head);
 for(const delta of [{identity:{id:1,login:'attacker'}},{repository:{...c.repository,private:true}},{head:'c'.repeat(40)},{issue:{...c.issue,state:'closed'}},{issue:{...c.issue,labels:[]}},{issue:{...c.issue,user:{id:1,login:'attacker'}}}])assert.throws(()=>validateArchive6876OwnerRequest({...c,...delta}));
 for(const delta of [{command:'whoami'},{manifestPath:'../other'},{schema:'OTHER'},{requestId:'../../escape'},{approved:true}])assert.throws(()=>validateArchive6876OwnerRequest({...c,issue:{...c.issue,body:JSON.stringify({...JSON.parse(c.issue.body),...delta})}}));
});
test('Owner B accepts only the fixed V5 approval path in addition to historical V4',()=>{
 const c=requestContext(),r=JSON.parse(c.issue.body);r.manifestPath='approvals/sidecar-b/6876-native-status-20261218.json';c.issue.body=JSON.stringify(r);
 assert.equal(validateArchive6876OwnerRequest(c).manifestPath,r.manifestPath);
 r.manifestPath+='x';c.issue.body=JSON.stringify(r);assert.throws(()=>validateArchive6876OwnerRequest(c));
});
test('Owner B V6 approval uses its one fixed path and retains owner, source and request checks',()=>{
 const c=requestContext(),r=JSON.parse(c.issue.body);r.manifestPath='approvals/sidecar-b/6876-native-origin-20261218.json';c.issue.body=JSON.stringify(r);
 assert.equal(validateArchive6876OwnerRequest(c).manifestPath,r.manifestPath);
 r.manifestPath+='x';c.issue.body=JSON.stringify(r);assert.throws(()=>validateArchive6876OwnerRequest(c));
});
test('terminal classifier preserves rollback readback and lease failures as recovery, not clean rollback',()=>{
 assert.equal(archive6876Terminal(), 'BLOCKED');
 assert.equal(archive6876Terminal({replacementAttempted:true}),'STATE_UNKNOWN');
 assert.equal(archive6876Terminal({replacementAttempted:true,rollbackVerified:true}),'ROLLED_BACK');
 assert.equal(archive6876Terminal({replacementAttempted:true,rollbackVerified:true,errorCode:'SIDECAR_B_RECOVERY_UNVERIFIED_STOP'}),'RECOVERY_REQUIRED');
 assert.equal(archive6876Terminal({leaseReleaseFailed:true}),'RECOVERY_REQUIRED');
});
test('actual operator import closure is complete and checks every module before evaluating it',()=>{
 const readLocal=rel=>fs.readFileSync(new URL('../'+rel,import.meta.url));
 const proof=attestArchive6876Closure('a'.repeat(40),{readLocal,readPinned:readLocal});
 assert.equal(proof.status,'VERIFIED');assert.ok(proof.files.includes('r17-writer-b/r17-b-claim.mjs'));
 assert.ok(proof.files.includes('r17-writer-b/r17-b-windows-probe.js'));assert.ok(proof.files.length<40);
 assert.throws(()=>attestArchive6876Closure('a'.repeat(40),{readLocal,readPinned:()=>Buffer.from('changed')}),{code:'ARCHIVE_6876_LOCAL_SOURCE_DRIFT'});
});
