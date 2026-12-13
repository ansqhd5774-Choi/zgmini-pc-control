import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectSuccessor,SCHEMA,TARGET} from './successor-contract-6876.mjs';
import {V3} from './v3-preimage-6876.mjs';

const now=1_800_000_000_000;
const bytes=Buffer.from('research-only candidate bytes');
const sha=v=>createHash('sha256').update(v).digest('hex');
const valid=()=>({
 schema:SCHEMA,
 requestId:'123e4567-e89b-42d3-a456-426614174000',
 target:TARGET,
 beforeSha256:V3,
 afterSha256:sha(bytes),
 rollbackSha256:V3,
 approvedSourceSha:'a'.repeat(40),
 installedHead:'b'.repeat(40),
 installedConfigSource:'b'.repeat(40),
 taskDefinitionSha256:'c'.repeat(64),
 wrapperSha256:'d'.repeat(64),
 expiresAtMs:now+60_000,
 runCount:1,
 allowProviderCalls:false,
 allowDbChanges:false,
 allowD1Writes:false,
 allowTaskChanges:false
});
const blocked=r=>assert.deepEqual(r,{status:'BLOCKED',effectAuthorized:false});

test('valid draft is projection-only and never authorizes an effect',()=>{
 assert.deepEqual(projectSuccessor(valid(),bytes,now),
  {status:'STRUCTURE_MATCH_ONLY',effectAuthorized:false});
});
test('missing manifest blocks',()=>blocked(projectSuccessor(null,bytes,now)));
test('array manifest blocks',()=>blocked(projectSuccessor([],bytes,now)));
test('extra field blocks exact-schema validation',()=>{
 const m=valid();m.operatorOverride=true;
 blocked(projectSuccessor(m,bytes,now));
});
for(const [field,value] of [
 ['schema','ZGMINI_CNN_SIDECAR_ONEFILE_B_V3'],
 ['target','E:\\other\\archive-run.mjs'],
 ['requestId','not-a-uuid'],
 ['beforeSha256','e'.repeat(64)],
 ['rollbackSha256','f'.repeat(64)],
 ['afterSha256',V3],
 ['approvedSourceSha','bad'],
 ['installedHead','bad'],
 ['installedConfigSource','e'.repeat(40)],
 ['taskDefinitionSha256','bad'],
 ['wrapperSha256','bad'],
 ['runCount',2],
 ['allowProviderCalls',true],
 ['allowDbChanges',true],
 ['allowD1Writes',true],
 ['allowTaskChanges',true]
]) test('rejects invalid '+field,()=>{
 const m=valid();m[field]=value;blocked(projectSuccessor(m,bytes,now));
});
test('rejects expired approval',()=>{
 const m=valid();m.expiresAtMs=now;
 blocked(projectSuccessor(m,bytes,now));
});
test('rejects unsafe current time',()=>blocked(projectSuccessor(valid(),bytes,NaN)));
test('rejects candidate byte mismatch',()=>{
 blocked(projectSuccessor(valid(),Buffer.from('changed'),now));
});
test('rejects empty candidate',()=>{
 blocked(projectSuccessor(valid(),Buffer.alloc(0),now));
});
test('rejects non-Buffer candidate',()=>{
 blocked(projectSuccessor(valid(),'research-only candidate bytes',now));
});
test('rejects candidate over 128 KiB',()=>{
 blocked(projectSuccessor(valid(),Buffer.alloc(131073,0x61),now));
});
test('does not accept existing production receiver V3 manifest schema',()=>{
 const existing={
  schema:'ZGMINI_CNN_SIDECAR_ONEFILE_B_V3',
  status:'APPROVED_B',
  requestId:'123e4567-e89b-42d3-a456-426614174000',
  target:TARGET,
  beforeSha256:'b'.repeat(64),
  afterSha256:'c'.repeat(64),
  approvedContentSha256:'c'.repeat(64),
  approvedSourceSha:'a'.repeat(40),
  installedHead:'d'.repeat(40),
  installedConfigSource:'d'.repeat(40),
  taskDefinitionSha256:'e'.repeat(64),
  wrapperSha256:'f'.repeat(64),
  allowProviderCalls:false,allowDbChanges:false,allowD1Writes:false,
  allowTaskChanges:false,runCount:1
 };
 blocked(projectSuccessor(existing,bytes,now));
});
