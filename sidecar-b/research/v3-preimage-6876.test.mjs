import test from 'node:test';
import assert from 'node:assert/strict';
import {V3,projectV3Preimage} from './v3-preimage-6876.mjs';
const good={head:'a'.repeat(40),configSource:'a'.repeat(40),clean:true,targetSha256:V3,taskDefinitionSha256:'b'.repeat(64),wrapperSha256:'c'.repeat(64)};
test('exact V3 observation is not authority',()=>{const r=projectV3Preimage(good);assert.equal(r.status,'OBSERVED_V3');assert.equal(r.effectAuthorized,false);});
for(const [k,v] of Object.entries({head:'bad',configSource:'d'.repeat(40),clean:false,targetSha256:'e'.repeat(64),taskDefinitionSha256:null,wrapperSha256:null})) test('reject '+k,()=>assert.deepEqual(projectV3Preimage({...good,[k]:v}),{status:'STATE_UNKNOWN',effectAuthorized:false}));
test('missing evidence',()=>assert.equal(projectV3Preimage(null).status,'STATE_UNKNOWN'));
