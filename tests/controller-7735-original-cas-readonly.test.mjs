import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {inspect7735OriginalCasReadonly} from '../tools/controller-7735-original-cas-readonly.mjs';
import {manifestFingerprint,validateUpdateRequest} from '../tools/maintenance-contract.mjs';

const W=path.win32;
const ORIGINAL='pc-update-77160000-0000-4000-8000-202612160001';
const SUCCESSOR='pc-update-77160000-0000-4000-8000-202612160002';
const MAINT='E:\\ZGmini\\automation\\pc-maintenance';
const CONTROL='E:\\ZGmini\\automation\\pc-control';
const digest=value=>createHash('sha256').update(value).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
function fixture(){
 const allowFiles=[
  {path:'controller/operations.mjs',sha256:'a'.repeat(64)},
  {path:'config/operations.json',sha256:'b'.repeat(64)},
  {path:'controller/w05-build-active-version-parity.mjs',sha256:'c'.repeat(64)}
 ];
 const manifestPin=manifestFingerprint(allowFiles);
 const manifest={
  schema:'ZGMINI_PC_UPDATE_V1',
  installedSha:'0d335722bb1d86dafeea886ff951df2236ec5c2b',
  targetSha:'9e5e8f419a95cc72c088cf48ff709626cca69e6c',
  allowFiles,
  purpose:'pc-controller-maintenance',
  controllerOnlyInstall:true,
  selectiveSource:{schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',
   branch:'codex/7716-w05-active-parity-selective-b-20261216',
   mainSha:'9401824e4e9bb5151aad2a9b1bc0ee731b819475',
   customPaths:['config/operations.json','controller/operations.mjs']},
  approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',
   ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/9401824e4e9bb5151aad2a9b1bc0ee731b819475'},
  checks:{targetSha:'9e5e8f419a95cc72c088cf48ff709626cca69e6c',
   status:'PASS',manifestSha256:manifestPin.sha256},
  backup:{strategy:'VERSIONED_SNAPSHOT',
   rollback:{kind:'RESTORE_INSTALLED_SHA',sha:'0d335722bb1d86dafeea886ff951df2236ec5c2b'}},
  postOperation:'core-status',postSourceBranch:'main',
  postSourceSha:'fed259306190819853ff97560f371d9e7b8779b4'
 };
 const raw=Buffer.from(JSON.stringify(manifest));
 const issue={schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:ORIGINAL,
  chatId:'chat-7716-w05-parity-20261216',operation:'controller-update',
  controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  targetControllerSha:manifest.targetSha,approvalManifestSha256:digest(raw)};
 const packageData={issue,manifest,manifestRawBase64:raw.toString('base64'),
  issueNumber:7726,actor:'ansqhd5774-Choi'};
 const normalized=validateUpdateRequest(issue,raw,{controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  actor:'ansqhd5774-Choi',allowedActors:['ansqhd5774-Choi'],
  installedSha:'0d335722bb1d86dafeea886ff951df2236ec5c2b'}).manifest;
 const key=digest(Buffer.from(JSON.stringify({operation:'controller-update',
  installedSha:normalized.installedSha,targetSha:normalized.targetSha,manifest:normalized})));
 const requestLedger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
  requestId:ORIGINAL,issueNumber:7726,actor:'ansqhd5774-Choi',
  fingerprint:'d'.repeat(64),bodyDigest:digest(Buffer.from(JSON.stringify(issue))),
  targetControllerSha:manifest.targetSha,status:'BLOCKED',createdAt:'2026-12-16T07:40:00.000Z',
  result:{status:'BLOCKED',code:'DRAIN_WAIT_TIMEOUT'}};
 const effectClaim={schema:'ZGMINI_PC_MAINTENANCE_EFFECT_V1',key,requestId:ORIGINAL,
  issueNumber:7726,actor:'ansqhd5774-Choi',createdAt:'2026-12-16T07:40:00.000Z'};
 const host={controllerSourceSha:manifest.installedSha,
  controllerFiles:{'controller/operations.mjs':'e'.repeat(64),
   'controller/engine.mjs':'f'.repeat(64)}};
 const paths={
  [W.join(MAINT,'approved',ORIGINAL+'.json')]:json(packageData),
  [W.join(MAINT,'requests',digest(Buffer.from(ORIGINAL))+'.json')]:json(requestLedger),
  [W.join(MAINT,'requests','effect-'+key+'.json')]:json(effectClaim),
  [W.join(CONTROL,'host.json')]:json(host)
 };
 const reads=new Map();
 let mutate=null;
 const readBytes=(file,options)=>{
  const keyPath=W.normalize(file),count=(reads.get(keyPath)??0)+1;reads.set(keyPath,count);
  const bytes=paths[keyPath];
  if(!bytes)return {ok:false,reason:'MISSING'};
  const replacement=mutate?.(keyPath,count,Buffer.from(bytes));
  return {ok:true,bytes:replacement??Buffer.from(bytes),options};
 };
 const backlogContent={schema:'ZGMINI_7735_BACKLOG_BYTE_A_V1',
  status:'OBSERVED',code:'ORIGINAL_CLOSED_BACKLOG_SHA256_VERIFIED',
  backlogSha256:'1'.repeat(64),closedWindows:1,replayCount:0,
  archiveAuthorized:false,executionAuthorized:false,operationalWrites:0};
 return {paths,reads,readBytes,packageData,manifest,key,requestLedger,effectClaim,host,
  backlogContent,setMutate(fn){mutate=fn;}};
}
test('fixed original CAS probe matches approved package, request/effect claim, Backlog proof and installed Host',()=>{
 const f=fixture();
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes,backlogContent:f.backlogContent});
 assert.equal(result.status,'OBSERVED',JSON.stringify({result,fixtureKey:f.key,paths:Object.keys(f.paths),reads:[...f.reads.entries()]}));
 assert.equal(result.code,'ORIGINAL_B_EFFECT_AND_BACKLOG_BYTES_READONLY_VERIFIED');
 assert.equal(result.approvedPackage.status,'MATCHED');
 assert.equal(result.approvedPackage.allowFileCount,3);
 assert.equal(result.requestLedger.status,'MATCHED');
 assert.equal(result.requestLedger.issueNumber,7726);
 assert.equal(result.effectClaim.status,'MATCHED');
 assert.equal(result.backlog.status,'OBSERVED');
 assert.equal(result.backlog.closedWindows,1);
 assert.equal(result.backlog.replayCount,0);
 assert.equal(result.host.hostMetadataMatchesOriginal,true);
 assert.equal(result.successor.requestLedger,'ABSENT');
 assert.equal(result.successor.effectClaim,'ABSENT');
 assert.equal(result.archiveAuthorized,false);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.recoveryEligible,false);
 assert.deepEqual([result.operationalWrites,result.providerCalls,result.d1Writes],[0,0,0]);
 const required=[W.join(MAINT,'approved',ORIGINAL+'.json'),
  W.join(MAINT,'requests',digest(Buffer.from(ORIGINAL))+'.json'),
  W.join(MAINT,'requests','effect-'+f.key+'.json'),W.join(CONTROL,'host.json')];
 assert.ok(required.every(p=>f.reads.get(W.normalize(p))===2));
 assert.doesNotMatch(JSON.stringify(result),/manifestRawBase64|chat-7716|private|nonce|token/);
});
test('unverified or open Backlog proof cannot be promoted to an observed original CAS',()=>{
 const f=fixture();
 for(const backlogContent of [null,{...f.backlogContent,status:'UNVERIFIED'},
  {...f.backlogContent,closedWindows:0},{...f.backlogContent,executionAuthorized:true}]){
  const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes,backlogContent});
  assert.equal(result.status,'UNVERIFIED');
  assert.equal(result.backlog.status,'UNVERIFIED');
  assert.equal(result.archiveAuthorized,false);
  assert.equal(result.executionAuthorized,false);
 }
});
test('wrong request identity, approval bytes, effect claim or installed Host fails closed',()=>{
 const cases=[
  f=>{f.paths[W.join(MAINT,'approved',ORIGINAL+'.json')]=json({...f.packageData,
   issue:{...f.packageData.issue,targetControllerSha:'0'.repeat(40)}});},
  f=>{f.paths[W.join(MAINT,'requests',digest(Buffer.from(ORIGINAL))+'.json')]=json({...f.requestLedger,issueNumber:7727});},
  f=>{f.paths[W.join(MAINT,'requests','effect-'+f.key+'.json')]=json({...f.effectClaim,requestId:SUCCESSOR});},
  f=>{f.paths[W.join(CONTROL,'host.json')]=json({...f.host,controllerSourceSha:'0'.repeat(40)});}
 ];
 for(const change of cases){
  const f=fixture();change(f);
  const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes,backlogContent:f.backlogContent});
  assert.equal(result.status,'UNVERIFIED');
  assert.equal(result.archiveAuthorized,false);
  assert.equal(result.executionAuthorized,false);
 }
});
test('changed bytes between fixed reads fail closed',()=>{
 const f=fixture(),file=W.join(MAINT,'approved',ORIGINAL+'.json');
 f.setMutate((p,n)=>p===file&&n===2?Buffer.from('{"changed":true}'):null);
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes,backlogContent:f.backlogContent});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.approvedPackage.status,'UNVERIFIED');
 assert.equal(result.operationalWrites,0);
});
test('successor request/effect entries must bind to the original effect key and parent',()=>{
 const f=fixture(),requestPath=W.join(MAINT,'requests',digest(Buffer.from(SUCCESSOR))+'.json');
 const effectPath=W.join(MAINT,'requests','effect-'+f.key+'-successor-'+digest(Buffer.from(ORIGINAL))+'.json');
 f.paths[requestPath]=json({schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
  requestId:SUCCESSOR,issueNumber:7731,actor:'other',bodyDigest:'f'.repeat(64),fingerprint:'e'.repeat(64)});
 f.paths[effectPath]=json({schema:'ZGMINI_PC_EFFECT_SUCCESSOR_V1',key:f.key,
  parentRequestId:ORIGINAL,requestId:SUCCESSOR,issueNumber:7731,actor:'other',
  bodyDigest:'f'.repeat(64),approvalManifestSha256:f.packageData.issue.approvalManifestSha256,
  priorReceiverSha256:'1'.repeat(64),priorUpdaterSha256:'2'.repeat(64)});
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes,backlogContent:f.backlogContent});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.successor.requestLedger,'UNVERIFIED');
 assert.equal(result.successor.effectClaim,'UNVERIFIED');
});
test('missing fixed required inputs remain UNVERIFIED and read-only',()=>{
 const result=inspect7735OriginalCasReadonly({readBytes:()=>({ok:false,reason:'MISSING'}),
  backlogContent:{status:'OBSERVED',backlogSha256:'1'.repeat(64),closedWindows:1,
   replayCount:0,archiveAuthorized:false,executionAuthorized:false}});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.code,'ORIGINAL_B_EFFECT_OR_BACKLOG_CAS_UNVERIFIED');
 assert.deepEqual([result.operationalWrites,result.providerCalls,result.d1Writes],[0,0,0]);
});
