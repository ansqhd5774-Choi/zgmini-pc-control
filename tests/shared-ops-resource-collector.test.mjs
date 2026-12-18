import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSharedResourceCollector} from '../tools/shared-ops-resource-collector.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',revision='a'.repeat(40),now='2026-12-19T00:00:00.000Z';
const args={snapshot:{[repo]:revision},now,maxAgeMs:60000};
function fixture({bad='',proof=null}={}){
 const calls=[];
 const reader={async snapshotFile(s,r,p){
  calls.push(p);
  if(p===bad)throw Error('MISSING');
  const bytes=Buffer.from(p==='config/operations.json'?JSON.stringify({schema:'ZGMINI_PC_OPERATIONS_V1',controlRepository:repo,operations:{'core-status':{secret:'hidden'}}}):p==='skills/SKILL_INDEX.json'?JSON.stringify({schema:'ZGMINI_SHARED_SKILL_INDEX_R2',skills:[{id:'SKILL-R1',verification:{status:'PROD_VERIFIED',secret:'hidden'}}]}):'document');
  return {revision,bytes,blobSha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
 }};
 return {calls,collector:createSharedResourceCollector({reader,authority:{readAuthenticatedResourceState:async()=>proof}})};
}
test('six fields, pinned references and shared document cache',async()=>{const f=fixture(),r=await f.collector.collect(args);assert.deepEqual(Object.keys(r),['26','27','28','29','30','31']);assert.equal(f.calls.length,8);assert.equal(r[26].value.documents[0].revision,revision);});
test('registry is not runtime availability',async()=>{const r=await fixture().collector.collect(args);assert.equal(r[28].value.entries[0].availability,'UNKNOWN');assert.equal(r[29].value.entries[0].availability,'UNKNOWN');assert.equal(r[29].value.entries[0].verification,'PROD_VERIFIED');assert.ok(!JSON.stringify(r).includes('hidden'));});
test('missing document isolates dependent fields',async()=>{const r=await fixture({bad:'docs/operations/controller-operation-runbook.md'}).collector.collect(args);assert.deepEqual(Object.keys(r),['26','27','28','29']);});
test('authenticated current operation state',async()=>{const proof={authenticated:true,complete:true,publicationAllowed:true,field:28,revision,observedAt:now,rows:[{id:'core-status',state:'AVAILABLE'}]};const r=await fixture({proof}).collector.collect(args);assert.equal(r[28].value.entries[0].availability,'AVAILABLE');assert.equal(r[29].value.entries[0].availability,'UNKNOWN');});
test('stale or private proof stays unknown',async()=>{for(const change of [{observedAt:'2026-12-18T00:00:00.000Z'},{publicationAllowed:false},{revision:'b'.repeat(40)}]){const proof={authenticated:true,complete:true,publicationAllowed:true,field:28,revision,observedAt:now,rows:[{id:'core-status',state:'AVAILABLE'}],...change};const r=await fixture({proof}).collector.collect(args);assert.equal(r[28].value.entries[0].availability,'UNKNOWN');}});
test('route references never assert live availability',async()=>{const r=await fixture().collector.collect(args);for(const id of [30,31])assert.equal(r[id].value.operationalAvailability,'UNKNOWN');});
test('invalid clock rejected',async()=>{await assert.rejects(fixture().collector.collect({...args,now:'invalid'}),/INVALID_INPUT/);});
test('wrong blob rejected',async()=>{const c=createSharedResourceCollector({reader:{snapshotFile:async()=>({revision,bytes:Buffer.from('x'),blobSha:'b'.repeat(40)})}});assert.deepEqual(await c.collect(args),{});});
