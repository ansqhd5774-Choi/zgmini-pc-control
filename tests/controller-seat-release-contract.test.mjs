import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {
 CONTROLLER_RELEASE_SCHEMA,CONTROLLER_COMPATIBILITY_SCHEMA,
 SEAT_RELEASE_POINTER_SCHEMA,SEAT_RELEASE_CAS_PLAN_SCHEMA,
 SHARED_DATA_ROOT_REF,parseControllerReleaseManifest,parseSeatReleasePointer,
 controllerReleaseRootRelative,validateControllerReleaseManifest,
 planSeatReleasePointerCas
} from '../tools/controller-seat-release-contract.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const hash='1'.repeat(40),nextHash='2'.repeat(40);
const contract=()=>({
 schema:CONTROLLER_COMPATIBILITY_SCHEMA,dataRootRef:SHARED_DATA_ROOT_REF,
 contracts:Object.fromEntries([
  'controllerRequest','controllerResult','lease','coreState','writerState',
  'taskContract','sqliteContract','d1Contract','apiContract'
 ].map(k=>[k,{reads:['v1'],writes:['v1']}]))
});
const makeManifest=(sourceSha,overrides={})=>{
 const files=[
  {path:'config/operations.json',sha256:sha('operations')},
  {path:'controller/common.mjs',sha256:sha('common')},
  {path:'controller/engine.mjs',sha256:sha('engine')},
  {path:'controller/entry.mjs',sha256:sha('entry')},
  {path:'controller/supervisor.mjs',sha256:sha('supervisor')},
  {path:'host.json',sha256:sha('host')}
 ];
 return {
  schema:CONTROLLER_RELEASE_SCHEMA,sourceSha,releaseId:sourceSha,files,
  operationsSha256:sha('operations'),dataRootRef:SHARED_DATA_ROOT_REF,
  compatibility:contract(),...overrides
 };
};
const rawManifest=value=>Buffer.from(JSON.stringify(value)+'\n');
const makePointer=(seatId,generation,releaseId,manifestSha,previousReleaseId,nonce)=>{
 return {
  schema:SEAT_RELEASE_POINTER_SCHEMA,seatId,runnerName:'zgmini-pc-0'+seatId,
  generation,releaseId,releaseManifestSha256:manifestSha,
  previousReleaseId,pointerNonce:nonce,updatedAtUtc:'2026-12-15T00:00:00.000Z'
 };
};
const pair=()=>{
 const old=makeManifest(hash),fresh=makeManifest(nextHash);
 const oldRelease=parseControllerReleaseManifest(rawManifest(old));
 const nextRelease=parseControllerReleaseManifest(rawManifest(fresh));
 const currentPointer=makePointer(6,4,hash,oldRelease.manifestSha256,'3'.repeat(40),'11111111-1111-4111-8111-111111111111');
 const nextPointer=makePointer(6,5,nextHash,nextRelease.manifestSha256,hash,'22222222-2222-4222-8222-222222222222');
 return {old,fresh,oldRelease,nextRelease,currentPointer,nextPointer};
};

test('release manifest canonical bytes bind SHA, complete file map and fixed data-root identity',()=>{
 const {old,oldRelease}=pair();
 assert.equal(oldRelease.manifest.sourceSha,hash);
 assert.equal(oldRelease.manifestSha256,sha(rawManifest(old)));
 assert.equal(oldRelease.releaseRootRelative,'releases/'+hash);
 assert.equal(validateControllerReleaseManifest(old),old);
 assert.equal(controllerReleaseRootRelative(hash),'releases/'+hash);
 assert.throws(()=>controllerReleaseRootRelative('../outside'),{code:'RELEASE_SOURCE_SHA_INVALID'});
});

test('release manifest rejects noncanonical JSON, extra fields, and source identity drift',()=>{
 const {old}=pair();
 assert.throws(()=>parseControllerReleaseManifest(JSON.stringify(old)),{code:'RELEASE_MANIFEST_BYTES_INVALID'});
 assert.throws(()=>parseControllerReleaseManifest(rawManifest({...old,rogue:true})),{code:'RELEASE_MANIFEST_FIELDS_INVALID'});
 assert.throws(()=>parseControllerReleaseManifest(rawManifest(old),{expectedSourceSha:nextHash}),{code:'RELEASE_MANIFEST_FIELDS_INVALID'});
});

test('release file map rejects traversal, absolute paths, Windows separators, duplicates and unsorted entries',()=>{
 const {old}=pair();
 const cases=[
  old.files.map((x,i)=>i===1?{...x,path:'controller/../outside.mjs'}:x),
  old.files.map((x,i)=>i===1?{...x,path:'/controller/outside.mjs'}:x),
  old.files.map((x,i)=>i===1?{...x,path:'controller\\outside.mjs'}:x),
  [...old.files,{...old.files[1]}],
  [...old.files].reverse()
 ];
 for(const files of cases)assert.throws(()=>validateControllerReleaseManifest({...old,files}));
});

test('release manifest binds operations digest to exact config file entry',()=>{
 const {old}=pair();
 assert.throws(()=>validateControllerReleaseManifest({...old,operationsSha256:sha('different')}),{code:'RELEASE_OPERATIONS_DIGEST_MISMATCH'});
 assert.throws(()=>validateControllerReleaseManifest({...old,files:old.files.filter(x=>x.path!=='host.json')}),{code:'RELEASE_REQUIRED_FILE_MISSING'});
});

