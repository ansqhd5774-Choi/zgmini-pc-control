import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {sharedOpsAuthFiles,planSharedOpsAuthInstall,verifySharedOpsAuthRecovery} from '../tools/shared-ops-install-approval.mjs';
import {backupProtectedAuthFiles,stageCasDestination,rollbackCasDestinations,verifyLateSharedAuthEvidence} from '../tools/independent-cas-install.mjs';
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
