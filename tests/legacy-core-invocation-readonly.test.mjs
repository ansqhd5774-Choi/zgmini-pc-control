import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {
 classifyLegacyCoreInvocationProof,readLegacyCoreInvocationProof,
} from '../controller/legacy-core-invocation-readonly.mjs';

const DATA='E:/ZGmini/data';
const HOME=DATA+'/pc-writer';
const ROOT='E:/ZGmini/projects/zgmini-earnings-history-pc-release';
const ENTRY='scripts/pc-writer/local-cycle.mjs';
const PROOFS=[
 'scripts/pc-writer/core-cycle-id.mjs',
 'scripts/pc-writer/core-origin-runtime.mjs',
 'scripts/pc-writer/core-origin-wmi.mjs',
];
const source='72e78ff9fa311840b573973198db2a48fdda76ad';
const cycleId='12345678-1234-4234-8234-123456789abc';
const runId='22345678-1234-4234-8234-123456789abc';
const parentPid=48100,childPid=48120;
const parentCreatedAtMs=Date.parse('2026-12-12T22:40:00.000Z');
const childCreatedAtMs=Date.parse('2026-12-12T22:41:00.000Z');
const started='2026-12-12T22:41:00.000Z';
const completedAt='2026-12-12T22:41:05.000Z';
const sha=b=>createHash('sha256').update(b).digest('hex');
const commandLine='"E:\\ZGmini\\runtime\\node.exe" "E:\\ZGmini\\data\\pc-writer\\core-release-entry.mjs" --publish';
const configBytes=Buffer.from(JSON.stringify({enabled:true,collectionTarget:'pc',source}));
const coreBytes=Object.fromEntries([ENTRY,...PROOFS].map((p,i)=>
 [p,Buffer.from('approved source bytes for '+p+' '+i)]));
const identity={status:'VERIFIED',sourceSha:source,approvedSourceSha:source,
 files:[{path:ENTRY,sha256:sha(coreBytes[ENTRY])}]};

function fixture(){
 const proofHashes=Object.fromEntries(PROOFS.map(p=>[p.split('/').at(-1),sha(coreBytes[p])]));
 const completion={
  lane:'core',status:'COMPLETE',coreCheckoutSourceSha:source,coreCycleId:cycleId,
  publicationExit:0,collectionExit:0,coreParentPid:parentPid,coreProcessPid:childPid,
  coreNodeCreatedAtMs:childCreatedAtMs,coreCycleStartedAt:started,at:completedAt,
  coreOriginEvidence:'TASK_ENGINE_WMI_CAPTURED_AT_START',
  coreOriginCode:'CORE_TASK_ENGINE_CAPTURED_AT_START',
  coreEntrypointSha256:sha(coreBytes[ENTRY]),coreProofFileSha256:proofHashes,
 };
 const completionBytes=Buffer.from(JSON.stringify(completion));
 const configSha256=sha(configBytes);
 const receipt={
  schema:'ZGMINI_LEGACY_CORE_INVOCATION_V1',status:'CHILD_EXIT_OBSERVED',exitCode:0,
  taskOriginVerified:true,worktreeClean:true,source,runId,configSha256,coreCycleId:cycleId,
  parentPid,parentCreatedAtMs,childPid,childCreatedAtMs,childParentPid:parentPid,
  coreCycleStartedAt:started,completedAt,coreStatus:completion.status,
  collectionExit:0,publicationExit:0,coreEntrypointSha256:sha(coreBytes[ENTRY]),
  coreProofFileSha256:proofHashes,completionFileSha256:sha(completionBytes),
  parentCommandLineSha256:sha(Buffer.from(commandLine)),
 };
 const envelope={at:'2026-12-12T22:41:05.000Z',source,runId,status:'CHILD_EXIT_OBSERVED',
  exitCode:0,legacyInvocation:receipt,legacyInvocationStatus:'VERIFIED'};
 const receiptBytes=Buffer.from(JSON.stringify(envelope));
 const files=new Map([
  [HOME+'/config.json',configBytes],
  [HOME+'/local-core-release-last-run.json',receiptBytes],
  [HOME+'/local-cycle-last-run.json',completionBytes],
  ...Object.entries(coreBytes).map(([p,b])=>[ROOT+'/'+p,b]),
 ]);
 let identityReads=0;
 const readCounts=new Map();
 const readFixed=(file)=>{
  const key=file.replace(/\\/g,'/');
  const count=(readCounts.get(key)??0)+1;readCounts.set(key,count);
  const b=files.get(key);
  if(!b)return {ok:false,reason:'MISSING'};
  return {ok:true,bytes:Buffer.from(b)};
 };
 const identityReader=()=>{identityReads++;return structuredClone(identity);};
 const gitBlob=(_source,p)=>Buffer.from(coreBytes[p]??[]);
 return {receipt,completion,proofHashes,files,readCounts,
  readFixed,identityReader,gitBlob,gitStatus:()=>'',
  realpath:p=>p};
}
function read(f,changes={}){return readLegacyCoreInvocationProof({
 platform:'win32',readFixed:f.readFixed,identityReader:f.identityReader,
 gitBlob:f.gitBlob,gitStatus:f.gitStatus,realpath:f.realpath,...changes,
});}
function setReceipt(f){
 const file=HOME+'/local-core-release-last-run.json';
 const envelope=JSON.parse(f.files.get(file).toString('utf8'));
 envelope.legacyInvocation=f.receipt;envelope.source=f.receipt.source;
 envelope.runId=f.receipt.runId;envelope.legacyInvocationStatus='VERIFIED';
 f.files.set(file,Buffer.from(JSON.stringify(envelope)));
}

