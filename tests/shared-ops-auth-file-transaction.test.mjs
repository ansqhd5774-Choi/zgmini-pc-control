import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {sharedOpsAuthFiles,sharedOpsAuthFilesV2,planSharedOpsAuthExpansion,verifySharedOpsAuthExpansionRecovery,planSharedOpsAuthInstall,verifySharedOpsAuthRecovery} from '../tools/shared-ops-install-approval.mjs';
import {backupProtectedAuthFiles,stageCasDestination,rollbackCasDestinations,verifyLateSharedAuthEvidence,selectWatchdogCasTransitionRecovery,executeLateInstallRecovery,activationReady,direct,selectVerifiedWriterSuccessor,validateWriterConfigSuccessor} from '../tools/independent-cas-install.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t,firstV2=false){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'cas-auth-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const control=path.join(root,'control'),backup=path.join(root,'backup');
 const before={},after={},bytes={};
 const digest=(root,p)=>{try{return hash(fs.readFileSync(path.join(root,p)));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
 for(const [i,p] of (firstV2?sharedOpsAuthFilesV2:sharedOpsAuthFiles).entries()){
  const file=path.join(control,p);fs.mkdirSync(path.dirname(file),{recursive:true});
  const old=Buffer.from('old:'+p),present=firstV2?p.startsWith('controller/'):i!==0;if(present)fs.writeFileSync(file,old);
  before[p]=present?hash(old):null;bytes[p]=(!firstV2&&i===1)||p.startsWith('controller/')?old:Buffer.from('new:'+p);after[p]=hash(bytes[p]);
 }
 const approval={files:after,sharedOpsAuthPreimageFiles:before,...(firstV2?{mode:'REFRESH_19_TO_19_CAS'}:{})},prior={};
 const readAuthDigest=p=>digest(control,p),authBackupDigest=p=>digest(path.join(backup,'shared-auth'),p);
 const authPlan=(firstV2?planSharedOpsAuthExpansion:planSharedOpsAuthInstall)({approval,installed:prior,readDigest:readAuthDigest,hash});
 const verifyAuth=phase=>(firstV2?verifySharedOpsAuthExpansionRecovery:verifySharedOpsAuthRecovery)({plan:authPlan,phase,readDigest:readAuthDigest,readBackupDigest:authBackupDigest});
 const written=[],transition={assertOwned(){}};
 backupProtectedAuthFiles({authPlan,readAuthDigest,authBackupDigest,verifyAuth,control,backup});
 const apply=(io=fs)=>{for(const e of authPlan.entries){if(e.action==='KEEP')continue;const file=path.join(control,e.path);stageCasDestination({d:{file,rel:e.path,bytes:bytes[e.path]},tmp:file+'.test.tmp',previousBytes:e.before===null?null:fs.readFileSync(file),transition,written,io});}};
 const rollback=()=>rollbackCasDestinations({written,transition,requestId:'test'});
 const late=()=>verifyLateSharedAuthEvidence({approval,prior,installed:{sharedOpsAuthManifest:authPlan.manifest,sharedOpsAuthManifestSha256:authPlan.manifestSha256},snapshot:{sharedOpsAuthPlan:authPlan,sharedOpsAuthPreimage:null},readDigest:readAuthDigest,readBackupDigest:authBackupDigest,hash});
 return {root,control,backup,apply,rollback,verifyAuth,late,written,approval,prior,authPlan};
}
test('protected auth real files install and preserve backup',t=>{const f=fixture(t);f.apply();assert.equal(f.verifyAuth('POSTIMAGE'),true);assert.equal(f.written.length,18);});
test('protected auth rename fault restores exact preimage',t=>{const f=fixture(t);let n=0;const io={...fs,renameSync(...args){if(++n===4)throw Error('injected rename fault');return fs.renameSync(...args);}};assert.throws(()=>f.apply(io),/injected rename fault/);assert.equal(f.written.length,3);f.rollback();assert.equal(f.verifyAuth('PREIMAGE'),true);});
test('protected auth late recovery evidence accepts installed files',t=>{const f=fixture(t);f.apply();assert.equal(f.late(),true);});
test('protected auth late recovery rejects tampered backup and live bytes',t=>{const f=fixture(t);f.apply();const p=sharedOpsAuthFiles[1],backup=path.join(f.backup,'shared-auth',p),old=fs.readFileSync(backup);fs.writeFileSync(backup,'tamper');assert.equal(f.late(),false);fs.writeFileSync(backup,old);fs.writeFileSync(path.join(f.control,p),'tamper');assert.equal(f.late(),false);});

test('protected auth post-Guardian transition requires released lease, no replay and intact evidence',t=>{
 const f=fixture(t);f.apply();
 const requestId='80720000-8072-4e7c-9a51-202612190502',sourceSha='a'.repeat(40),approvalSha256='b'.repeat(64),at='2026-12-19T12:00:00Z';
 const approval={requestId,sourceSha};
 const owner={schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',pid:123,nonce:requestId,at,requestId,targetSourceSha:sourceSha,approvalSha256};
 const journal={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId,sourceSha,at,status:'STATE_UNKNOWN',stage:'NEW_ORIGIN_VERIFIED',code:'INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED'};
 const reconciled={schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RECONCILIATION_V1',requestId,sourceSha,at,status:'PASS',code:'INDEPENDENT_CAS_LATE_HEALTH_VERIFIED',stage:'HEALTHY_AFTER_RELEASE',originalStatus:'STATE_UNKNOWN',installReexecuted:false,rotationReexecuted:false,originalJournalPreserved:true,leaseArchived:true};
 const decide=(overrides={})=>selectWatchdogCasTransitionRecovery({owner,approval,approvalSha256,ownerAlive:false,leaseAbsent:true,journal,reconciled,postimageVerified:f.late(),...overrides});
 assert.equal(decide({leaseAbsent:false}),null);
 assert.equal(decide({ownerAlive:true}),null);
 assert.equal(decide({reconciled:{...reconciled,installReexecuted:true}}),null);
 assert.equal(decide({reconciled:{...reconciled,rotationReexecuted:true}}),null);
 assert.equal(decide({reconciled:{...reconciled,leaseArchived:false}}),null);
 assert.equal(decide({reconciled:null}),null);
 assert.equal(decide(),'RECONCILED_PASS');
 fs.writeFileSync(path.join(f.backup,'shared-auth',sharedOpsAuthFiles[1]),'tamper');
 assert.equal(decide(),null);
});

import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
function lateFixture(t,firstV2=false){
 const f=fixture(t,firstV2);f.apply();
 const id='80720000-8072-4e7c-9a51-202612190502',home=path.join(f.root,'home'),maint=path.join(f.root,'maint'),repo=path.join(f.root,'repo'),control=f.control;
 const backup=home+'/backups/independent-cas-'+id,leaseDir=maint+'/leases/controller-install',archive=backup+'/completed-install-lease';
 const journal=home+'/independent-cas-install-'+id+'.json',resultFile=journal.replace(/\.json$/,'.reconciled.json'),install=home+'/INSTALL.json',script=home+'/runner-watchdog.mjs';
 const put=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,typeof v==='string'?v:JSON.stringify(v));};
 const load=p=>JSON.parse(fs.readFileSync(p,'utf8'));
 fs.mkdirSync(path.dirname(backup),{recursive:true});fs.renameSync(f.backup,backup);
 const a={...f.approval,files:{...f.approval.files},requestId:id,sourceSha:'a'.repeat(40),mode:'REFRESH_19_TO_19_CAS',receiptPathAclSha256:'b'.repeat(64),preimageManifestSha256:hash('{}'),independentControllerPolicy:{},externalRuntimeManifestPins:{}};
 for(const p of independentCasFiles){put(path.join(control,p),'cas:'+p);a.files[p]=hash('cas:'+p);}
 put(script,'watchdog');a.files['tools/runner-watchdog.mjs']=hash('watchdog');
 const expected={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:independentCasFiles.map(p=>({path:p,sha256:a.files[p]}))};
 put(install,{approvedTargetSourceSha:a.sourceSha,sha256:a.files['tools/runner-watchdog.mjs'],independentCasPolicy:{bundleManifest:expected,bundleManifestSha256:hash(JSON.stringify(expected)),receiptPathAclSha256:a.receiptPathAclSha256},independentControllerPolicy:{},externalRuntimeManifestPins:{},sharedOpsAuthManifest:f.authPlan.manifest,sharedOpsAuthManifestSha256:f.authPlan.manifestSha256});
 put(backup+'/INSTALL.json','{}');
 put(backup+'/SNAPSHOT.json',{approval:a,oldOwner:{pid:11,nonce:'old'},protectedState:{},sharedOpsAuthPlan:f.authPlan,sharedOpsAuthPreimage:null});
 put(repo+'/approvals/independent-cas-activations/'+id+'.json',a);
 put(journal,{schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId:id,sourceSha:a.sourceSha,status:'STATE_UNKNOWN',stage:'NEW_ORIGIN_VERIFIED',code:'INSTALL_NEW_RUNTIME_HEALTH_UNVERIFIED',at:new Date().toISOString()});
 const original=fs.readFileSync(journal);
 put(leaseDir+'/owner.json',{pid:11,nonce:'lease',at:new Date(fs.statSync(journal).birthtimeMs).toISOString()});
 put(leaseDir+'/RECOVERY_REQUIRED.json',{nonce:'lease',requestOwnerPid:11});
 put(home+'/receiver/owner.json',{pid:22,nonce:'new'});
 const alive=p=>[22,23,24].includes(p);
 const status=()=>({pid:22,state:fs.existsSync(leaseDir)?'PAUSED':'HEALTHY',standbyPid:23,secondStandbyPid:24,standbyReadyCount:2,standbyRole:'READY',secondStandbyRole:'READY',at:new Date().toISOString()});
 put(home+'/STATUS.json',status());
 const attest=[];
 const env={repo,home,maint,control,install,script,fs,direct,load:p=>p===home+'/STATUS.json'?status():load(p),alive,activationReady:(s,p,held)=>activationReady(s,p,held,alive),validateInstallApproval:x=>x,assertRecoveryNotStopped(){},assertCurrentRefreshExternalPins(){},protection:()=>({}),readTrustedReceiptAclDigest:()=>({sha256:a.receiptPathAclSha256}),witness:(mode,p)=>attest.push([mode,p]),wait:async()=>{},pid:process.pid,now:()=>new Date().toISOString()};
 const approvalFile=repo+'/approvals/independent-cas-activations/'+id+'.json';
 const options={automatic:true,manifestSha256:hash(fs.readFileSync(approvalFile))};
 return {f,id,home,maint,control,backup,leaseDir,archive,journal,resultFile,original,env,attest,load,approvalFile,options};
}
test('execute late recovery archives real lease and publishes immutable receipt',async t=>{
 const {id,env,leaseDir,archive,journal,resultFile,original,attest,load,options}=lateFixture(t);
 const receipt=await executeLateInstallRecovery(id,null,options,env);
 assert.equal(receipt.status,'PASS');assert.equal(receipt.installReexecuted,false);assert.equal(receipt.rotationReexecuted,false);
 assert.equal(fs.existsSync(leaseDir),false);assert.equal(fs.existsSync(archive+'/owner.json'),true);assert.equal(fs.existsSync(archive+'/RECOVERY_REQUIRED.json'),true);
 assert.deepEqual(fs.readFileSync(journal),original);assert.deepEqual(load(resultFile),receipt);assert.deepEqual(attest,[['ATTEST',22],['ATTEST',22]]);
});
for(const target of ['installed','backup'])test('late recovery rejects '+target+' tamper before lease move',async t=>{
 const x=lateFixture(t),p=sharedOpsAuthFiles[1];
 fs.writeFileSync(path.join(target==='installed'?x.control:path.join(x.backup,'shared-auth'),p),'tamper');
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_RECOVERY_SHARED_AUTH_UNVERIFIED/);
 assert.equal(fs.existsSync(x.leaseDir),true);assert.equal(fs.existsSync(x.archive),false);assert.equal(fs.existsSync(x.resultFile),false);assert.deepEqual(fs.readFileSync(x.journal),x.original);
});
test('late recovery preserves archived lease on unhealthy postrelease and resumes',async t=>{
 const x=lateFixture(t),ready=x.env.activationReady;
 x.env.activationReady=(s,p,held)=>held&&ready(s,p,held);
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_RECOVERY_POSTRELEASE_HEALTH_UNVERIFIED/);
 assert.equal(fs.existsSync(x.leaseDir),false);assert.equal(fs.existsSync(x.archive+'/owner.json'),true);assert.equal(fs.existsSync(x.resultFile),false);
 x.env.activationReady=ready;
 const r=await executeLateInstallRecovery(x.id,null,x.options,x.env);assert.equal(r.status,'PASS');assert.deepEqual(fs.readFileSync(x.journal),x.original);
});
test('late recovery receipt publication fault preserves archive and resumes',async t=>{
 const x=lateFixture(t);
 x.env.fs={...fs,linkSync(){throw Object.assign(Error('injected receipt publication failure'),{code:'EIO'});}};
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/injected receipt publication failure/);
 assert.equal(fs.existsSync(x.archive+'/RECOVERY_REQUIRED.json'),true);assert.equal(fs.existsSync(x.resultFile),false);assert.deepEqual(fs.readFileSync(x.journal),x.original);
 x.env.fs=fs;assert.equal((await executeLateInstallRecovery(x.id,null,x.options,x.env)).status,'PASS');
});
test('late recovery existing receipt is not overwritten or replayed',async t=>{
 const x=lateFixture(t),r=await executeLateInstallRecovery(x.id,null,x.options,x.env),bytes=fs.readFileSync(x.resultFile),count=x.attest.length;
 assert.deepEqual(await executeLateInstallRecovery(x.id,null,x.options,x.env),r);
 assert.deepEqual(fs.readFileSync(x.resultFile),bytes);assert.equal(x.attest.length,count);assert.deepEqual(fs.readFileSync(x.journal),x.original);
});

