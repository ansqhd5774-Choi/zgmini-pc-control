// Pure S2 contract for immutable per-seat Controller releases.
// This module validates bytes and plans a pointer CAS only. It performs no I/O,
// process control, Runner actions, pointer writes, installation or rollback.
import {createHash} from 'node:crypto';

export const CONTROLLER_RELEASE_SCHEMA='ZGMINI_CONTROLLER_RELEASE_V1';
export const CONTROLLER_COMPATIBILITY_SCHEMA='ZGMINI_CONTROLLER_COMPATIBILITY_V1';
export const SEAT_RELEASE_POINTER_SCHEMA='ZGMINI_PC_SEAT_RELEASE_POINTER_V1';
export const SEAT_RELEASE_CAS_PLAN_SCHEMA='ZGMINI_PC_SEAT_RELEASE_CAS_PLAN_V1';
export const SHARED_DATA_ROOT_REF='ZGMINI_SHARED_DATA_ROOT_V1';

const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID_V4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const RUNNERS=Object.freeze(Array.from({length:6},(_,i)=>'zgmini-pc-0'+(i+1)));
const RELEASE_KEYS=Object.freeze([
 'schema','sourceSha','releaseId','files','operationsSha256','dataRootRef','compatibility'
]);
const POINTER_KEYS=Object.freeze([
 'schema','seatId','runnerName','generation','releaseId','releaseManifestSha256',
 'previousReleaseId','pointerNonce','updatedAtUtc'
]);
const EXPECTED_KEYS=Object.freeze([
 'seatId','generation','releaseId','pointerNonce'
]);
const CONTRACT_NAMES=Object.freeze([
 'controllerRequest','controllerResult','lease','coreState','writerState',
 'taskContract','sqliteContract','d1Contract','apiContract'
]);
const REQUIRED_FILES=Object.freeze([
 'config/operations.json',
 'controller/common.mjs',
 'controller/engine.mjs',
 'controller/entry.mjs',
 'controller/supervisor.mjs',
 'host.json'
]);

function fail(code){throw Object.assign(new Error(code),{code});}
function exactKeys(value,keys){
 return value!==null&&typeof value==='object'&&!Array.isArray(value)&&
  Object.keys(value).length===keys.length&&keys.every(key=>Object.hasOwn(value,key));
}
function plain(value){return value!==null&&typeof value==='object'&&!Array.isArray(value);}
function digest(bytes){return createHash('sha256').update(bytes).digest('hex');}
function canonicalJsonBytes(input,code){
 let bytes;
 try{
  if(typeof input==='string')bytes=Buffer.from(input,'utf8');
  else if(input instanceof Uint8Array)bytes=Buffer.from(input);
  else fail(code);
 }catch{fail(code);}
 if(bytes.length<2||bytes.length>2*1024*1024)fail(code);
 const text=bytes.toString('utf8');
 if(!Buffer.from(text,'utf8').equals(bytes))fail(code);
 let parsed;
 try{parsed=JSON.parse(text);}catch{fail(code);}
 if(JSON.stringify(parsed)+'\n'!==text)fail(code);
 return {bytes,text,parsed};
}
function safeRelativeReleasePath(value){
 if(typeof value!=='string'||value.length<1||value.length>240||
  value.startsWith('/')||value.includes('\\')||value.includes(':')||
  value.includes('\0')||value.includes('%'))return false;
 const parts=value.split('/');
 if(parts.some(part=>!part||part==='.'||part==='..'||
  !/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(part)||
  /[. ]$/.test(part)||/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(part)))return false;
 return value==='host.json'||value.startsWith('controller/')||value.startsWith('config/');
}
function versionList(value){
 return Array.isArray(value)&&value.length>=1&&value.length<=16&&
  value.every(x=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,47}$/.test(x))&&
  value.every((x,i)=>i===0||value[i-1]<x);
}
function validateCompatibility(value){
 if(!exactKeys(value,['schema','dataRootRef','contracts'])||
  value.schema!==CONTROLLER_COMPATIBILITY_SCHEMA||
  value.dataRootRef!==SHARED_DATA_ROOT_REF||!plain(value.contracts))fail('RELEASE_COMPATIBILITY_SCHEMA_INVALID');
 const keys=Object.keys(value.contracts);
 if(keys.length!==CONTRACT_NAMES.length||CONTRACT_NAMES.some(k=>!Object.hasOwn(value.contracts,k))||
  keys.some(k=>!CONTRACT_NAMES.includes(k)))fail('RELEASE_COMPATIBILITY_CONTRACT_SET_INVALID');
 for(const name of CONTRACT_NAMES){
  const contract=value.contracts[name];
  if(!exactKeys(contract,['reads','writes'])||
   !versionList(contract.reads)||!versionList(contract.writes))fail('RELEASE_COMPATIBILITY_VERSION_SET_INVALID');
 }
 return true;
}
function deepFreeze(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  for(const child of Object.values(value))deepFreeze(child);
  Object.freeze(value);
 }
 return value;
}
function validateFiles(files){
 if(!Array.isArray(files)||files.length<REQUIRED_FILES.length||files.length>4096)
  fail('RELEASE_FILE_MAP_INVALID');
 let prior='';
 const seen=new Set(),byPath=new Map();
 for(const file of files){
  if(!exactKeys(file,['path','sha256'])||!safeRelativeReleasePath(file.path)||
   !SHA64.test(file.sha256)||seen.has(file.path)||file.path<=prior)
   fail('RELEASE_FILE_MAP_INVALID');
  seen.add(file.path);byPath.set(file.path,file.sha256);prior=file.path;
 }
 for(const path of REQUIRED_FILES)if(!seen.has(path))fail('RELEASE_REQUIRED_FILE_MISSING');
 return byPath;
}

