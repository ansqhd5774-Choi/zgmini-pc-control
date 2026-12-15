// Independently verify the fixed Legacy Core invocation receipt against the
// approved checkout, exact producer source bytes, config and completion record.
// Read-only only: no Task start, scheduler mutation, DB/provider access or write.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {readActiveCoreSourceIdentity,selectCoreGitBinary} from './core-runtime-source-readonly.mjs';

const DATA_ROOT=String.raw`E:\ZGmini\data`;
const HOME=DATA_ROOT+'/pc-writer';
const PROJECTS=String.raw`E:\ZGmini\projects`;
const SOURCE_ROOT=PROJECTS+'/zgmini-earnings-history-pc-release';
const RECEIPT_FILE=HOME+'/local-core-release-last-run.json';
const COMPLETION_FILE=HOME+'/local-cycle-last-run.json';
const CONFIG_FILE=HOME+'/config.json';
const ENTRY='scripts/pc-writer/local-cycle.mjs';
const PROOFS=Object.freeze([
 'scripts/pc-writer/core-cycle-id.mjs',
 'scripts/pc-writer/core-origin-runtime.mjs',
 'scripts/pc-writer/core-origin-wmi.mjs',
]);
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const COMPLETE=new Set(['COMPLETE','COMPLETE_WITH_COLLECTION_GAPS']);
const digest=b=>createHash('sha256').update(b).digest('hex');
const fail=code=>Object.freeze({status:'UNVERIFIED',code,
 independentProofVerified:false,operationalWrites:0,providerCalls:0,
 d1Writes:0,sqliteOpened:false});
const samePath=(a,b)=>path.win32.normalize(a).toLowerCase()===path.win32.normalize(b).toLowerCase();
const isoMs=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?Date.parse(value):null;
const expectedParentCommandHashes=new Set([String.raw`"E:\ZGmini\runtime\node.exe" "E:\ZGmini\data\pc-writer\core-release-entry.mjs" --publish`,String.raw`E:\ZGmini\runtime\node.exe "E:\ZGmini\data\pc-writer\core-release-entry.mjs" --publish`,String.raw`"E:\ZGmini\runtime\node.exe" E:\ZGmini\data\pc-writer\core-release-entry.mjs --publish`,String.raw`E:\ZGmini\runtime\node.exe E:\ZGmini\data\pc-writer\core-release-entry.mjs --publish`].map(command=>digest(Buffer.from(command,'utf8'))));