for(const kind of ['tampered','missing','wrong'])test('automatic late recovery rejects '+kind+' approval manifest pin before effects',async t=>{
 const x=lateFixture(t),options={...x.options};
 if(kind==='tampered')fs.appendFileSync(x.approvalFile,'\n');
 if(kind==='missing')delete options.manifestSha256;
 if(kind==='wrong')options.manifestSha256='0'.repeat(64);
 const leaseOwner=fs.readFileSync(x.leaseDir+'/owner.json'),marker=fs.readFileSync(x.leaseDir+'/RECOVERY_REQUIRED.json');
 await assert.rejects(executeLateInstallRecovery(x.id,null,options,x.env),/INSTALL_RECOVERY_MANIFEST_PIN_UNVERIFIED/);
 assert.equal(fs.existsSync(x.archive),false);assert.equal(fs.existsSync(x.resultFile),false);
 assert.deepEqual(fs.readFileSync(x.leaseDir+'/owner.json'),leaseOwner);assert.deepEqual(fs.readFileSync(x.leaseDir+'/RECOVERY_REQUIRED.json'),marker);
 assert.deepEqual(fs.readFileSync(x.journal),x.original);assert.equal(x.attest.length,0);
});

for(const target of ['installed','backup','watchdog','manifest','archive','new-lease'])test('existing recovery receipt rejects '+target+' drift without replay',async t=>{
 const x=lateFixture(t);await executeLateInstallRecovery(x.id,null,x.options,x.env);
 const bytes=fs.readFileSync(x.resultFile),count=x.attest.length,p=sharedOpsAuthFiles[1];
 if(target==='installed')fs.writeFileSync(path.join(x.control,p),'tamper');
 if(target==='backup')fs.writeFileSync(path.join(x.backup,'shared-auth',p),'tamper');
 if(target==='watchdog')fs.writeFileSync(x.env.script,'tamper');
 if(target==='manifest')fs.writeFileSync(x.env.install,'{}');
 if(target==='archive')fs.rmSync(x.archive,{recursive:true});
 if(target==='new-lease')fs.mkdirSync(x.leaseDir,{recursive:true});
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env));
 assert.deepEqual(fs.readFileSync(x.resultFile),bytes);assert.deepEqual(fs.readFileSync(x.journal),x.original);assert.equal(x.attest.length,count);
});

