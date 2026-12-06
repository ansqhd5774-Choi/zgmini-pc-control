import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateWriterConfigSuccessorChain} from '../tools/independent-cas-install.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(){
 const sources=['a','b','c','d'].map(x=>x.repeat(40));
 const config=s=>Buffer.from(JSON.stringify({source:s,enabled:true}));
 const steps=sources.slice(0,-1).map((base,i)=>{
  const requestId=`00000000-0000-4000-8000-${String(i+1).padStart(12,'0')}`;
  const manifest='f'.repeat(64),head=sources[i+1];
  return {requestId,before:config(base),
   preimage:{requestId,head:base,originalConfigSha256:hash(config(base)),manifestSha256:manifest},
   provenance:{schema:'ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1',requestId,
    baseHead:base,preparedLocalSha:head,manifestSha:manifest},
   receipt:{schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,status:'SUCCEEDED',
    code:'WRITER_B_INSTALLED_VERIFIED',writerManifestSha256:manifest,writerSourceSha:head},
   finalizedAt:`2026-12-04T0${i+2}:00:00Z`};
 });
 return {steps,current:config(sources.at(-1)),expectedBefore:hash(config(sources[0])),
  head:sources.at(-1),installAt:'2026-12-04T01:00:00Z',isAncestor:()=>true};
}
test('all finalized source-only successors are verified end to end',()=>{
 const f=fixture(),r=validateWriterConfigSuccessorChain(f);
 assert.equal(r.chain.length,3);assert.equal(r.beforeSha256,f.expectedBefore);
 assert.equal(r.afterSha256,hash(f.current));
});
for(const mutate of [
 f=>f.steps.reverse(),f=>f.steps.splice(1,1),
 f=>f.steps[1].receipt.status='UNKNOWN',
 f=>f.steps[1].before=Buffer.from(f.steps[1].before.toString().replace('true','false')),
 f=>f.current=Buffer.from(f.current.toString().replace('true','false')),
 f=>f.isAncestor=()=>false,f=>f.head='e'.repeat(40),f=>f.steps.push(f.steps[0])
]){
 test('ambiguous, broken, unapproved or non-ancestor succession remains blocked',()=>{
  const f=fixture();mutate(f);assert.throws(()=>validateWriterConfigSuccessorChain(f));
 });
}