function safeJson(bytes,code){
 try{
  const value=JSON.parse(bytes.toString('utf8'));
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('JSON_OBJECT_REQUIRED');
  return value;
 }catch{throw Object.assign(Error(code),{code});}
}
function verifyGitCheckoutBytes(actual,blob){
 if(!Buffer.isBuffer(actual)||!Buffer.isBuffer(blob))return false;
 if(actual.equals(blob))return true;
 // Permit only the exact LF-to-CRLF checkout transform. No trimming,
 // Unicode normalization, filters, or arbitrary source rewriting.
 if(blob.includes(13))return false;
 const text=blob.toString('utf8');
 if(!Buffer.from(text,'utf8').equals(blob))return false;
 return actual.equals(Buffer.from(text.replace(/\n/g,'\r\n'),'utf8'));
}
function validateReceipt(receipt,completion,identity,config,hashes,completionSha,configSha,receiptSha){
 if(receipt?.schema!=='ZGMINI_LEGACY_CORE_INVOCATION_V1'||
  receipt.status!=='CHILD_EXIT_OBSERVED'||receipt.exitCode!==0||
  receipt.taskOriginVerified!==true||receipt.worktreeClean!==true)
  return 'LEGACY_RECEIPT_STATUS_INVALID';
 if(!SHA40.test(identity?.sourceSha??'')||identity.status!=='VERIFIED'||
  identity.approvedSourceSha!==identity.sourceSha||receipt.source!==identity.sourceSha||
  completion.coreCheckoutSourceSha!==identity.sourceSha)
  return 'LEGACY_RECEIPT_APPROVED_SOURCE_MISMATCH';
 if(config?.source!==identity.sourceSha||config.enabled!==true||
  config.collectionTarget!=='pc'||config.coreRelease)
  return 'LEGACY_RECEIPT_CONFIG_BINDING_MISMATCH';
 if(!SHA64.test(receipt.configSha256??'')||receipt.configSha256!==configSha)
  return 'LEGACY_RECEIPT_CONFIG_HASH_MISMATCH';
 if(!SHA64.test(receipt.completionFileSha256??'')||
  receipt.completionFileSha256!==completionSha)
  return 'LEGACY_RECEIPT_COMPLETION_HASH_MISMATCH';
 if(!SHA64.test(receipt.parentCommandLineSha256??'')||
  !expectedParentCommandHashes.has(receipt.parentCommandLineSha256))
  return 'LEGACY_RECEIPT_PARENT_COMMAND_MISMATCH';
 if(!SHA40.test(receipt.source??'')||!UUID.test(receipt.runId??'')||
  !UUID.test(receipt.coreCycleId??''))
  return 'LEGACY_RECEIPT_IDENTITY_INVALID';
 if(!Number.isSafeInteger(receipt.parentPid)||receipt.parentPid<1||
  !Number.isSafeInteger(receipt.parentCreatedAtMs)||receipt.parentCreatedAtMs<1||
  !Number.isSafeInteger(receipt.childPid)||receipt.childPid<1||
  !Number.isSafeInteger(receipt.childCreatedAtMs)||receipt.childCreatedAtMs<1||
  receipt.childParentPid!==receipt.parentPid)
  return 'LEGACY_RECEIPT_PROCESS_IDENTITY_INVALID';
 if(completion.lane!=='core'||!COMPLETE.has(completion.status)||
  completion.publicationExit!==0||completion.coreCycleId!==receipt.coreCycleId||
  completion.status!==receipt.coreStatus||
  completion.publicationExit!==receipt.publicationExit||
  completion.collectionExit!==receipt.collectionExit||
  completion.coreParentPid!==receipt.parentPid||
  completion.coreProcessPid!==receipt.childPid||
  completion.coreProcessPid!==receipt.childPid||
  completion.coreParentPid!==receipt.childParentPid||
  completion.coreNodeCreatedAtMs!==receipt.childCreatedAtMs||
  completion.coreOriginEvidence!=='TASK_ENGINE_WMI_CAPTURED_AT_START'||
  completion.coreOriginCode!=='CORE_TASK_ENGINE_CAPTURED_AT_START')
  return 'LEGACY_RECEIPT_COMPLETION_MISMATCH';
 if(receipt.coreCycleStartedAt!==completion.coreCycleStartedAt||
  receipt.completedAt!==completion.at||
  !Number.isFinite(isoMs(receipt.coreCycleStartedAt))||
  !Number.isFinite(isoMs(receipt.completedAt))||
  isoMs(receipt.completedAt)<isoMs(receipt.coreCycleStartedAt))
  return 'LEGACY_RECEIPT_TIMELINE_MISMATCH';
 if(receipt.parentCreatedAtMs>isoMs(receipt.coreCycleStartedAt)||
  receipt.childCreatedAtMs<receipt.parentCreatedAtMs||
  Math.abs(receipt.childCreatedAtMs-isoMs(receipt.coreCycleStartedAt))>30000)
  return 'LEGACY_RECEIPT_PROCESS_TIME_MISMATCH';
 if(!SHA64.test(receipt.coreEntrypointSha256??'')||
  hashes[ENTRY]!==receipt.coreEntrypointSha256)
  return 'LEGACY_RECEIPT_ENTRYPOINT_HASH_MISMATCH';
 if(!receipt.coreProofFileSha256||typeof receipt.coreProofFileSha256!=='object'||
  Array.isArray(receipt.coreProofFileSha256))
  return 'LEGACY_RECEIPT_PROOF_HASHES_MISSING';
 for(const file of PROOFS){
  const name=path.posix.basename(file);
  if(!SHA64.test(receipt.coreProofFileSha256[name]??'')||
   hashes[file]!==receipt.coreProofFileSha256[name])
   return 'LEGACY_RECEIPT_PROOF_FILE_HASH_MISMATCH';
 }
 if(completion.coreEntrypointSha256!==receipt.coreEntrypointSha256||
  PROOFS.some(file=>completion.coreProofFileSha256?.[path.posix.basename(file)]!==receipt.coreProofFileSha256?.[path.posix.basename(file)]))
  return 'LEGACY_RECEIPT_COMPLETION_PRODUCER_HASH_MISMATCH';
 if(!SHA64.test(receiptSha))return 'LEGACY_RECEIPT_HASH_INVALID';
 return null;
}