test('release compatibility requires the same shared root and bidirectional read/write support',()=>{
 const {old,fresh}=pair();
 const changed=makeManifest(nextHash,{compatibility:{
  ...contract(),contracts:{...contract().contracts,writerState:{reads:['v1'],writes:['v2']}}
 }});
 assert.throws(()=>planSeatReleasePointerCas({
  ...pair(),currentRelease:pair().oldRelease,nextRelease:parseControllerReleaseManifest(rawManifest(changed)),
  expectedCurrent:{seatId:6,generation:4,releaseId:hash,pointerNonce:'11111111-1111-4111-8111-111111111111'}
 }),{code:'RELEASE_SHARED_CONTRACT_INCOMPATIBLE'});
 const wrongRoot=makeManifest(nextHash,{compatibility:{...contract(),dataRootRef:'ZGMINI_OTHER_ROOT_V1'}});
 assert.throws(()=>validateControllerReleaseManifest(wrongRoot),{code:'RELEASE_COMPATIBILITY_SCHEMA_INVALID'});
});

test('per-seat pointer binds exact Runner seat, generation, release manifest digest and nonce',()=>{
 const {oldRelease,currentPointer}=pair();
 assert.equal(parseSeatReleasePointer(rawManifest(currentPointer),oldRelease).pointer.runnerName,'zgmini-pc-06');
 assert.throws(()=>parseSeatReleasePointer(rawManifest({...currentPointer,runnerName:'zgmini-pc-05'}),oldRelease),{code:'SEAT_RELEASE_POINTER_FIELDS_INVALID'});
 assert.throws(()=>parseSeatReleasePointer(rawManifest({...currentPointer,releaseManifestSha256:'0'.repeat(64)}),oldRelease),{code:'SEAT_RELEASE_POINTER_MANIFEST_MISMATCH'});
 assert.throws(()=>parseSeatReleasePointer(rawManifest({...currentPointer,generation:0}),oldRelease),{code:'SEAT_RELEASE_POINTER_FIELDS_INVALID'});
 assert.throws(()=>parseSeatReleasePointer(rawManifest({...currentPointer,pointerNonce:'11111111-1111-1111-8111-111111111111'}),oldRelease),{code:'SEAT_RELEASE_POINTER_FIELDS_INVALID'});
});

test('pointer CAS plans one seat transition and declares all other seats unchanged without committing',()=>{
 const x=pair();
 const plan=planSeatReleasePointerCas({
  currentPointer:x.currentPointer,currentRelease:x.oldRelease,
  nextPointer:x.nextPointer,nextRelease:x.nextRelease,
  expectedCurrent:{seatId:6,generation:4,releaseId:hash,pointerNonce:x.currentPointer.pointerNonce}
 });
 assert.equal(plan.schema,SEAT_RELEASE_CAS_PLAN_SCHEMA);
 assert.equal(plan.status,'VALIDATED_NOT_COMMITTED');
 assert.equal(plan.seatId,6);
 assert.deepEqual(plan.unchangedSeatIds,[1,2,3,4,5]);
 assert.equal(plan.previousReleaseRoot,'releases/'+hash);
 assert.equal(plan.nextReleaseRoot,'releases/'+nextHash);
 assert.equal(plan.pointerWritePerformed,false);
 assert.equal(plan.processActionPerformed,false);
 assert.equal(plan.operatingAuthorization,false);
});

test('pointer CAS fails closed on stale generation/nonce, wrong seat, gap, rollback mismatch or same release',()=>{
 const x=pair();
 const valid={currentPointer:x.currentPointer,currentRelease:x.oldRelease,nextPointer:x.nextPointer,nextRelease:x.nextRelease};
 const expected={seatId:6,generation:4,releaseId:hash,pointerNonce:x.currentPointer.pointerNonce};
 const attempts=[
  {expectedCurrent:{...expected,generation:3},nextPointer:x.nextPointer},
  {expectedCurrent:{...expected,pointerNonce:'33333333-3333-4333-8333-333333333333'},nextPointer:x.nextPointer},
  {expectedCurrent:expected,nextPointer:{...x.nextPointer,seatId:5,runnerName:'zgmini-pc-05'}},
  {expectedCurrent:expected,nextPointer:{...x.nextPointer,generation:7}},
  {expectedCurrent:expected,nextPointer:{...x.nextPointer,previousReleaseId:'4'.repeat(40)}},
  {expectedCurrent:expected,nextPointer:{...x.nextPointer,releaseId:hash}}
 ];
 for(const a of attempts)assert.throws(()=>planSeatReleasePointerCas({
  ...valid,expectedCurrent:a.expectedCurrent,nextPointer:a.nextPointer
 }));
});

test('pointer plan rejects an Issue-selected path or extra pointer authority field',()=>{
 const x=pair();
 assert.throws(()=>parseSeatReleasePointer(rawManifest({...x.nextPointer,releaseRoot:'../../outside'}),x.nextRelease),{code:'SEAT_RELEASE_POINTER_FIELDS_INVALID'});
 assert.throws(()=>parseSeatReleasePointer(rawManifest({...x.nextPointer,force:true}),x.nextRelease),{code:'SEAT_RELEASE_POINTER_FIELDS_INVALID'});
});

test('release wrapper is rehashed before pointer binding so mutated parsed metadata cannot spoof manifest bytes',()=>{
 const {oldRelease,currentPointer}=pair();
 const forged={...oldRelease,manifest:{...oldRelease.manifest,sourceSha:nextHash,releaseId:nextHash}};
 assert.throws(()=>parseSeatReleasePointer(rawManifest(currentPointer),forged),{code:'RELEASE_MANIFEST_DIGEST_MISMATCH'});
});
