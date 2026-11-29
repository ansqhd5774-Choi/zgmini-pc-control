import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {observeLocalCas} from '../tools/independent-cas-local-observation.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const nonce='12345678-1234-4234-8234-123456789abc';
const created='20261129120000.123456+000',session='1',sid='S-1-5-21-100';
function fixture(t){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'local-cas-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'tools'));fs.mkdirSync(path.join(root,'leases','receiver'),{recursive:true});
 fs.mkdirSync(path.join(root,'receivers'));
 const startup=path.join(root,'startup.vbs');fs.writeFileSync(startup,'startup');
 const m={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'a'.repeat(40),files:{},startupSha256:hash('startup')};
 for(const name of ['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs']){
  const f='tools/'+name;fs.writeFileSync(path.join(root,f),f);m.files[f]=hash(f);
 }
 const bytes=JSON.stringify(m);fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),bytes);
 const now=1700000000000,bootAt=1699990000000;
 const owner={pid:123,nonce,bootAt};
 const proof={schema:'ZGMINI_PC_RECEIVER_ORIGIN_V1',pid:123,nonce,bootAt,sourceSha:m.sourceSha,startupSha256:m.startupSha256,created,session,sid};
 fs.writeFileSync(path.join(root,'leases','receiver','owner.json'),JSON.stringify(owner));
 fs.writeFileSync(path.join(root,'receivers',nonce+'.json'),JSON.stringify(proof));
 fs.writeFileSync(path.join(root,'RECEIVER_STATUS.json'),JSON.stringify({pid:123,at:new Date(now-1000).toISOString(),status:'LISTENING'}));
 const runAncestry=(exe,args)=>args[0]==='CAPTURE'?`ATTESTED|${created}|${session}|${sid}`:`IDENTIFIED|${created}|${session}|${sid}`;
 return {root,startup,clock:()=>now,isAlive:()=>true,runAncestry,
  identity:{ownerVerified:true,repositoryVerified:true,readerVerified:true},
  request:{schema:'ZGMINI_INDEPENDENT_CAS_REQUEST_V1',operation:'operating-policy-cas-readonly',requestId:'12345678-1234-4234-8234-123456789abc',expectedManifestSha256:hash(bytes)}};
}
test('complete local fixture passes only with installed origin proof',t=>assert.deepEqual(observeLocalCas(fixture(t)),{status:'PASS',code:'READONLY_CAS_OBSERVED',executionAuthorized:false}));
test('manifest drift after initial byte verification is rejected',t=>{
 const f=fixture(t),manifestPath=path.join(f.root,'MAINTENANCE_INSTALL.json');
 const statusPath=path.join(f.root,'RECEIVER_STATUS.json');let changed=false;
 const io={lstatSync:fs.lstatSync,readFileSync(p,...args){
  const bytes=fs.readFileSync(p,...args);
  if(p===statusPath&&!changed){
   const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
   manifest.sourceSha='b'.repeat(40);
   fs.writeFileSync(manifestPath,JSON.stringify(manifest));changed=true;
  }
  return bytes;
 }};
 assert.equal(observeLocalCas({...f,io}).status,'UNKNOWN');
});

test('runtime drift after initial byte verification is rejected',t=>{
 const f=fixture(t),runtimePath=path.join(f.root,'tools','maintenance-agent.mjs');
 const statusPath=path.join(f.root,'RECEIVER_STATUS.json');let changed=false;
 const io={lstatSync:fs.lstatSync,readFileSync(p,...args){
  const bytes=fs.readFileSync(p,...args);
  if(p===statusPath&&!changed){fs.appendFileSync(runtimePath,'late-drift');changed=true;}
  return bytes;
 }};
 assert.equal(observeLocalCas({...f,io}).status,'UNKNOWN');
});

test('symlinked leases ancestor is rejected before receiver records are trusted',t=>{
 const f=fixture(t),leases=path.join(f.root,'leases'),saved=path.join(f.root,'leases-saved');
 fs.renameSync(leases,saved);
 fs.symlinkSync(saved,leases,process.platform==='win32'?'junction':'dir');
 assert.equal(observeLocalCas(f).status,'UNKNOWN');
});

test('hardlinked receiver owner record is rejected',t=>{
 const f=fixture(t),owner=path.join(f.root,'leases','receiver','owner.json');
 fs.linkSync(owner,path.join(f.root,'owner-alias.json'));
 assert.equal(observeLocalCas(f).status,'UNKNOWN');
});

test('dead receiver rejected',t=>assert.equal(observeLocalCas({...fixture(t),isAlive:()=>false}).status,'UNKNOWN'));
test('active install lease rejected',t=>{const f=fixture(t);fs.mkdirSync(path.join(f.root,'leases','controller-install'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('handoff guard rejected',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.root,'HANDOFF_RECEIVER_PROBE_GUARD.json'),'{}');assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('missing receiver rejected',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.root,'RECEIVER_STATUS.json'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('unverified reader rejected',t=>{const f=fixture(t);f.identity.readerVerified=false;assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('missing origin proof rejected',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.root,'receivers',nonce+'.json'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('PID-reused process with different creation identity rejected',t=>{const f=fixture(t);f.runAncestry=(exe,args)=>args[0]==='CAPTURE'?'ATTESTED|20261129120100.123456+000|1|S-1-5-21-100':'IDENTIFIED|20261129120100.123456+000|1|S-1-5-21-100';assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('forged nonempty nonce without receiver-origin binding rejected',t=>{const f=fixture(t);const p=path.join(f.root,'receivers',nonce+'.json');const proof=JSON.parse(fs.readFileSync(p,'utf8'));proof.nonce='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';fs.writeFileSync(p,JSON.stringify(proof));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('CAPTURE and IDENTIFY disagreement rejected',t=>{const f=fixture(t);f.runAncestry=(exe,args)=>args[0]==='CAPTURE'?`ATTESTED|${created}|${session}|${sid}`:'IDENTIFIED|20261129120001.123456+000|1|S-1-5-21-100';assert.equal(observeLocalCas(f).status,'UNKNOWN');});

test('receiver recovery marker blocks a false PASS',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.root,'leases','receiver','RECOVERY_REQUIRED.json'),'{}');assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('controller-install lease blocks a false PASS',t=>{const f=fixture(t);fs.mkdirSync(path.join(f.root,'leases','controller-install'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('root recovery marker blocks a false PASS',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.root,'RECOVERY_REQUIRED.json'),'{}');assert.equal(observeLocalCas(f).status,'UNKNOWN');});