/** Pure decision boundary. Every input is independently read by the caller. */
export function classifyLegacyCoreInvocationProof({
 receipt,completion,identity,config,hashes,receiptSha256,
 completionSha256,configSha256,
}={}){
 const code=validateReceipt(receipt,completion,identity,config,hashes??{},
  completionSha256,configSha256,receiptSha256);
 if(code)return fail(code);
 return Object.freeze({
  status:'VERIFIED',code:'LEGACY_CORE_INVOCATION_PROOF_VERIFIED',
  independentProofVerified:true,evidenceKind:'INDEPENDENT_CHECKOUT_FILE_READ',
  sourceSha:identity.sourceSha,coreCycleId:receipt.coreCycleId,
  receiptSha256,completionSha256,configSha256,
  coreEntrypointSha256:hashes[ENTRY],
  coreProofFileSha256:Object.freeze(Object.fromEntries(PROOFS.map(file=>
   [path.posix.basename(file),hashes[file]]))),
  parentPid:receipt.parentPid,childPid:receipt.childPid,
  childCreatedAtMs:receipt.childCreatedAtMs,
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,
 });
}

/**
 * Read only the fixed operator-owned paths. Dependencies are injectable for
 * deterministic tests; the public path names are not caller-selectable.
 */
export function readLegacyCoreInvocationProof({
 platform=process.platform,
 readFixed=readFixedReadonlyBytes,
 identityReader=readActiveCoreSourceIdentity,
 gitBinary=selectCoreGitBinary(),
 gitStatus=()=>execFileSync(gitBinary,
  ['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',
   '-C',SOURCE_ROOT,'status','--porcelain','--untracked-files=no'],
  {cwd:SOURCE_ROOT,encoding:'utf8',windowsHide:true,shell:false,timeout:5000,
   maxBuffer:256_000,stdio:['ignore','pipe','ignore'],
   env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}),
 gitBlob=(sourceSha,relative)=>execFileSync(gitBinary,
  ['--no-optional-locks','-c','core.fsmonitor=false','-c','core.untrackedCache=false',
   '-C',SOURCE_ROOT,'cat-file','blob',sourceSha+':'+relative],
  {cwd:SOURCE_ROOT,encoding:null,windowsHide:true,shell:false,timeout:5000,
   maxBuffer:2_000_000,stdio:['ignore','pipe','ignore'],
   env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}}),
 realpath=fs.realpathSync.native,
}={}){
 if(platform!=='win32')return fail('LEGACY_RECEIPT_WINDOWS_REQUIRED');
 try{
  const sourceCanonical=realpath(SOURCE_ROOT);
  if(!samePath(sourceCanonical,SOURCE_ROOT))return fail('LEGACY_RECEIPT_SOURCE_ROOT_NOT_FIXED');
  const read=(file,root,maxBytes)=>{
   const result=readFixed(file,{verifiedRoot:root,minBytes:2,maxBytes});
   if(!result?.ok||!Buffer.isBuffer(result.bytes))throw Error('LEGACY_RECEIPT_FIXED_READ_FAILED');
   if(!samePath(realpath(file),file))throw Error('LEGACY_RECEIPT_PATH_REPARSE');
   return result.bytes;
  };
  const configBytes=read(CONFIG_FILE,DATA_ROOT,65536);
  const receiptBytes=read(RECEIPT_FILE,DATA_ROOT,2_000_000);
  const completionBytes=read(COMPLETION_FILE,DATA_ROOT,2_000_000);
  const config=safeJson(configBytes,'LEGACY_RECEIPT_CONFIG_JSON_INVALID');
  const envelope=safeJson(receiptBytes,'LEGACY_RECEIPT_JSON_INVALID');
  const receipt=envelope.legacyInvocation;
  if(typeof envelope.at!=='string'||!Number.isFinite(Date.parse(envelope.at)))
   return fail('LEGACY_RECEIPT_ENVELOPE_TIME_INVALID');
  const completion=safeJson(completionBytes,'LEGACY_RECEIPT_COMPLETION_JSON_INVALID');
  if(!receipt||typeof receipt!=='object'||Array.isArray(receipt))
   return fail('LEGACY_RECEIPT_ENVELOPE_INVOCATION_MISSING');
  if(envelope.status!=='CHILD_EXIT_OBSERVED')
   return fail('LEGACY_RECEIPT_ENVELOPE_STATUS_INVALID');
  if(envelope.exitCode!==0)
   return fail('LEGACY_RECEIPT_ENVELOPE_EXIT_CODE_INVALID');
  if(envelope.source!==receipt.source)
   return fail('LEGACY_RECEIPT_ENVELOPE_SOURCE_MISMATCH');
  if(envelope.runId!==receipt.runId)
   return fail('LEGACY_RECEIPT_ENVELOPE_RUN_ID_MISMATCH');
  if(envelope.legacyInvocationStatus!=='VERIFIED')
   return fail('LEGACY_RECEIPT_ENVELOPE_INVOCATION_STATUS_INVALID');
  const configSha256=digest(configBytes),receiptSha256=digest(receiptBytes);
  const completionSha256=digest(completionBytes);
  const identity=identityReader(SOURCE_ROOT,{configFile:CONFIG_FILE});
  if(identity?.status!=='VERIFIED'||identity.sourceSha!==config.source||
   identity.approvedSourceSha!==config.source)return fail('LEGACY_RECEIPT_APPROVED_CHECKOUT_UNVERIFIED');
  const worktreeBefore=gitStatus();
  if(typeof worktreeBefore!=='string'||worktreeBefore.trim()!=='')
   return fail('LEGACY_RECEIPT_WORKTREE_NOT_CLEAN');
  const hashes={};
  const relatives=[ENTRY,...PROOFS];
  for(const relative of relatives){
   const absolute=path.win32.join(SOURCE_ROOT,...relative.split('/'));
   const bytes=read(absolute,SOURCE_ROOT,2_000_000);
   const blob=gitBlob(identity.sourceSha,relative);
   if(!verifyGitCheckoutBytes(bytes,blob))return fail('LEGACY_RECEIPT_SOURCE_BLOB_MISMATCH');
   hashes[relative]=digest(bytes);
  }
  const entryIdentity=identity.files?.find(f=>f.path===ENTRY);
  if(!entryIdentity||entryIdentity.sha256!==hashes[ENTRY])
   return fail('LEGACY_RECEIPT_ENTRY_IDENTITY_MISMATCH');
  const first=classifyLegacyCoreInvocationProof({
   receipt,completion,identity,config,hashes,receiptSha256,
   completionSha256,configSha256,
  });
  if(first.status!=='VERIFIED')return first;
  // Re-read every record, every producer file and approved source identity.
  // Any concurrent replacement or source/config drift invalidates the proof.
  const configAgain=read(CONFIG_FILE,DATA_ROOT,65536);
  const receiptAgain=read(RECEIPT_FILE,DATA_ROOT,2_000_000);
  const completionAgain=read(COMPLETION_FILE,DATA_ROOT,2_000_000);
  if(digest(configAgain)!==digest(configBytes)||
   digest(receiptAgain)!==digest(receiptBytes)||
   digest(completionAgain)!==digest(completionBytes))
   return fail('LEGACY_RECEIPT_RECORD_CHANGED_DURING_READ');
  for(const relative of relatives){
   const absolute=path.win32.join(SOURCE_ROOT,...relative.split('/'));
   const again=read(absolute,SOURCE_ROOT,2_000_000);
   if(digest(again)!==hashes[relative])return fail('LEGACY_RECEIPT_SOURCE_CHANGED_DURING_READ');
  }
  const worktreeAfter=gitStatus();
  if(typeof worktreeAfter!=='string'||worktreeAfter!==worktreeBefore||worktreeAfter.trim()!=='')
   return fail('LEGACY_RECEIPT_WORKTREE_CHANGED_DURING_READ');
  const identityAgain=identityReader(SOURCE_ROOT,{configFile:CONFIG_FILE});
  if(JSON.stringify(identityAgain)!==JSON.stringify(identity))
   return fail('LEGACY_RECEIPT_SOURCE_IDENTITY_CHANGED_DURING_READ');
  return Object.freeze({...first,receipt,receiptObjectSha256:digest(Buffer.from(JSON.stringify(receipt),'utf8')),
   checkpoint:{receiptSha256,completionSha256,configSha256,
    sourceSha:identity.sourceSha,proofHashes:Object.freeze(hashes)}});
 }catch(error){
  const code=error?.code;
  return fail(typeof code==='string'&&/^LEGACY_RECEIPT_[A-Z0-9_]+$/.test(code)
   ?code:'LEGACY_RECEIPT_READ_UNAVAILABLE');
 }
}