for(const kind of ['duplicate-pid','dead-standby','wrong-role','stale-status','future-status','wrong-state','wrong-count'])test('production activation predicate rejects '+kind+' after lease archive',async t=>{
 const x=lateFixture(t),load=x.env.load;
 x.env.load=p=>{
  const s=load(p);if(p!==x.home+'/STATUS.json'||fs.existsSync(x.leaseDir))return s;
  if(kind==='duplicate-pid')s.secondStandbyPid=s.standbyPid;
  if(kind==='dead-standby')s.secondStandbyPid=99;
  if(kind==='wrong-role')s.secondStandbyRole='STARTING';
  if(kind==='stale-status')s.at=new Date(Date.now()-60000).toISOString();
  if(kind==='future-status')s.at=new Date(Date.now()+60000).toISOString();
  if(kind==='wrong-state')s.state='PAUSED';
  if(kind==='wrong-count')s.standbyReadyCount=1;
  return s;
 };
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_RECOVERY_POSTRELEASE_HEALTH_UNVERIFIED/);
 assert.equal(fs.existsSync(x.leaseDir),false);assert.equal(fs.existsSync(x.archive),true);assert.equal(fs.existsSync(x.resultFile),false);assert.deepEqual(fs.readFileSync(x.journal),x.original);
 x.env.load=load;assert.equal((await executeLateInstallRecovery(x.id,null,x.options,x.env)).status,'PASS');
});