export function validateControllerReleaseManifest(value,{expectedSourceSha}={}){
 if(!exactKeys(value,RELEASE_KEYS)||value.schema!==CONTROLLER_RELEASE_SCHEMA||
  !SHA40.test(value.sourceSha??'')||value.releaseId!==value.sourceSha||
  (expectedSourceSha!==undefined&&value.sourceSha!==expectedSourceSha)||
  !SHA64.test(value.operationsSha256??'')||
  value.dataRootRef!==SHARED_DATA_ROOT_REF)fail('RELEASE_MANIFEST_FIELDS_INVALID');
 const files=validateFiles(value.files);
 if(files.get('config/operations.json')!==value.operationsSha256)
  fail('RELEASE_OPERATIONS_DIGEST_MISMATCH');
 validateCompatibility(value.compatibility);
 return value;
}

export function parseControllerReleaseManifest(raw,{expectedSourceSha}={}){
 const {bytes,parsed}=canonicalJsonBytes(raw,'RELEASE_MANIFEST_BYTES_INVALID');
 const manifest=deepFreeze(validateControllerReleaseManifest(parsed,{expectedSourceSha}));
 return deepFreeze({
  manifest,
  manifestSha256:digest(bytes),
  releaseRootRelative:'releases/'+manifest.releaseId
 });
}

export function controllerReleaseRootRelative(sourceSha){
 if(!SHA40.test(sourceSha??''))fail('RELEASE_SOURCE_SHA_INVALID');
 return 'releases/'+sourceSha;
}

function validateParsedRelease(release){
 if(!plain(release)||!plain(release.manifest)||!SHA64.test(release.manifestSha256??''))
  fail('RELEASE_MANIFEST_PARSED_VALUE_INVALID');
 const manifest=validateControllerReleaseManifest(release.manifest);
 const canonical=Buffer.from(JSON.stringify(manifest)+'\\n','utf8');
 if(digest(canonical)!==release.manifestSha256||
  release.releaseRootRelative!=='releases/'+manifest.releaseId)
  fail('RELEASE_MANIFEST_DIGEST_MISMATCH');
 return manifest;
}
export function validateSeatReleasePointer(value,release){
 if(!exactKeys(value,POINTER_KEYS)||value.schema!==SEAT_RELEASE_POINTER_SCHEMA||
  !Number.isSafeInteger(value.seatId)||value.seatId<1||value.seatId>6||
  value.runnerName!==RUNNERS[value.seatId-1]||
  !Number.isSafeInteger(value.generation)||value.generation<1||
  !SHA40.test(value.releaseId??'')||
  !(value.previousReleaseId===null||SHA40.test(value.previousReleaseId??''))||
  !UUID_V4.test(value.pointerNonce??'')||
  typeof value.updatedAtUtc!=='string'||
  !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value.updatedAtUtc)||
  new Date(value.updatedAtUtc).toISOString()!==value.updatedAtUtc)
  fail('SEAT_RELEASE_POINTER_FIELDS_INVALID');
 const manifest=validateParsedRelease(release);
 if(value.releaseId!==manifest.sourceSha||
  value.releaseManifestSha256!==release.manifestSha256)
  fail('SEAT_RELEASE_POINTER_MANIFEST_MISMATCH');
 return value;
}

