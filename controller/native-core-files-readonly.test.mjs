import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectNativeCoreFiles} from './native-core-files-readonly.mjs';
import {validatePreimageApproval} from './preimage-manifest-contract.mjs';
import {validateRequest} from './common.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const SRC='a'.repeat(40);
const MANIFEST_SHA='b'.repeat(64);
const MANIFEST_PATH='approvals/writer-preimage/generic-core-files-test-20261229.json';

function makeScope(files){
 const obj={
  schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',
  status:'APPROVED_A_READONLY',
  scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',
  sourceRoot:'projects/zgmini-earnings-history-pc-release',
  files,
  allowOtherPaths:false,
 };
 const bytes=Buffer.from(JSON.stringify(obj),'utf8');
 return validatePreimageApproval(bytes,{expectedSha256:hash(bytes),manifestPath:MANIFEST_PATH});
}

function fixture(t,{extraFiles=[]}={}){
 const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'native-core-files-')));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const presentPath='lib/company-facts-archive-readonly.mjs';
 const presentBytes=Buffer.from('export const ok = true;\n','utf8');
 const full=path.join(root,presentPath);
 fs.mkdirSync(path.dirname(full),{recursive:true});
 fs.writeFileSync(full,presentBytes);
 const invFiles=[{path:presentPath,size:presentBytes.length,sha256:hash(presentBytes)}];
 for(const ef of extraFiles){
  const p=path.join(root,ef.path);
  fs.mkdirSync(path.dirname(p),{recursive:true});
  fs.writeFileSync(p,ef.bytes);
  invFiles.push({path:ef.path,size:ef.bytes.length,sha256:hash(ef.bytes)});
 }
 const makeSnap=(sourceSha=SRC,files=invFiles)=>({
  nativeCore:{status:'PASS',selected:{status:'VERIFIED',sourceSha,manifestSha256:MANIFEST_SHA,requestId:'req-1'}},
  selectedReleaseInventory:{
   status:'PASS',
   scope:'NATIVE_RELEASE_MANIFEST_ONLY',
   sourceSha,
   manifestSha256:MANIFEST_SHA,
   fileCount:files.length,
   files,
   inventorySha256:hash(JSON.stringify(files)),
  },
 });
 return {root,presentPath,presentBytes,full,invFiles,makeSnap};
}

test('generic inspector reports PRESENT and ABSENT including scripts/research paths',t=>{
 const f=fixture(t);
 const scope=makeScope([
  {path:f.presentPath,change:'M'},
  {path:'scripts/research/company-v4-targeted.mjs',change:'A'},
 ]);
 const res=inspectNativeCoreFiles({
  approvedPreimageScope:scope,
  snapshot:()=>f.makeSnap(),
  rootFor:()=>f.root,
 });
 assert.equal(res.status,'PASS');
 assert.equal(res.code,'NATIVE_CORE_FILES_EVIDENCE_VERIFIED');
 assert.equal(res.manifestPath,MANIFEST_PATH);
 assert.equal(res.operationalWrites,0);
 assert.equal(res.providerCalls,0);
 assert.equal(res.d1Writes,0);
 assert.equal(res.sqliteOpened,false);
 assert.deepEqual(res.files,[
  {path:f.presentPath,state:'PRESENT',effect:'M',sha256:hash(f.presentBytes),size:f.presentBytes.length},
  {path:'scripts/research/company-v4-targeted.mjs',state:'ABSENT',effect:'A',sha256:null},
 ]);
});

test('generic inspector reads PRESENT scripts/research file and rejects hash mismatch',t=>{
 const researchPath='scripts/research/company-v4-targeted.mjs';
 const researchBytes=Buffer.from('export const run = () => 1;\n','utf8');
 const f=fixture(t,{extraFiles:[{path:researchPath,bytes:researchBytes}]});
 const scope=makeScope([{path:researchPath,change:'M'}]);
 const ok=inspectNativeCoreFiles({approvedPreimageScope:scope,snapshot:()=>f.makeSnap(),rootFor:()=>f.root});
 assert.equal(ok.status,'PASS');
 assert.equal(ok.files[0].sha256,hash(researchBytes));

 fs.writeFileSync(path.join(f.root,researchPath),Buffer.from('tampered\n','utf8'));
 const bad=inspectNativeCoreFiles({approvedPreimageScope:scope,snapshot:()=>f.makeSnap(),rootFor:()=>f.root});
 assert.equal(bad.status,'STATE_UNKNOWN');
 assert.equal(bad.code,'NATIVE_CORE_FILES_EVIDENCE_UNVERIFIED');
});

test('generic inspector fails closed on selector drift, missing scope, and symlink',t=>{
 const f=fixture(t);
 const scope=makeScope([{path:f.presentPath,change:'M'}]);

 assert.equal(inspectNativeCoreFiles({snapshot:()=>f.makeSnap(),rootFor:()=>f.root}).status,'STATE_UNKNOWN');

 let calls=0;
 const drifted=inspectNativeCoreFiles({
  approvedPreimageScope:scope,
  snapshot:()=>(++calls===1?f.makeSnap(SRC):f.makeSnap('c'.repeat(40))),
  rootFor:()=>f.root,
 });
 assert.equal(drifted.status,'STATE_UNKNOWN');

 const symPath='scripts/research/sym.mjs';
 const symFull=path.join(f.root,symPath);
 fs.mkdirSync(path.dirname(symFull),{recursive:true});
 try{
  fs.symlinkSync(f.full,symFull,'file');
 }catch(e){
  if(e.code==='EPERM'){return;}
  throw e;
 }
 const symScope=makeScope([{path:symPath,change:'A'}]);
 assert.equal(inspectNativeCoreFiles({approvedPreimageScope:symScope,snapshot:()=>f.makeSnap(),rootFor:()=>f.root}).status,'STATE_UNKNOWN');
});

test('validateRequest accepts core-native-files-readonly with manifest fields and rejects without them',()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 assert.deepEqual(policy.operations['core-native-files-readonly'],{grade:'A',timeoutSeconds:300,resource:'light'});
 const base={
  schema:'ZGMINI_PC_JOB_V1',
  requestId:'11111111-1111-4111-8111-111111111111',
  chatId:'22222222-2222-4222-8222-222222222222',
  operation:'core-native-files-readonly',
  sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceBranch:'main',
  sourceSha:SRC,
 };
 assert.throws(()=>validateRequest(base,policy),{code:'REQUEST_FIELDS'});
 const valid=validateRequest({...base,preimageManifestPath:MANIFEST_PATH,preimageManifestSha256:MANIFEST_SHA},policy);
 assert.equal(valid.preimageManifestPath,MANIFEST_PATH);
 assert.equal(valid.preimageManifestSha256,MANIFEST_SHA);
});
