import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {sharedOpsAuthFiles,planSharedOpsAuthInstall,verifySharedOpsAuthRecovery} from '../tools/shared-ops-install-approval.mjs';
import {backupProtectedAuthFiles,stageCasDestination,rollbackCasDestinations,verifyLateSharedAuthEvidence,selectWatchdogCasTransitionRecovery} from '../tools/independent-cas-install.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'cas-auth-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const control=path.join(root,'control'),backup=path.join(root,'backup');
 const before={},after={},bytes={};
 const digest=(root,p)=>{try{return hash(fs.readFileSync(path.join(root,p)));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
 for(const [i,p] of sharedOpsAuthFiles.entries()){
  const file=path.join(control,p);fs.mkdirSync(path.dirname(file),{recursive:true});
  const old=Buffer.from('old:'+p);if(i!==0)fs.writeFileSync(file,old);
  before[p]=i===0?null:hash(old);bytes[p]=i===1||p.startsWith('controller/')?old:Buffer.from('new:'+p);after[p]=hash(bytes[p]);
 }
 const approval={files:after,sharedOpsAuthPreimageFiles:before},prior={};
 const readAuthDigest=p=>digest(control,p),authBackupDigest=p=>digest(path.join(backup,'shared-auth'),p);
 const authPlan=planSharedOpsAuthInstall({approval,installed:prior,readDigest:readAuthDigest,hash});
 const verifyAuth=phase=>verifySharedOpsAuthRecovery({plan:authPlan,phase,readDigest:readAuthDigest,readBackupDigest:authBackupDigest});
 const written=[],transition={assertOwned(){}};
 backupProtectedAuthFiles({authPlan,readAuthDigest,authBackupDigest,verifyAuth,control,backup});
 const apply=(io=fs)=>{for(const e of authPlan.entries){if(e.action==='KEEP')continue;const file=path.join(control,e.path);stageCasDestination({d:{file,rel:e.path,bytes:bytes[e.path]},tmp:file+'.test.tmp',previousBytes:e.before===null?null:fs.readFileSync(file),transition,written,io});}};
 const rollback=()=>rollbackCasDestinations({written,transition,requestId:'test'});
 const late=()=>verifyLateSharedAuthEvidence({approval,prior,installed:{sharedOpsAuthManifest:authPlan.manifest,sharedOpsAuthManifestSha256:authPlan.manifestSha256},snapshot:{sharedOpsAuthPlan:authPlan,sharedOpsAuthPreimage:null},readDigest:readAuthDigest,readBackupDigest:authBackupDigest,hash});
 return {control,backup,apply,rollback,verifyAuth,late,written};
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