for(const kind of ['hardlink','directory','parent-alias'])test('production direct rejects '+kind+' before recovery effects',async t=>{
 const x=lateFixture(t);
 if(kind==='hardlink')fs.linkSync(x.approvalFile,x.approvalFile+'.alias');
 if(kind==='directory'){fs.unlinkSync(x.approvalFile);fs.mkdirSync(x.approvalFile);}
 if(kind==='parent-alias'){
  const parent=path.dirname(x.approvalFile),moved=parent+'-real';
  fs.renameSync(parent,moved);fs.symlinkSync(moved,parent,process.platform==='win32'?'junction':'dir');
 }
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_(PATH|PARENT)_ALIAS/);
 assert.equal(fs.existsSync(x.leaseDir),true);assert.equal(fs.existsSync(x.archive),false);assert.equal(fs.existsSync(x.resultFile),false);assert.deepEqual(fs.readFileSync(x.journal),x.original);assert.equal(x.attest.length,0);
});

for(const kind of ['valid','no-match','ambiguous','non-source','non-writer'])test('automatic recovery Writer successor '+kind,async t=>{
 const x=lateFixture(t),config='E:/ZGmini/data/pc-writer/config.json',before=Buffer.from(JSON.stringify({source:'a'.repeat(40),enabled:true})),head='b'.repeat(40);
 const current=Buffer.from(JSON.stringify({source:head,enabled:kind!=='non-source'})),expectedBefore=hash(before);
 const snapshotFile=x.backup+'/SNAPSHOT.json',snapshot=x.load(snapshotFile);
 snapshot.protectedState={[config]:expectedBefore,other:'unchanged'};fs.writeFileSync(snapshotFile,JSON.stringify(snapshot));
 x.env.protection=()=>({[config]:hash(current),other:kind==='non-writer'?'changed':'unchanged'});
 const ids=['80720000-8072-4e7c-9a51-202612190503','80720000-8072-4e7c-9a51-202612190504'],manifest='c'.repeat(64);
 const proof=(id,installAt)=>validateWriterConfigSuccessor({requestId:id,before,current,expectedBefore,preimage:{requestId:id,originalConfigSha256:expectedBefore,head:'a'.repeat(40),manifestSha256:manifest},provenance:{schema:'ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1',requestId:id,baseHead:'a'.repeat(40),manifestSha:manifest,preparedLocalSha:head},receipt:{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:id,status:kind==='no-match'?'FAILED':'SUCCEEDED',code:'WRITER_B_INSTALLED_VERIFIED',writerManifestSha256:manifest,writerSourceSha:head},head,finalizedAt:new Date(Date.parse(installAt)+1000).toISOString(),installAt});
 x.env.automaticWriterSuccessor=(snap,original)=>selectVerifiedWriterSuccessor(kind==='ambiguous'?ids:ids.slice(0,1),id=>proof(id,original.at));
 x.env.writerConfigSuccessorEvidence=(snap,id,at)=>proof(id,at);
 if(kind==='valid'){
  const receipt=await executeLateInstallRecovery(x.id,null,x.options,x.env);
  assert.equal(receipt.status,'PASS');assert.equal(receipt.writerConfigSuccessor.requestId,ids[0]);assert.equal(receipt.writerConfigSuccessor.afterSha256,hash(current));
 }else{
  await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_RECOVERY_(WRITER_SUCCESSOR_UNVERIFIED|PROTECTION_DRIFT)/);
  assert.equal(fs.existsSync(x.leaseDir),true);assert.equal(fs.existsSync(x.archive),false);assert.equal(fs.existsSync(x.resultFile),false);assert.equal(x.attest.length,0);
 }
 assert.deepEqual(fs.readFileSync(x.journal),x.original);
});