test('fixed Legacy receipt binds exact approved checkout, entry, three proof files and completion report',()=>{
 const f=fixture(),r=read(f);
 assert.equal(r.status,'VERIFIED');
 assert.equal(r.code,'LEGACY_CORE_INVOCATION_PROOF_VERIFIED');
 assert.equal(r.independentProofVerified,true);
 assert.equal(r.sourceSha,source);
 assert.equal(r.coreCycleId,cycleId);
 assert.equal(r.coreEntrypointSha256,sha(coreBytes[ENTRY]));
 assert.deepEqual(r.coreProofFileSha256,f.proofHashes);
 assert.equal(r.operationalWrites,0);
 assert.equal(r.providerCalls,0);
 assert.equal(r.d1Writes,0);
 assert.equal(r.sqliteOpened,false);
 assert.equal(f.readCounts.get(HOME+'/local-core-release-last-run.json'),2);
 assert.equal(f.readCounts.get(HOME+'/local-cycle-last-run.json'),2);
});

test('pure classifier rejects caller-only or missing independent identity evidence',()=>{
 const f=fixture(),r=classifyLegacyCoreInvocationProof({
  receipt:f.receipt,completion:f.completion,identity,config:JSON.parse(configBytes),
  hashes:{[ENTRY]:sha(coreBytes[ENTRY]),...Object.fromEntries(PROOFS.map(p=>[p,sha(coreBytes[p])]))},
  receiptSha256:sha(Buffer.from(JSON.stringify(f.receipt))),
  completionSha256:f.receipt.completionFileSha256,configSha256:f.receipt.configSha256,
 });
 assert.equal(r.status,'VERIFIED');
 assert.equal(classifyLegacyCoreInvocationProof({receipt:f.receipt}).status,'UNVERIFIED');
});

test('missing fixed receipt, completion or config always blocks',()=>{
 for(const file of [HOME+'/local-core-release-last-run.json',
  HOME+'/local-cycle-last-run.json',HOME+'/config.json']){
  const f=fixture();f.files.delete(file);
  assert.equal(read(f).status,'UNVERIFIED');
 }
});

test('wrong approved HEAD, config source or config hash blocks',()=>{
 const f=fixture();
 f.identityReader=()=>({...structuredClone(identity),sourceSha:'a'.repeat(40)});
 assert.equal(read(f).status,'UNVERIFIED');
 const g=fixture();g.files.set(HOME+'/config.json',Buffer.from(JSON.stringify({
  enabled:true,collectionTarget:'pc',source:'a'.repeat(40)})));
 assert.equal(read(g).status,'UNVERIFIED');
 const dirty=fixture();dirty.gitStatus=()=> ' M scripts/pc-writer/core-origin-wmi.mjs';
 assert.equal(read(dirty).code,'LEGACY_RECEIPT_WORKTREE_NOT_CLEAN');
 const h=fixture();h.receipt.configSha256='f'.repeat(64);
 setReceipt(h);
 assert.equal(read(h).status,'UNVERIFIED');
});

test('entrypoint byte mismatch and Git blob mismatch are rejected',()=>{
 const f=fixture();f.receipt.coreEntrypointSha256='f'.repeat(64);
 setReceipt(f);
 assert.equal(read(f).status,'UNVERIFIED');
 const g=fixture();g.gitBlob=(_s,p)=>Buffer.from('different approved blob '+p);
 assert.equal(read(g).status,'UNVERIFIED');
});

test('each producer proof file is independently matched to receipt and Git blob',()=>{
 for(const p of PROOFS){
  const f=fixture();const key=p.split('/').at(-1);
  f.receipt.coreProofFileSha256[key]='f'.repeat(64);
  setReceipt(f);
  assert.equal(read(f).status,'UNVERIFIED',key);
  const g=fixture();g.gitBlob=(_s,rel)=>rel===p?Buffer.from('forged'):Buffer.from(coreBytes[rel]??[]);
  assert.equal(read(g).status,'UNVERIFIED',key+' git blob');
 }
});

