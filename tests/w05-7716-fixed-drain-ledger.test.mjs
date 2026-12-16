import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {project7716DrainLedgerReadonly,inspect7716DrainLedgerReadonly} from '../tools/pc-process-inventory-readonly.mjs';

const originalId='pc-update-77160000-0000-4000-8000-202612160001';
const successorId='pc-update-77160000-0000-4000-8000-202612160002';
const original={requestId:originalId,issueNumber:7726,status:'BLOCKED',result:{code:'DRAIN_WAIT_TIMEOUT'}};
const successor={requestId:successorId,issueNumber:7731,status:'BLOCKED',result:{code:'DUPLICATE_EFFECT_SUPPRESSED'}};
const updater={requestId:originalId,status:'BLOCKED',phase:'BLOCKED',code:'DRAIN_WAIT_TIMEOUT',
 firstFail:'INTAKE_PAUSED',failureOperation:'waitForDrain',affectedScope:'SHARED_INTAKE',
 mutationStarted:true,intakePaused:false,owner:{token:'PRIVATE'},nonce:'PRIVATE'};
test('exact original and duplicate receipt project limited read-only fields',()=>{
 const x=project7716DrainLedgerReadonly({original,successor,updater});
 assert.equal(x.status,'OBSERVED');
 assert.equal(x.originalUpdater.failureOperation,'waitForDrain');
 assert.equal(x.successorReceiver.code,'DUPLICATE_EFFECT_SUPPRESSED');
 assert.equal(x.recoveryEligible,false);
 assert.equal(x.executionAuthorized,false);
 assert.equal(x.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(x),/PRIVATE|nonce|owner|token/);
});
test('missing successor ledger is a normal unresolved receiver outcome',()=>{
 const x=project7716DrainLedgerReadonly({original,updater});
 assert.equal(x.status,'OBSERVED');
 assert.equal(x.successorReceiver,null);
});
test('wrong request id and missing updater never promote observation',()=>{
 for(const input of [
  {original:{...original,issueNumber:7725},successor,updater},
  {original,successor,updater:{...updater,requestId:successorId}},
  {original,successor}
 ])assert.equal(project7716DrainLedgerReadonly(input).status,'UNVERIFIED');
});
test('reads exactly fixed ledger and hashed receiver paths, never arbitrary user paths',()=>{
 const key=x=>createHash('sha256').update(x).digest('hex');
 const calls=[];
 const state={
  ['requests/'+key(originalId)+'.json']:original,
  ['requests/'+key(successorId)+'.json']:successor,
  ['ledger/'+originalId+'.json']:updater
 };
 const x=inspect7716DrainLedgerReadonly({readBytes:(p,options)=>{
  const rel=p.replace(/\\/g,'/').split('/pc-maintenance/')[1];
  calls.push({rel,opts:options});
  const payload=state[rel];
  return payload?{ok:true,bytes:Buffer.from(JSON.stringify(payload))}:{ok:false};
 }});
 assert.equal(x.status,'OBSERVED');
 assert.deepEqual(calls.map(x=>x.rel).sort(),Object.keys(state).sort());
 for(const c of calls){
  assert.equal(c.opts.maxBytes,131072);
  assert.equal(c.opts.verifiedRoot,'E:/ZGmini/automation/pc-maintenance');
 }
});