export function parseSeatReleasePointer(raw,release){
 const {bytes,parsed}=canonicalJsonBytes(raw,'SEAT_RELEASE_POINTER_BYTES_INVALID');
 const pointer=validateSeatReleasePointer(parsed,release);
 return Object.freeze({pointer,pointerSha256:digest(bytes)});
}

export function assertControllerReleasePairCompatible(current,next){
 const currentManifest=validateParsedRelease(current);
 const nextManifest=validateParsedRelease(next);
 const a=currentManifest.compatibility,b=nextManifest.compatibility;
 if(a.dataRootRef!==b.dataRootRef)fail('RELEASE_DATA_ROOT_MISMATCH');
 for(const name of CONTRACT_NAMES){
  const old=a.contracts[name],fresh=b.contracts[name];
  if(old.writes.some(version=>!fresh.reads.includes(version))||
   fresh.writes.some(version=>!old.reads.includes(version)))
   fail('RELEASE_SHARED_CONTRACT_INCOMPATIBLE');
 }
 return true;
}

// This is a pure pre-commit planner. It does not acquire a lease, write a
// pointer, stop a process, change a Runner, or authorize an operating update.
export function planSeatReleasePointerCas({
 currentPointer,currentRelease,nextPointer,nextRelease,expectedCurrent
}={}){
 validateParsedRelease(currentRelease);
 validateParsedRelease(nextRelease);
 validateSeatReleasePointer(currentPointer,currentRelease);
 validateSeatReleasePointer(nextPointer,nextRelease);
 if(!exactKeys(expectedCurrent,EXPECTED_KEYS)||
  expectedCurrent.seatId!==currentPointer.seatId||
  expectedCurrent.generation!==currentPointer.generation||
  expectedCurrent.releaseId!==currentPointer.releaseId||
  expectedCurrent.pointerNonce!==currentPointer.pointerNonce)
  fail('SEAT_RELEASE_POINTER_STALE_CAS');
 if(nextPointer.seatId!==currentPointer.seatId||
  nextPointer.runnerName!==currentPointer.runnerName||
  nextPointer.generation!==currentPointer.generation+1||
  nextPointer.previousReleaseId!==currentPointer.releaseId||
  nextPointer.releaseId===currentPointer.releaseId||
  nextPointer.pointerNonce===currentPointer.pointerNonce)
  fail('SEAT_RELEASE_POINTER_TRANSITION_INVALID');
 assertControllerReleasePairCompatible(currentRelease,nextRelease);
 return Object.freeze({
  schema:SEAT_RELEASE_CAS_PLAN_SCHEMA,
  status:'VALIDATED_NOT_COMMITTED',
  seatId:currentPointer.seatId,
  runnerName:currentPointer.runnerName,
  expectedCurrent:Object.freeze({
   generation:currentPointer.generation,releaseId:currentPointer.releaseId,
   pointerNonce:currentPointer.pointerNonce
  }),
  next:Object.freeze({
   generation:nextPointer.generation,releaseId:nextPointer.releaseId,
   releaseManifestSha256:nextPointer.releaseManifestSha256,
   pointerNonce:nextPointer.pointerNonce
  }),
  previousReleaseRoot:controllerReleaseRootRelative(currentPointer.releaseId),
  nextReleaseRoot:controllerReleaseRootRelative(nextPointer.releaseId),
  unchangedSeatIds:Object.freeze(RUNNERS.map((_,i)=>i+1).filter(n=>n!==currentPointer.seatId)),
  pointerWritePerformed:false,
  processActionPerformed:false,
  operatingAuthorization:false
 });
}