test('completion hash and same-cycle PID, parent and timestamps are mandatory',()=>{
 for(const mutate of [
  f=>{f.completion.coreCycleId='87654321-4321-4321-8321-cba987654321';},
  f=>{f.completion.coreProcessPid+=1;},
  f=>{f.completion.coreParentPid+=1;},
  f=>{f.completion.coreNodeCreatedAtMs+=60000;},
  f=>{f.completion.coreOriginEvidence='START_ONLY_UNVERIFIED';},
  f=>{f.completion.coreOriginCode='CORE_TASK_ENGINE_NOT_VISIBLE';},
  f=>{f.completion.publicationExit=1;},
 ]){
  const f=fixture();mutate(f);
  f.files.set(HOME+'/local-cycle-last-run.json',Buffer.from(JSON.stringify(f.completion)));
  assert.equal(read(f).status,'UNVERIFIED');
 }
 const g=fixture();g.receipt.completionFileSha256='f'.repeat(64);
 g.files.set(HOME+'/local-core-release-last-run.json',Buffer.from(JSON.stringify({...JSON.parse(g.files.get(HOME+'/local-core-release-last-run.json').toString('utf8')),legacyInvocation:g.receipt})));
 assert.equal(read(g).status,'UNVERIFIED');
});

test('nonzero exit, dirty worktree, bad task origin and parent identity block',()=>{
 for(const mutate of [
  f=>f.receipt.exitCode=1,
  f=>f.receipt.worktreeClean=false,
  f=>f.receipt.taskOriginVerified=false,
  f=>f.receipt.parentCommandLineSha256='f'.repeat(64),
  f=>f.receipt.childParentPid+=1,
  f=>f.receipt.parentCreatedAtMs=Date.parse(started)+1000,
 ]){
  const f=fixture();mutate(f);
  setReceipt(f);
  assert.equal(read(f).status,'UNVERIFIED');
 }
});

test('concurrent replacement of receipt or source identity makes the observation unknown',()=>{
 const f=fixture();let receiptReads=0;
 f.readFixed=(file)=>{
  const key=file.replace(/\\/g,'/');
  const original=fixture().files.get(key);
  if(key===HOME+'/local-core-release-last-run.json'){
   receiptReads++;
   if(receiptReads===2)return {ok:true,bytes:Buffer.from('{"status":"changed"}')};
  }
  return original?{ok:true,bytes:Buffer.from(original)}:{ok:false};
 };
 assert.equal(read(f).status,'UNVERIFIED');
 const g=fixture();let identityCalls=0;
 g.identityReader=()=>++identityCalls===1?structuredClone(identity):
  {...structuredClone(identity),sourceSha:'a'.repeat(40)};
 assert.equal(read(g).status,'UNVERIFIED');
});

test('malformed JSON, path reparse and non-Windows environment fail closed',()=>{
 const f=fixture();f.files.set(HOME+'/local-core-release-last-run.json',Buffer.from('{bad'));
 assert.equal(read(f).status,'UNVERIFIED');
 const g=fixture();g.realpath=p=>p.endsWith('core-origin-wmi.mjs')?'E:/outside/core-origin-wmi.mjs':p;
 assert.equal(read(g).status,'UNVERIFIED');
 const h=fixture();assert.equal(readLegacyCoreInvocationProof({platform:'linux'}).code,
  'LEGACY_RECEIPT_WINDOWS_REQUIRED');
});

test('exact LF-to-CRLF checkout representation does not weaken source identity',()=>{
 const f=fixture();
 f.gitBlob=(_s,p)=>Buffer.from(coreBytes[p]??[]);
 const result=read(f);
 assert.equal(result.status,'VERIFIED');
});


test('outer envelope failures return sanitized predicate-specific codes',()=>{
 const cases=[
  ['status',e=>{e.status='EXIT_UNKNOWN';},'LEGACY_RECEIPT_ENVELOPE_STATUS_INVALID'],
  ['exitCode',e=>{e.exitCode=2;},'LEGACY_RECEIPT_ENVELOPE_EXIT_CODE_INVALID'],
  ['source',e=>{e.source='a'.repeat(40);},'LEGACY_RECEIPT_ENVELOPE_SOURCE_MISMATCH'],
  ['runId',e=>{e.runId='32345678-1234-4234-8234-123456789abc';},'LEGACY_RECEIPT_ENVELOPE_RUN_ID_MISMATCH'],
  ['invocation status',e=>{e.legacyInvocationStatus='UNKNOWN';},'LEGACY_RECEIPT_ENVELOPE_INVOCATION_STATUS_INVALID'],
  ['missing invocation',e=>{delete e.legacyInvocation;},'LEGACY_RECEIPT_ENVELOPE_INVOCATION_MISSING'],
 ];
 for(const [name,mutate,expected] of cases){
  const f=fixture();
  const file=HOME+'/local-core-release-last-run.json';
  const envelope=JSON.parse(f.files.get(file).toString('utf8'));
  mutate(envelope);
  f.files.set(file,Buffer.from(JSON.stringify(envelope)));
  const result=read(f);
  assert.equal(result.code,expected,name);
  assert.equal(result.operationalWrites,0,name);
  assert.equal(result.providerCalls,0,name);
  assert.equal(result.d1Writes,0,name);
  assert.equal(result.sqliteOpened,false,name);
 }
});
