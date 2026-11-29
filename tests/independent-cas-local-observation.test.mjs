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
test('dead receiver rejected',t=>assert.equal(observeLocalCas({...fixture(t),isAlive:()=>false}).status,'UNKNOWN'));
test('active install lease rejected',t=>{const f=fixture(t);fs.mkdirSync(path.join(f.root,'leases','controller-install'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('handoff guard rejected',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.root,'HANDOFF_RECEIVER_PROBE_GUARD.json'),'{}');assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('missing receiver rejected',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.root,'RECEIVER_STATUS.json'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('unverified reader rejected',t=>{const f=fixture(t);f.identity.readerVerified=false;assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('missing origin proof rejected',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.root,'receivers',nonce+'.json'));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('PID-reused process with different creation identity rejected',t=>{const f=fixture(t);f.runAncestry=(exe,args)=>args[0]==='CAPTURE'?'ATTESTED|20261129120100.123456+000|1|S-1-5-21-100':'IDENTIFIED|20261129120100.123456+000|1|S-1-5-21-100';assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('forged nonempty nonce without receiver-origin binding rejected',t=>{const f=fixture(t);const p=path.join(f.root,'receivers',nonce+'.json');const proof=JSON.parse(fs.readFileSync(p,'utf8'));proof.nonce='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';fs.writeFileSync(p,JSON.stringify(proof));assert.equal(observeLocalCas(f).status,'UNKNOWN');});
test('CAPTURE and IDENTIFY disagreement rejected',t=>{const f=fixture(t);f.runAncestry=(exe,args)=>args[0]==='CAPTURE'?`ATTESTED|${created}|${session}|${sid}`:'IDENTIFIED|20261129120001.123456+000|1|S-1-5-21-100';assert.equal(observeLocalCas(f).status,'UNKNOWN');});

test('reject receiver evidence beneath a symlinked parent',t=>{
 const x=fixture(t),leases=path.join(x.root,'leases'),receiver=path.join(leases,'receiver');
 const real=path.join(leases,'receiver-real');fs.renameSync(receiver,real);
 try{fs.symlinkSync(real,receiver,'junction');}catch(error){
  if(['EPERM','EACCES','ENOTSUP'].includes(error?.code))return t.skip('directory symlinks unavailable');
  throw error;
 }
 assert.equal(observeLocalCas(x).status,'UNKNOWN');
});

test('manifest changed between installed-byte verification and observation is rejected',t=>{
 const f=fixture(t);let manifestReads=0;
 const io=new Proxy(fs,{get(target,key){
  if(key==='readFileSync')return (file,...args)=>{
   const value=fs.readFileSync(file,...args);
   if(String(file).endsWith('MAINTENANCE_INSTALL.json')&&++manifestReads===3){
    const changed=JSON.parse(value.toString('utf8'));changed.sourceSha='b'.repeat(40);
    return Buffer.from(JSON.stringify(changed));
   }
   return value;
  };
  const value=Reflect.get(target,key,target);
  return typeof value==='function'?value.bind(target):value;
 }});
 assert.equal(observeLocalCas({...f,io}).status,'UNKNOWN');
});
