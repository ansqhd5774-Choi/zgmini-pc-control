import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {stagePublicReadback,inspectStagedPublicReadback} from '../controller/public-readback-stage.mjs';
import {bindPublicReadbackScope} from '../controller/public-readback-request-contract.mjs';
function fixture(){
 const path='controller/specs/public-readback/consumption-v1.json';
 const bytes=readFileSync(new URL('../'+path,import.meta.url));
 const request={operation:'public-market-spec-readback-readonly',requestId:'pc-test-readback',readbackTarget:'consumption',readbackSpecPath:path,readbackSpecSha256:createHash('sha256').update(bytes).digest('hex')};
 const eventSha='a'.repeat(40);
 const stage={schema:'ZGMINI_PUBLIC_READBACK_STAGE_V1',requestId:request.requestId,scope:bindPublicReadbackScope(request,eventSha),base64:bytes.toString('base64')};
 return {request,eventSha,stage,dataRoot:'relative'};
}
test('unauthenticated event never fetches',async()=>{
 let calls=0;
 assert.equal(await stagePublicReadback({event:{},env:{},policy:{},fetchImpl:async()=>{calls++;}}),null);
 assert.equal(calls,0);
});
for(const [name,mutate] of [
 ['tampered bytes',x=>x.stage.base64=Buffer.from('{}').toString('base64')],
 ['request mismatch',x=>x.stage.requestId='pc-other-request'],
 ['event mismatch',x=>x.eventSha='b'.repeat(40)],
 ['path mismatch',x=>x.stage.scope={...x.stage.scope,path:'other.json'}],
 ['digest mismatch',x=>x.request.readbackSpecSha256='0'.repeat(64)],
 ['missing stage',x=>x.stage=null],
 ['target mismatch',x=>x.request.readbackTarget='employment']
])test(name,async()=>{
 const x=fixture();mutate(x);
 assert.equal((await inspectStagedPublicReadback(x)).code,'PUBLIC_READBACK_STAGE_UNVERIFIED');
});
test('valid stage reaches fixed adapter without request override',async()=>{
 const x=fixture();
 assert.equal((await inspectStagedPublicReadback(x)).code,'D1_READ_UNVERIFIED');
});