test('first V2 real files create 30 and preserve controller',t=>{
 const f=fixture(t,true);f.apply();assert.equal(f.written.length,30);assert.equal(f.verifyAuth('POSTIMAGE'),true);
});
for(const fault of [4,15,30])test('first V2 rename fault '+fault+' restores exact absent preimage',t=>{
 const f=fixture(t,true);let n=0;
 const io={...fs,renameSync(...args){if(++n===fault)throw Error('injected V2 rename fault');return fs.renameSync(...args);}};
 assert.throws(()=>f.apply(io),/injected V2 rename fault/);
 assert.equal(f.written.length,fault-1);f.rollback();assert.equal(f.verifyAuth('PREIMAGE'),true);
 for(const e of f.authPlan.entries)assert.equal(fs.existsSync(path.join(f.control,e.path)),e.action==='KEEP');
});

import {verifyPriorAdmissionAuth} from '../tools/independent-cas-install.mjs';
for(const firstV2 of [false,true])test('prior admission auth verifies real postimage and rejects drift V2='+firstV2,t=>{
 const f=fixture(t,firstV2);f.apply();
 const priorFile=path.join(f.backup,'INSTALL.json');fs.writeFileSync(priorFile,'{}');
 const approval={...f.approval,preimageManifestSha256:hash('{}')};
 const installed={sharedOpsAuthManifest:f.authPlan.manifest,sharedOpsAuthManifestSha256:f.authPlan.manifestSha256};
 const snapshot={sharedOpsAuthPlan:f.authPlan,sharedOpsAuthPreimage:null};
 const verify=(overrides={})=>verifyPriorAdmissionAuth({approval,installed,snapshot,backup:f.backup,control:f.control,...overrides});
 assert.equal(verify(),true);
 assert.equal(verify({snapshot:{...snapshot,sharedOpsAuthPlan:null}}),false);
 assert.equal(verify({installed:{...installed,sharedOpsAuthManifestSha256:'0'.repeat(64)}}),false);
 const keep=f.authPlan.entries.find(e=>e.action==='KEEP'),file=path.join(f.backup,'shared-auth',keep.path),old=fs.readFileSync(file);
 fs.writeFileSync(file,'tampered');assert.equal(verify(),false);fs.writeFileSync(file,old);assert.equal(verify(),true);
 const live=path.join(f.control,keep.path),liveOld=fs.readFileSync(live);fs.writeFileSync(live,'tampered');assert.equal(verify(),false);fs.writeFileSync(live,liveOld);
 fs.writeFileSync(priorFile,'{ }');assert.equal(verify(),false);
});

