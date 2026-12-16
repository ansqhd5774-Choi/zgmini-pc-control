import test from 'node:test';
import assert from 'node:assert/strict';
import {project7735OwnerPrepare,inspect7735OwnerPrepare,main,ownerAttestationFailureCode} from '../tools/controller-7735-owner-prepare-readonly.mjs';

const ID='pc-update-77160000-0000-4000-8000-202612160001';
const OLD='0d335722bb1d86dafeea886ff951df2236ec5c2b';
const STAGE='8367753445005f2fe5ae8e09bf59a2c8ba439956921255d0fc0880ac2bb48d04';
const HOST='a2f0bb5a9e4d105a552b47ee6cd23d211afe43ac1d32d9098358cf3a9b91533e';
const BACKLOG='1597797972c493bc06452a099b1593442a1eef4b17ccb1b97bcf7b17d4a367a9';
function sample(){
 return {
  recovery:{status:'STATUS',actualControllerSha:OLD,controlSensitiveClean:true,
   installedReadbackCode:null,ledgerReadbackCode:null,lockReadbackCode:null,
   artifactReadbackCode:null,installLock:{held:false,recoveryRequired:false},
   ledger:{requestId:ID,status:'BLOCKED',phase:'BLOCKED',code:'DRAIN_WAIT_TIMEOUT',
    firstFail:'INTAKE_PAUSED',failureOperation:'waitForDrain',affectedScope:'SHARED_INTAKE',
    mutationStarted:true,intakePaused:false,actualInstalledSha:OLD,
    privateToken:'NEVER_REVEAL'},
   artifacts:{status:'OBSERVED',artifacts:{backupRoot:'PRESENT',stageRoot:'PRESENT',
    stagedHost:'PRESENT',snapshotRoot:'ABSENT',originalHost:'ABSENT',
    protectedBefore:'ABSENT',previousHost:'ABSENT'},
    backlog:{file:'PRESENT',openWindows:0},lease:{directory:'ABSENT'}}},
  stage:{status:'OBSERVED',sourcePinned:true,stageFileCount:140,
   stageTreeSha256:STAGE,stageHostSha256:HOST},
  backlog:{status:'OBSERVED',closedWindows:1,replayCount:0,backlogSha256:BACKLOG},
  originalCas:{
   schema:'ZGMINI_7735_ORIGINAL_CAS_CONTENT_A_V1',
   status:'OBSERVED',code:'ORIGINAL_B_EFFECT_AND_BACKLOG_BYTES_READONLY_VERIFIED',
   approvedPackage:{status:'MATCHED',manifestSha256:'93cfc22e4bc7685045854a4b501361bdd602da4c231d2d44c62490bab111a2d2',allowFileCount:3},
   requestLedger:{status:'MATCHED',issueNumber:7726,terminalStatus:'BLOCKED'},
   effectClaim:{status:'MATCHED',sha256:'e'.repeat(64),effectKeySha256:'f'.repeat(64)},
   backlog:{status:'OBSERVED',sha256:BACKLOG,closedWindows:1,replayCount:0},
   host:{status:'MATCHED',hostMetadataMatchesOriginal:true,sha256:'a'.repeat(64)},
   successor:{requestLedger:'ABSENT',effectClaim:'ABSENT'},
   archiveAuthorized:false,executionAuthorized:false,recoveryEligible:false,
   operationalWrites:0,providerCalls:0,d1Writes:0
  }
 };
}
test('exact historical evidence is nonauthorizing and private data is not exposed',()=>{
 const o=project7735OwnerPrepare(sample());
 assert.equal(o.status,'EVIDENCE_READY');
 assert.equal(o.archiveAuthorized,false);
 assert.equal(o.executeAuthorized,false);
 assert.equal(o.operationalWrites,0);
 assert.equal(o.originalEffectClaimPinned,true);
 assert.doesNotMatch(JSON.stringify(o),/NEVER_REVEAL|StageTree|sha256|privateToken/);
});
test('rejects mismatched original phase, stage, backlog, and live lock',()=>{
 const cases=[
  x=>x.recovery.ledger.status='RECOVERY_REQUIRED',
  x=>x.recovery.ledger.code='DUPLICATE_EFFECT_SUPPRESSED',
  x=>x.recovery.ledger.failureOperation='install',
  x=>x.recovery.ledger.intakePaused=true,
  x=>x.recovery.ledger.actualInstalledSha='9e5e8f419a95cc72c088cf48ff709626cca69e6c',
  x=>x.recovery.ledger.requestId='other',
  x=>x.recovery.artifacts.artifacts.stageRoot='ABSENT',
  x=>x.recovery.artifacts.lease.directory='PRESENT',
  x=>x.recovery.artifacts.backlog.openWindows=1,
  x=>x.recovery.installLock.held=true,
  x=>x.recovery.controlSensitiveClean=null,
  x=>x.stage.stageFileCount=139,
  x=>x.stage.stageHostSha256='f'.repeat(64),
  x=>x.backlog.replayCount=1,
  x=>x.backlog.backlogSha256='f'.repeat(64),
  x=>x.originalCas.effectClaim.status='UNVERIFIED',
  x=>x.originalCas.effectClaim.effectKeySha256='bad',
  x=>x.originalCas.successor.effectClaim='MATCHED',
  x=>x.originalCas.approvedPackage.manifestSha256='bad',
  x=>x.originalCas.archiveAuthorized=true,
  x=>x.originalCas.operationalWrites=1,
 ];
 for(const mutate of cases){const x=sample();mutate(x);
  const y=project7735OwnerPrepare(x);assert.equal(y.status,'BLOCKED');
  assert.equal(y.archiveAuthorized,false);}
});
test('missing or unverified original Effect Claim blocks Owner prepare',()=>{
 const x=sample();x.originalCas.effectClaim.status='UNVERIFIED';
 const y=project7735OwnerPrepare(x);assert.equal(y.status,'BLOCKED');
 assert.equal(y.code,'ORIGINAL_EFFECT_CLAIM_OR_CAS_UNVERIFIED');
 assert.equal(y.archiveAuthorized,false);assert.equal(y.executeAuthorized,false);
});