/**
 * Safe A-operation projection. Never return the raw receipt, WMI command line,
 * process IDs, private config values, or local filesystem paths to the job
 * result. The detailed object remains in-memory for Hybrid policy only.
 */
export function projectLegacyCoreInvocationProof(observation){
 const code=typeof observation?.code==='string'&&/^[A-Z0-9_]{1,96}$/.test(observation.code)
  ?observation.code:'LEGACY_RECEIPT_OBSERVATION_UNAVAILABLE';
 const effects={operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 if(observation?.status!=='VERIFIED'||observation?.independentProofVerified!==true)
  return Object.freeze({
   status:'STATE_UNKNOWN',code,
   evidenceScope:'LIVE_FIXED_LEGACY_CORE_RECEIPT_AND_APPROVED_SOURCE',
   independentProofVerified:false,...effects,
  });
 const hashes=observation.coreProofFileSha256;
 if(!SHA40.test(observation.sourceSha??'')||!UUID.test(observation.coreCycleId??'')||
  !SHA64.test(observation.receiptSha256??'')||
  !SHA64.test(observation.completionSha256??'')||
  !SHA64.test(observation.configSha256??'')||
  !SHA64.test(observation.coreEntrypointSha256??'')||
  !hashes||!['core-cycle-id.mjs','core-origin-runtime.mjs','core-origin-wmi.mjs']
   .every(name=>SHA64.test(hashes[name]??'')))
  return Object.freeze({status:'STATE_UNKNOWN',code:'LEGACY_RECEIPT_PROJECTION_INVALID',
   evidenceScope:'LIVE_FIXED_LEGACY_CORE_RECEIPT_AND_APPROVED_SOURCE',
   independentProofVerified:false,...effects});
 return Object.freeze({
  status:'PASS',code:'LEGACY_CORE_INVOCATION_PROOF_VERIFIED',
  evidenceScope:'LIVE_FIXED_LEGACY_CORE_RECEIPT_AND_APPROVED_SOURCE',
  independentProofVerified:true,sourceSha:observation.sourceSha,
  coreCycleId:observation.coreCycleId,
  receiptSha256:observation.receiptSha256,
  completionSha256:observation.completionSha256,
  configSha256:observation.configSha256,
  coreEntrypointSha256:observation.coreEntrypointSha256,
  coreProofFileSha256:Object.freeze({
   'core-cycle-id.mjs':hashes['core-cycle-id.mjs'],
   'core-origin-runtime.mjs':hashes['core-origin-runtime.mjs'],
   'core-origin-wmi.mjs':hashes['core-origin-wmi.mjs'],
  }),
  ...effects,
 });
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 console.log(JSON.stringify(readLegacyCoreInvocationProof()));
}