test('first V2 late recovery archives lease and preserves immutable receipt without replay',async t=>{
 const x=lateFixture(t,true);
 assert.equal(x.f.authPlan.entries.filter(e=>e.action==='CREATE').length,30);
 assert.equal(x.f.authPlan.entries.filter(e=>e.action==='KEEP').length,1);
 const r=await executeLateInstallRecovery(x.id,null,x.options,x.env);
 assert.equal(r.status,'PASS');assert.equal(r.installReexecuted,false);assert.equal(r.rotationReexecuted,false);
 assert.equal(fs.existsSync(x.leaseDir),false);assert.equal(fs.existsSync(x.archive+'/owner.json'),true);
 assert.deepEqual(fs.readFileSync(x.journal),x.original);
 const bytes=fs.readFileSync(x.resultFile),count=x.attest.length;
 assert.deepEqual(await executeLateInstallRecovery(x.id,null,x.options,x.env),r);
 assert.deepEqual(fs.readFileSync(x.resultFile),bytes);assert.equal(x.attest.length,count);
});
for(const target of ['created-live','created-backup','keep-live','keep-backup'])test('first V2 late recovery rejects '+target+' drift before lease move',async t=>{
 const x=lateFixture(t,true),entry=x.f.authPlan.entries.find(e=>e.action===(target.startsWith('created')?'CREATE':'KEEP'));
 const file=path.join(target.endsWith('live')?x.control:path.join(x.backup,'shared-auth'),entry.path);
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'tampered');
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_RECOVERY_SHARED_AUTH_UNVERIFIED/);
 assert.equal(fs.existsSync(x.leaseDir),true);assert.equal(fs.existsSync(x.archive),false);assert.equal(fs.existsSync(x.resultFile),false);
 assert.deepEqual(fs.readFileSync(x.journal),x.original);
});
test('first V2 late recovery resumes after postrelease health failure',async t=>{
 const x=lateFixture(t,true),ready=x.env.activationReady;
 x.env.activationReady=(s,p,held)=>held&&ready(s,p,held);
 await assert.rejects(executeLateInstallRecovery(x.id,null,x.options,x.env),/INSTALL_RECOVERY_POSTRELEASE_HEALTH_UNVERIFIED/);
 assert.equal(fs.existsSync(x.archive+'/owner.json'),true);assert.equal(fs.existsSync(x.resultFile),false);
 x.env.activationReady=ready;
 assert.equal((await executeLateInstallRecovery(x.id,null,x.options,x.env)).status,'PASS');
 assert.deepEqual(fs.readFileSync(x.journal),x.original);
});

test('first V2 activation postimage verification detects late backup drift',t=>{
 const f=fixture(t,true);f.apply();assert.equal(f.verifyAuth('POSTIMAGE'),true);
 const keep=f.authPlan.entries.find(e=>e.action==='KEEP');
 fs.writeFileSync(path.join(f.backup,'shared-auth',keep.path),'late drift');
 assert.equal(f.verifyAuth('POSTIMAGE'),false);
});