test('GitHub Actions and non-Windows / wrong host cannot call protected Owner readers',async()=>{
 for(const spec of [
  {platform:'linux',host:'PC',environment:{}},
  {platform:'win32',host:'LAPTOP',environment:{}},
  {platform:'win32',host:'PC',environment:{GITHUB_ACTIONS:'true'}},
  {platform:'win32',host:'PC',environment:{RUNNER_NAME:'zgmini-pc-01'}}
 ]){let calls=0;
  const x=await inspect7735OwnerPrepare({...spec,verifyOwner:()=>calls++,
   readRecovery:()=>{calls++;return sample().recovery;}});
  assert.equal(x.code,'OWNER_ONLY');assert.equal(calls,0);}
});
test('operator verification must run before any local source is read',async()=>{
 let read=0,operator=0;
 const o=await inspect7735OwnerPrepare({
  platform:'win32',host:'PC',environment:{},verifyOwner:()=>{operator++;throw Error('denied');},
  readRecovery:()=>{read++;return sample().recovery;}});
 assert.equal(o.code,'OWNER_ATTESTATION_UNVERIFIED');
 assert.equal(operator,1);assert.equal(read,0);
});
test('owner attestation exposes only allowlisted stable failure codes',()=>{
 const cases=[
  ['RECOVERY_OPERATOR_REQUIRED','OWNER_RECOVERY_OPERATOR_REQUIRED'],
  ['MAINTENANCE_SELF_DRIFT','OWNER_MAINTENANCE_SELF_DRIFT'],
  ['RECOVERY_OPERATOR_PROOF_TIMEOUT','OWNER_RECOVERY_OPERATOR_PROOF_TIMEOUT'],
  ['RECOVERY_OPERATOR_PROOF_TOOL_UNAVAILABLE','OWNER_RECOVERY_OPERATOR_PROOF_TOOL_UNAVAILABLE'],
  ['RECOVERY_OPERATOR_ATTESTATION_UNVERIFIED','OWNER_RECOVERY_OPERATOR_ATTESTATION_UNVERIFIED'],
  ['ARBITRARY_SECRET','OWNER_ATTESTATION_UNVERIFIED'],
  [undefined,'OWNER_ATTESTATION_UNVERIFIED']
 ];
 for(const [code,expected] of cases){
  assert.equal(ownerAttestationFailureCode({code,message:'SECRET_TOKEN'}),expected);
 }
});
test('Owner prepare returns allowlisted attestation error without reading recovery data',async()=>{
 let reads=0;
 const out=await inspect7735OwnerPrepare({
  platform:'win32',host:'PC',environment:{},
  verifyOwner:()=>{throw Object.assign(Error('PRIVATE_DETAIL'),{code:'MAINTENANCE_SELF_DRIFT'});},
  readRecovery:()=>{reads++;return sample().recovery;}
 });
 assert.equal(out.code,'OWNER_MAINTENANCE_SELF_DRIFT');
 assert.equal(reads,0);
 assert.doesNotMatch(JSON.stringify(out),/PRIVATE_DETAIL|SECRET_TOKEN/);
});

test('verified owner calls all fixed readers in order, but never writes',async()=>{
 const s=sample(),order=[];
 const o=await inspect7735OwnerPrepare({platform:'win32',host:'PC',environment:{},
  verifyOwner:()=>order.push('owner'),
  readRecovery:id=>{assert.equal(id,ID);order.push('recovery');return s.recovery;},
  readStage:()=>{order.push('stage');return s.stage;},
  readBacklog:()=>{order.push('backlog');return s.backlog;},
  readOriginalCas:()=>{order.push('originalCas');return s.originalCas;}});
 assert.equal(o.status,'EVIDENCE_READY');
 assert.deepEqual(order,['owner','recovery','stage','backlog','originalCas']);
});
test('exception and non-prepare flags fail closed',async()=>{
 assert.equal((await main(['--execute'])).code,'PREPARE_ONLY');
 const o=await inspect7735OwnerPrepare({platform:'win32',host:'PC',environment:{},
  verifyOwner:()=>{},readRecovery:()=>{throw Error('SECRET_TOKEN');}});
 assert.equal(o.code,'OWNER_PREPARE_READBACK_UNVERIFIED');
 assert.doesNotMatch(JSON.stringify(o),/SECRET_TOKEN/);
});
