import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {inspect7735OriginalCasReadonly} from '../tools/controller-7735-original-cas-readonly.mjs';

const W=path.win32;
const ORIGINAL='pc-update-77160000-0000-4000-8000-202612160001';
const SUCCESSOR='pc-update-77160000-0000-4000-8000-202612160002';
const MAINT='E:\\ZGmini\\automation\\pc-maintenance';
const CONTROL='E:\\ZGmini\\automation\\pc-control';
const digest=value=>createHash('sha256').update(value).digest('hex');
const json=value=>Buffer.from(JSON.stringify(value,null,2)+'\\n');
function fixture(){
 const manifest={installedSha:'0d335722bb1d86dafeea886ff951df2236ec5c2b',
  targetSha:'9e5e8f419a95cc72c088cf48ff709626cca69e6c',
  allowFiles:[
   {path:'controller/operations.mjs',sha256:'a'.repeat(64)},
   {path:'config/operations.json',sha256:'b'.repeat(64)},
   {path:'controller/w05-build-active-version-parity.mjs',sha256:'c'.repeat(64)}
  ]};
 const raw=Buffer.from(JSON.stringify(manifest));
 const issue={schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:ORIGINAL,
  chatId:'chat-7716-w05-parity-20261216',operation:'controller-update',
  controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
  targetControllerSha:manifest.targetSha,approvalManifestSha256:digest(raw)};
 const packageData={issue,manifest,manifestRawBase64:raw.toString('base64'),
  issueNumber:7726,actor:'ansqhd5774-Choi'};
 const key=digest(Buffer.from(JSON.stringify({operation:'controller-update',
  installedSha:manifest.installedSha,targetSha:manifest.targetSha,manifest})));
 const requestLedger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',
  requestId:ORIGINAL,issueNumber:7726,actor:'ansqhd5774-Choi',
  fingerprint:'d'.repeat(64),bodyDigest:digest(Buffer.from(JSON.stringify(issue))),
  targetControllerSha:manifest.targetSha,status:'BLOCKED',createdAt:'2026-12-16T07:40:00.000Z',
  result:{status:'BLOCKED',code:'DRAIN_WAIT_TIMEOUT'}};
 const effectClaim={schema:'ZGMINI_PC_MAINTENANCE_EFFECT_V1',key,requestId:ORIGINAL,
  issueNumber:7726,actor:'ansqhd5774-Choi',createdAt:'2026-12-16T07:40:00.000Z'};
 const backlog={schema:'ZGMINI_PC_BACKLOG_V1',requestId:ORIGINAL,
  pausedAt:'2026-12-16T07:40:00.000Z',resumedAt:'2026-12-16T07:45:00.000Z',
  windows:[{pausedAt:'2026-12-16T07:40:00.000Z',resumedAt:'2026-12-16T07:45:00.000Z'}],replays:{}};
 const host={controllerSourceSha:manifest.installedSha,
  controllerFiles:{'controller/operations.mjs':'e'.repeat(64),
   'controller/engine.mjs':'f'.repeat(64)}};
 const p={
  [W.join(MAINT,'approved',ORIGINAL+'.json')]:json(packageData),
  [W.join(MAINT,'requests',digest(Buffer.from(ORIGINAL))+'.json')]:json(requestLedger),
  [W.join(MAINT,'requests','effect-'+key+'.json')]:json(effectClaim),
  [W.join(MAINT,'backlog',ORIGINAL+'.json')]:json(backlog),
  [W.join(CONTROL,'host.json')]:json(host)
 };
 const reads=new Map();
 const readBytes=(file,options)=>{
  const keyPath=W.normalize(file),count=(reads.get(keyPath)??0)+1;reads.set(keyPath,count);
  const bytes=p[keyPath];
  if(!bytes)return {ok:false,reason:'MISSING'};
  const replacement=mutate?.(keyPath,count,Buffer.from(bytes));
  return {ok:true,bytes:replacement??Buffer.from(bytes),options};
 };
 let mutate=null;
 return {p,reads,readBytes,packageData,manifest,key,requestLedger,effectClaim,backlog,host,
  setMutate(fn){mutate=fn;}};
}
test('fixed #7735 original CAS probe attests approved package, request/effect claim, backlog and installed host',()=>{
 const f=fixture();
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes});
 assert.equal(result.status,'OBSERVED');
 assert.equal(result.code,'ORIGINAL_B_EFFECT_AND_BACKLOG_BYTES_READONLY_VERIFIED');
 assert.equal(result.approvedPackage.status,'MATCHED');
 assert.equal(result.approvedPackage.allowFileCount,3);
 assert.equal(result.requestLedger.status,'MATCHED');
 assert.equal(result.requestLedger.issueNumber,7726);
 assert.equal(result.effectClaim.status,'MATCHED');
 assert.equal(result.backlog.status,'OBSERVED');
 assert.equal(result.backlog.openWindows,0);
 assert.equal(result.backlog.replaysTerminal,true);
 assert.equal(result.host.installedShaMatchesOriginal,true);
 assert.equal(result.successor.requestLedger,'ABSENT');
 assert.equal(result.successor.effectClaim,'ABSENT');
 assert.equal(result.archiveAuthorized,false);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.recoveryEligible,false);
 assert.deepEqual([result.operationalWrites,result.providerCalls,result.d1Writes],[0,0,0]);
 assert.ok([...f.reads.values()].every(n=>n===2));
 assert.doesNotMatch(JSON.stringify(result),/manifestRawBase64|chat-7716|private|nonce|token/);
});
test('Backlog with an open pause remains observed but cannot imply archive readiness',()=>{
 const f=fixture();
 const file=W.join(MAINT,'backlog',ORIGINAL+'.json');
 const open={...f.backlog,windows:[{pausedAt:'2026-12-16T07:40:00.000Z',resumedAt:null}]};
 f.p[file]=json(open);
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes});
 assert.equal(result.status,'OBSERVED');
 assert.equal(result.backlog.openWindows,1);
 assert.equal(result.archiveAuthorized,false);
 assert.equal(result.executionAuthorized,false);
});
test('POSTING and unknown replay entries are never reported terminal',()=>{
 for(const replay of [{status:'POSTING',originalRequestId:'pc-example-12345678'},
  {status:'UNKNOWN'},{status:'REJECTED_INVALID_ORIGINAL',originalBodySha256:'bad'}]){
  const f=fixture(),file=W.join(MAINT,'backlog',ORIGINAL+'.json');
  f.p[file]=json({...f.backlog,replays:{'1234':replay}});
  const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes});
  assert.equal(result.status,'OBSERVED');
  assert.equal(result.backlog.replaysTerminal,false);
 }
});
test('wrong request identity, approval bytes, effect claim or installed host fails closed',()=>{
 const cases=[
  f=>{f.p[W.join(MAINT,'approved',ORIGINAL+'.json')]=json({...f.packageData,issue:{...f.packageData.issue,targetControllerSha:'0'.repeat(40)}});},
  f=>{f.p[W.join(MAINT,'requests',digest(Buffer.from(ORIGINAL))+'.json')]=json({...f.requestLedger,issueNumber:7727});},
  f=>{f.p[W.join(MAINT,'requests','effect-'+f.key+'.json')]=json({...f.effectClaim,requestId:SUCCESSOR});},
  f=>{f.p[W.join(CONTROL,'host.json')]=json({...f.host,controllerSourceSha:'0'.repeat(40)});}
 ];
 for(const change of cases){
  const f=fixture();change(f);
  const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes});
  assert.equal(result.status,'UNVERIFIED');
  assert.equal(result.archiveAuthorized,false);
  assert.equal(result.executionAuthorized,false);
 }
});
test('changed bytes between the two fixed reads fail closed',()=>{
 const f=fixture();const file=W.join(MAINT,'backlog',ORIGINAL+'.json');
 f.setMutate((p,n,bytes)=>p===file&&n===2?Buffer.from('{"changed":true}'):bytes);
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.backlog.status,'UNVERIFIED');
 assert.equal(result.operationalWrites,0);
});
test('malformed successor request and successor effect records are not trusted',()=>{
 const f=fixture(),requestPath=W.join(MAINT,'requests',digest(Buffer.from(SUCCESSOR))+'.json');
 const key=f.key,successorEffectPath=W.join(MAINT,'requests',
  'effect-'+key+'-successor-'+digest(Buffer.from(ORIGINAL))+'.json');
 f.p[requestPath]=json({schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',requestId:SUCCESSOR,
  issueNumber:7731,actor:'other',bodyDigest:'f'.repeat(64),fingerprint:'e'.repeat(64)});
 f.p[successorEffectPath]=json({schema:'ZGMINI_PC_EFFECT_SUCCESSOR_V1',key,
  parentRequestId:ORIGINAL,requestId:SUCCESSOR,issueNumber:7731,actor:'other',
  bodyDigest:'f'.repeat(64),approvalManifestSha256:f.packageData.issue.approvalManifestSha256,
  priorReceiverSha256:'1'.repeat(64),priorUpdaterSha256:'2'.repeat(64)});
 const result=inspect7735OriginalCasReadonly({readBytes:f.readBytes});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.successor.requestLedger,'UNVERIFIED');
 assert.equal(result.successor.effectClaim,'UNVERIFIED');
});
test('absence of fixed required source remains UNVERIFIED and never writes',()=>{
 const result=inspect7735OriginalCasReadonly({readBytes:()=>({ok:false,reason:'MISSING'})});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.code,'ORIGINAL_B_EFFECT_OR_BACKLOG_CAS_UNVERIFIED');
 assert.deepEqual([result.operationalWrites,result.providerCalls,result.d1Writes],[0,0,0]);
});
