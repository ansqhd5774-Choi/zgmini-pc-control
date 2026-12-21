import path from 'node:path';

/**
 * Creates operation-scoped handlers without eagerly loading observer modules.
 * Each observer is imported only after the request has been authenticated,
 * routed, and admitted by the durable per-request claim path.
 */
export function createIndependentCasOperationHandlers({maintenance,controlRoot='E:/ZGmini/automation/pc-control',env=process.env,observe,isAlive,policy,io,readAcl,run}={}){
 const cas=async({request,identity})=>{
  const observer=observe??(await import('./independent-cas-local-observation.mjs')).observeLocalCas;
  return observer({request,identity,root:maintenance,
   startup:path.join(env.APPDATA??'','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs'),isAlive});
 };
 return Object.freeze({
  CAS:cas,
  CONTROLLER_B:async({request})=>{
   const {observeIndependentControllerB,controllerBObservationResult}=await import('./independent-controller-b-observation.mjs');
   return controllerBObservationResult(observeIndependentControllerB({
    root:maintenance,expectedManifestSha256:request.expectedManifestSha256,io}));
  },
  WRITER_INSTALL:async({request,identity})=>{
   const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_PREIMAGE_PRE_CAS_UNVERIFIED',executionAuthorized:false};
   const {observeIndependentWriter}=await import('./independent-cas-writer-observation.mjs');
   const result=await observeIndependentWriter();
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_PREIMAGE_POST_CAS_UNVERIFIED',executionAuthorized:false};
   return result;
  },
  WRITER_REFRESH:async({request,identity})=>{
   const input={request:{...request,operation:'operating-policy-cas-readonly'},identity};
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_PRE_CAS_UNVERIFIED',executionAuthorized:false};
   const {observeIndependentWriterBundleRefresh}=await import('./independent-cas-writer-observation.mjs');
   const result=await observeIndependentWriterBundleRefresh({root:controlRoot,policy,readAcl:()=>readAcl({run})});
   if((await cas(input))?.status!=='PASS')return {status:'UNKNOWN',code:'WRITER_BUNDLE_REFRESH_POST_CAS_UNVERIFIED',executionAuthorized:false};
   return result;
  }
 });
}

// Common, immutable-source, stored-data research. It is deliberately separate
// from Writer installation/publication: new research functions need no new
// Controller operation and cannot inherit operational write authority.
import fs from 'node:fs';
import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {spawn as spawnProcess,execFileSync} from 'node:child_process';
import {publicTechnicalCode} from './independent-cas-projection.mjs';
const researchHash=b=>createHash('sha256').update(b).digest('hex');
const researchNeed=(x,code)=>{if(!x)throw Object.assign(Error(code),{code});};

// Isolated budget for read-only independent research; shared heavy leases remain unchanged.
export const independentResearchBudget=Object.freeze({
 maxConcurrent:2,
 maxOldSpaceMiB:1536,
 systemHeadroomMiB:1024,
 processOverheadMiB:1024
});
const RESEARCH_MIB=1024*1024;
const independentResearchLaunchClaims=new Set();
export function independentResearchCapacity(freeBytes,activeCount=0){
 if(!Number.isFinite(freeBytes)||freeBytes<0||!Number.isInteger(activeCount)||activeCount<0)return 0;
 // Preserve the established 1 GiB single-worker admission. Additional workers
 // reserve their full budget against CURRENT free RAM; running RSS is already deducted.
 if(freeBytes<1024*RESEARCH_MIB)return Math.min(activeCount,independentResearchBudget.maxConcurrent);
 const perProcessMiB=independentResearchBudget.maxOldSpaceMiB+
  independentResearchBudget.processOverheadMiB;
 const availableMiB=Math.max(0,freeBytes/RESEARCH_MIB-
  independentResearchBudget.systemHeadroomMiB);
 return Math.min(independentResearchBudget.maxConcurrent,
  Math.max(1,activeCount+Math.floor(availableMiB/perProcessMiB)));
}
const researchRelative=p=>typeof p==='string'&&p.length<=240&&/^[a-zA-Z0-9][a-zA-Z0-9_./-]*$/.test(p)&&!p.split('/').some(x=>!x||x==='.'||x==='..'||/^\./.test(x));
// A retained result is an explicit direct argument, not an arbitrary file path.
const retainedRef=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.hasOwn(v,'$researchResult');
function validateRetainedRef(v){
 const a=v.$researchResult,keys=['issueNumber','requestId','sourceSha','resultSha256'];
 researchNeed(Object.keys(v).length===1&&a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).length===keys.length&&keys.every(k=>Object.hasOwn(a,k))&&Number.isSafeInteger(a.issueNumber)&&a.issueNumber>0&&/^pc-[a-z0-9-]{5,76}$/.test(a.requestId??'')&&/^[a-f0-9]{40}$/.test(a.sourceSha??'')&&/^[a-f0-9]{64}$/.test(a.resultSha256??''),'RESEARCH_REQUEST_INVALID');
 return a;
}
export function validateIndependentResearchRequest(r){
 const keys=['schema','requestId','sourceRepository','sourceSha','entry','exportName','args','readPaths','packages','timeoutSeconds','checks'];
 researchNeed(r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k)),'RESEARCH_REQUEST_INVALID');
 researchNeed(r.schema==='ZGMINI_INDEPENDENT_RESEARCH_V1'&&/^pc-[a-z0-9-]{5,76}$/.test(r.requestId??'')&&r.sourceRepository==='ansqhd5774-Choi/zgmini'&&/^[a-f0-9]{40}$/.test(r.sourceSha??''),'RESEARCH_SOURCE_INVALID');
 researchNeed(researchRelative(r.entry)&&r.entry.endsWith('.mjs')&&/^[a-zA-Z_$][a-zA-Z0-9_$]{0,100}$/.test(r.exportName??''),'RESEARCH_ENTRY_INVALID');
 researchNeed(Array.isArray(r.args)&&Buffer.byteLength(JSON.stringify(r.args))<=16384&&Array.isArray(r.readPaths)&&r.readPaths.length<=12&&new Set(r.readPaths).size===r.readPaths.length,'RESEARCH_INPUT_INVALID');
 const retained=r.args.filter(retainedRef).map(validateRetainedRef);
 researchNeed(retained.length<=4&&new Set(retained.map(a=>a.issueNumber)).size===retained.length&&retained.every(a=>a.requestId!==r.requestId),'RESEARCH_REQUEST_INVALID');
 for(const p of r.readPaths)researchNeed(researchRelative(p)&&!/(^|\/)(?:.*(?:credential|secret|token)|config|.*\.env|.*\.key)(?:[./]|$)/i.test(p),'RESEARCH_READ_SCOPE_INVALID');
 researchNeed(Array.isArray(r.packages)&&r.packages.length<=8&&new Set(r.packages).size===r.packages.length&&r.packages.every(p=>/^(?:@[a-z0-9-]+\/)?[a-z0-9-]+$/.test(p)),'RESEARCH_PACKAGES_INVALID');
 researchNeed(Number.isSafeInteger(r.timeoutSeconds)&&r.timeoutSeconds>=10&&r.timeoutSeconds<=600,'RESEARCH_TIMEOUT_INVALID');
 researchNeed(Array.isArray(r.checks)&&r.checks.length<=32&&r.checks.every(c=>c&&Object.keys(c).every(k=>['id','pointer','length','finiteFields'].includes(k))&&/^[a-z0-9-]{1,60}$/.test(c.id??'')&&typeof c.pointer==='string'&&/^\/(?:[a-zA-Z0-9_-]+\/?)*$/.test(c.pointer)&&Number.isSafeInteger(c.length)&&c.length>=0&&c.length<=100000&&(!c.finiteFields||(Array.isArray(c.finiteFields)&&c.finiteFields.length<=32&&c.finiteFields.every(x=>/^[a-zA-Z0-9_-]{1,40}$/.test(x))))),'RESEARCH_CHECKS_INVALID');
 return r;
}
export function checkIndependentResearchResult(value,checks){
 return checks.map(c=>{let v=value;for(const k of c.pointer.slice(1).split('/'))v=v&&Object.hasOwn(v,k)?v[k]:undefined;
 const fields=c.finiteFields??[];const observed=Array.isArray(v)?v.length:null;
 return {id:c.id,passed:observed===c.length&&(!fields.length||v.every(x=>x&&fields.every(k=>typeof x[k]==='number'&&Number.isFinite(x[k])))),observedCount:observed,finiteValueCount:Array.isArray(v)?v.reduce((n,x)=>n+fields.filter(k=>typeof x?.[k]==='number'&&Number.isFinite(x[k])).length,0):0};});
}
export function cachedIndependentResearchReader(readJson,{cacheRoot=path.join(os.tmpdir(),'zgmini-research-immutable-blobs')}={}){
 return async endpoint=>{
  const match=/^git\/blobs\/([a-f0-9]{40})$/.exec(endpoint);
  if(!match)return readJson(endpoint);
  fs.mkdirSync(cacheRoot,{recursive:true});
  const file=path.join(cacheRoot,match[1]+'.json');
  if(fs.existsSync(file)){const st=fs.lstatSync(file);researchNeed(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=2*1024*1024,'RESEARCH_CACHE_UNTRUSTED');return JSON.parse(fs.readFileSync(file));}
  const value=await readJson(endpoint);
  // Only content-addressed public source blobs are cached, never data/results.
  const bytes=Buffer.from(value?.content??'','base64');
  researchNeed(value?.sha===match[1]&&value.encoding==='base64'&&createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')===match[1],'RESEARCH_BLOB_HASH_MISMATCH');
  try{fs.writeFileSync(file,JSON.stringify(value),{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
  return value;
 };
}
function writeResearchState(file,value,{exclusive=false}={}){
 if(exclusive){const fd=fs.openSync(file,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}return;}
 const tmp=file+'.'+randomUUID()+'.tmp';const fd=fs.openSync(tmp,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(value));fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 fs.renameSync(tmp,file);
}
export async function stageIndependentResearchSource(r,root,readJson,onStage=()=>{}){
 validateIndependentResearchRequest(r);
 onStage('SOURCE_COMMIT',null);
 const commit=await readJson('git/commits/'+r.sourceSha);
 researchNeed(commit?.sha===r.sourceSha&&/^[a-f0-9]{40}$/.test(commit.tree?.sha??''),'RESEARCH_COMMIT_UNVERIFIED');
 onStage('SOURCE_TREE',null);
 const tree=await readJson('git/trees/'+commit.tree.sha+'?recursive=1');
 researchNeed(tree?.sha===commit.tree.sha&&tree.truncated===false&&Array.isArray(tree.tree),'RESEARCH_TREE_INCOMPLETE');
 const entries=new Map(tree.tree.map(x=>[x.path,x]));const seen=new Set(),queue=[r.entry],files=[];let total=0;
 while(queue.length){
  const rel=queue.shift();if(seen.has(rel))continue;seen.add(rel);
  onStage('SOURCE_BLOB',rel);
  const entry=entries.get(rel);researchNeed(entry?.type==='blob'&&['100644','100755'].includes(entry.mode)&&researchRelative(rel)&&/\.(?:mjs|js|json)$/.test(rel),'RESEARCH_MODULE_UNVERIFIED');
  researchNeed(seen.size<=128&&entry.size<=1048576,'RESEARCH_SOURCE_LIMIT');
  const blob=await readJson('git/blobs/'+entry.sha);
  researchNeed(blob?.sha===entry.sha&&blob.encoding==='base64'&&typeof blob.content==='string','RESEARCH_BLOB_INVALID');
  const bytes=Buffer.from(blob.content,'base64');
  researchNeed(bytes.length===entry.size&&createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')===entry.sha,'RESEARCH_BLOB_HASH_MISMATCH');
  total+=bytes.length;researchNeed(total<=8*1024*1024,'RESEARCH_SOURCE_LIMIT');
  const dest=path.join(root,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes,{flag:'wx'});
  files.push({path:rel,blobSha:entry.sha,sha256:researchHash(bytes)});
  if(/\.(?:mjs|js)$/.test(rel))for(const match of bytes.toString('utf8').matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"]([^'"]+)['"]/g)){
   const spec=match[1];if(spec.startsWith('.')){
    const target=path.posix.normalize(path.posix.join(path.posix.dirname(rel),spec));
    researchNeed(researchRelative(target),'RESEARCH_IMPORT_OUTSIDE_SOURCE');queue.push(target);
   }
  }
 }
 return {sourceSha:r.sourceSha,treeSha:commit.tree.sha,files};
}
// Only a successful, immutable, hash-bound artifact from the trusted receipt
// root is admitted. The child receives read access to that one file, not the root.
// A completed result may be inspected even when its requested checks failed.
// Preserve its original verdict; the artifact and identity checks remain mandatory.
export function isReusableResearchTerminal(terminal){
 if(terminal?.researchSummary?.completed!==true)return false;
 return (terminal.status==='PASS'&&terminal.code==='RESEARCH_COMPLETED')||
  (terminal.status==='FAIL'&&terminal.code==='RESEARCH_RESULT_CHECK_FAILED');
}
export function resolveRetainedResearchInput(receipts,ref){
 validateRetainedRef({$researchResult:ref});
 const root=fs.realpathSync.native(receipts);
 const checkedFile=(name,max)=>{
  const file=path.join(root,name),st=fs.lstatSync(file);
  researchNeed(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=max&&path.relative(file,fs.realpathSync.native(file))==='','RESEARCH_RESULT_ARCHIVE_MISMATCH');
  return file;
 };
 const state=JSON.parse(fs.readFileSync(checkedFile('research-'+ref.requestId+'.json',131072)));
 const terminal=state.terminal;
 researchNeed(state.schema==='ZGMINI_RESEARCH_EXECUTION_V1'&&state.issueNumber===ref.issueNumber&&state.requestId===ref.requestId&&state.sourceSha===ref.sourceSha&&isReusableResearchTerminal(terminal)&&terminal.researchSummary.sourceSha===ref.sourceSha&&terminal.researchSummary.resultSha256===ref.resultSha256,'RESEARCH_RESULT_ARCHIVE_MISMATCH');
 const file=checkedFile('research-result-'+ref.issueNumber+'.json',32*1024*1024);
 const bytes=fs.readFileSync(file),artifact=JSON.parse(bytes);
 researchNeed(researchHash(bytes)===ref.resultSha256&&artifact.schema==='ZGMINI_RESEARCH_PRIVATE_RESULT_V1'&&artifact.status==='COMPLETED'&&artifact.requestId===ref.requestId&&artifact.sourceSha===ref.sourceSha&&artifact.nonce===state.nonce&&Object.hasOwn(artifact,'value'),'RESEARCH_RESULT_ARCHIVE_MISMATCH');
 return file;
}
// Transfer the entire retained result, without per-analysis field projections.
// The transport is parent-only; research children never receive GitHub credentials.
export const privateResearchRepository='ansqhd5774-Choi/zgmini-private-results';
export const RESEARCH_FAILURE_CODES=Object.freeze(['ERR_ACCESS_DENIED','RESEARCH_EFFECT_NOT_ALLOWED','RESEARCH_EXPORT_NOT_FOUND','RESEARCH_RESULT_TOO_LARGE','RESEARCH_INPUT_INVALID','RESEARCH_IMPORT_FAILED','RESEARCH_SERIALIZATION_FAILED','RESEARCH_FUNCTION_FAILED']);
export const RESEARCH_STAGES=Object.freeze(['IMPORT','EXPORT_CHECK','INPUT_RESOLVE','FUNCTION_EXECUTE','RESULT_SERIALIZE','RESULT_COMMIT','LAUNCH','CHILD_EXIT','UNKNOWN']);
export const RESEARCH_ERROR_CLASSES=Object.freeze(['Error','TypeError','RangeError','ReferenceError','SyntaxError','URIError','EvalError','AggregateError','NonErrorThrow','NullThrow']);
const RESEARCH_POSIX_CODES=new Set(['ENOENT','EACCES','EPERM','EISDIR','ENOTDIR','EMFILE','ENOMEM']);
export function normalizeResearchDiagnosticCode(v){
 if(typeof v!=='string')return null;
 if(RESEARCH_ERROR_CLASSES.includes(v)||RESEARCH_POSIX_CODES.has(v))return v;
 if(/^ERR_[A-Z0-9_]{1,60}$/.test(v)||/^[A-Z][A-Z0-9_]{2,79}$/.test(v))return v;
 return null;
}
export function normalizeResearchSourceLocation(v){
 if(typeof v!=='string'||v.length===0||v.length>190)return null;
 if(v.includes('..')||v.includes('\\')||/^[A-Za-z]:/.test(v))return null;
 return /^[A-Za-z0-9_./-]+(?::[1-9][0-9]{0,6})?$/.test(v)?v:null;
}
export function normalizeResearchFailureDiagnostics(raw){
 const failureCode=RESEARCH_FAILURE_CODES.includes(raw?.failureCode)?raw.failureCode:RESEARCH_FAILURE_CODES.includes(raw?.code)?raw.code:null;
 const errorClass=RESEARCH_ERROR_CLASSES.includes(raw?.errorClass)?raw.errorClass:null;
 const diagnosticCode=normalizeResearchDiagnosticCode(raw?.diagnosticCode)??errorClass;
 const stage=RESEARCH_STAGES.includes(raw?.stage)?raw.stage:null;
 const sourceLocation=normalizeResearchSourceLocation(raw?.sourceLocation);
 const diagnosticMissingReason=raw?.status==='COMPLETED'||raw?.completed===true?null:(diagnosticCode?null:'FAILURE_DIAGNOSTIC_MISSING');
 return {failureCode,diagnosticCode,errorClass,stage,sourceLocation,diagnosticMissingReason};
}
export function deliverRetainedResearchResult({receipts,issueNumber,summary,api}){
 const pending={status:'PENDING',code:'PRIVATE_RESEARCH_DELIVERY_PENDING'};
 try{
  researchNeed(Number.isSafeInteger(issueNumber)&&issueNumber>0&&typeof summary?.completed==='boolean'&&/^[a-f0-9]{64}$/.test(summary.resultSha256??''),'RESEARCH_RESULT_ARCHIVE_MISMATCH');
  const root=fs.realpathSync.native(receipts),file=path.join(root,'research-result-'+issueNumber+'.json'),stat=fs.lstatSync(file);
  researchNeed(stat.isFile()&&!stat.isSymbolicLink()&&stat.nlink===1&&stat.size<=32*1024*1024&&path.relative(file,fs.realpathSync.native(file))==='','RESEARCH_RESULT_ARCHIVE_MISMATCH');
  const bytes=fs.readFileSync(file),artifact=JSON.parse(bytes);
  if(summary.completed===true){
   const verified=resolveRetainedResearchInput(root,{issueNumber,requestId:artifact.requestId,sourceSha:summary.sourceSha,resultSha256:summary.resultSha256});
   researchNeed(verified===file&&researchHash(bytes)===summary.resultSha256,'RESEARCH_RESULT_ARCHIVE_MISMATCH');
  }else{
   researchNeed(researchHash(bytes)===summary.resultSha256&&artifact.schema==='ZGMINI_RESEARCH_PRIVATE_RESULT_V1'&&artifact.status==='FAILED'&&artifact.sourceSha===summary.sourceSha&&typeof artifact.requestId==='string','RESEARCH_RESULT_ARCHIVE_MISMATCH');
   const stateFile=path.join(root,'research-'+artifact.requestId+'.json'),stateStat=fs.lstatSync(stateFile);
   researchNeed(stateStat.isFile()&&!stateStat.isSymbolicLink()&&stateStat.nlink===1&&stateStat.size<=131072&&path.relative(stateFile,fs.realpathSync.native(stateFile))==='','RESEARCH_RESULT_ARCHIVE_MISMATCH');
   const state=JSON.parse(fs.readFileSync(stateFile));
   researchNeed(state.schema==='ZGMINI_RESEARCH_EXECUTION_V1'&&state.issueNumber===issueNumber&&state.requestId===artifact.requestId&&state.sourceSha===summary.sourceSha&&artifact.nonce===state.nonce,'RESEARCH_RESULT_ARCHIVE_MISMATCH');
  }
  const repo=api('repos/'+privateResearchRepository);
  researchNeed(repo?.id===1483026037&&repo.private===true&&repo.visibility==='private'&&repo.owner?.id===327938088&&repo.full_name===privateResearchRepository&&repo.permissions?.push===true,'PRIVATE_RESEARCH_DESTINATION_UNVERIFIED');
  const relative='research/'+issueNumber+'/'+summary.resultSha256+'.json',endpoint='repos/'+privateResearchRepository+'/contents/'+relative;
  const blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
  let prior;try{prior=api(endpoint);}catch(e){if(e.status!==404)throw e;}
  if(prior)researchNeed(prior.type==='file'&&prior.sha===blob&&prior.size===bytes.length,'PRIVATE_RESEARCH_RESULT_CONFLICT');
  else{
   // GitHub contents creation is immutable here: no existing SHA is supplied.
   // An ambiguous timeout is resolved by GET on the next delivery attempt.
   api(endpoint,{method:'PUT',body:{message:'chore(research): deliver retained result #'+issueNumber,content:bytes.toString('base64')}});
  }
  const observed=api(endpoint);
  researchNeed(observed?.type==='file'&&observed.sha===blob&&observed.size===bytes.length,'PRIVATE_RESEARCH_DELIVERY_UNVERIFIED');
  return {status:'DELIVERED',repository:privateResearchRepository,path:relative,resultSha256:summary.resultSha256,blobSha:blob};
 }catch(error){return {...pending,code:['PRIVATE_RESEARCH_DESTINATION_UNVERIFIED','PRIVATE_RESEARCH_RESULT_CONFLICT','RESEARCH_RESULT_ARCHIVE_MISMATCH'].includes(error?.code)?error.code:pending.code};}
}
function researchDirectScope(dataRoot,relative,onPath=()=>{}){
 const root=fs.realpathSync.native(dataRoot);let target=root;
 const mark=p=>onPath(path.relative(root,p).split(path.sep).join('/'));
 for(const part of relative.split('/')){target=path.join(target,part);mark(target);const st=fs.lstatSync(target);
  researchNeed(!st.isSymbolicLink()&&(!st.isFile()||st.nlink===1)&&path.relative(target,fs.realpathSync.native(target))==='','RESEARCH_READ_SCOPE_UNTRUSTED');}
 // Directory grants must not hide credential files or reparse points.
 let count=0;const walk=p=>{mark(p);const st=fs.lstatSync(p);researchNeed(!st.isSymbolicLink()&&(!st.isFile()||st.nlink===1),'RESEARCH_READ_SCOPE_UNTRUSTED');
  researchNeed(++count<=100000,'RESEARCH_READ_SCOPE_LIMIT');
  if(st.isDirectory())for(const n of fs.readdirSync(p)){researchNeed(!/(?:credential|secret|token|^config(?:\.|$)|^\.env|\.key$)/i.test(n),'RESEARCH_READ_SCOPE_SENSITIVE');walk(path.join(p,n));}};
 walk(target);return target;
}
function researchCopyPackage(name,root,resolveFrom,chain=[]){
 researchNeed(chain.length<16,'RESEARCH_PACKAGE_LIMIT');
 const require=createRequire(path.join(resolveFrom,'package.json'));let main;try{main=require.resolve(name);}catch{throw Object.assign(Error('RESEARCH_PACKAGE_UNAVAILABLE'),{code:'RESEARCH_PACKAGE_UNAVAILABLE'});}let dir=path.dirname(main),found=false;
 for(let i=0;i<8;i++){const p=path.join(dir,'package.json');if(fs.existsSync(p)&&JSON.parse(fs.readFileSync(p)).name===name){found=true;break;}dir=path.dirname(dir);}
 researchNeed(found,'RESEARCH_PACKAGE_UNAVAILABLE');let count=0,total=0;
 const copy=(src,dst)=>{const st=fs.lstatSync(src);researchNeed(!st.isSymbolicLink()&&(!st.isFile()||st.nlink===1),'RESEARCH_PACKAGE_UNTRUSTED');
  researchNeed(++count<=1024,'RESEARCH_PACKAGE_LIMIT');if(st.isDirectory()){fs.mkdirSync(dst,{recursive:true});for(const n of fs.readdirSync(src))copy(path.join(src,n),path.join(dst,n));}
  else{total+=st.size;researchNeed(total<=16*1024*1024&&!src.endsWith('.node'),'RESEARCH_PACKAGE_LIMIT');fs.copyFileSync(src,dst,fs.constants.COPYFILE_EXCL);}};
 copy(dir,path.join(root,'node_modules',name));
 const pkg=JSON.parse(fs.readFileSync(path.join(dir,'package.json')));
 for(const dependency of Object.keys(pkg.dependencies??{}))researchCopyPackage(dependency,path.join(root,'node_modules',name),dir,[...chain,name]);
 return {name,version:pkg.version,files:count};
}
export const independentResearchBootstrap=String.raw`
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {registerHooks,syncBuiltinESMExports} from 'node:module';import {pathToFileURL} from 'node:url';
const [requestFile,outputFile,dataRoot,nonce,retainedRoot]=process.argv.slice(2);
const request=JSON.parse(fs.readFileSync(requestFile,'utf8'));
const commitResult=bytes=>{const temp=outputFile+'.pending';const fd=fs.openSync(temp,'wx');try{fs.writeFileSync(fd,bytes);}finally{fs.closeSync(fd);}fs.renameSync(temp,outputFile);};
const deny=()=>{throw Object.assign(Error('RESEARCH_EFFECT_NOT_ALLOWED'),{code:'RESEARCH_EFFECT_NOT_ALLOWED'});};
globalThis.fetch=deny;globalThis.WebSocket=class {constructor(){deny();}};
const allowed=new Set(['fs','fs/promises','path','path/posix','path/win32','url','crypto','module','util','buffer','assert','assert/strict','zlib','stream','events','os','sqlite']);
const originalBuiltin=process.getBuiltinModule?.bind(process);
const sqlite=originalBuiltin?.('node:sqlite');
if(sqlite){
 const NativeDatabase=sqlite.DatabaseSync,c=sqlite.constants;
 const readActions=new Set([c.SQLITE_READ,c.SQLITE_SELECT,c.SQLITE_FUNCTION,c.SQLITE_TRANSACTION,c.SQLITE_SAVEPOINT,c.SQLITE_RECURSIVE]);
 const authorizer=(action,a,b)=>readActions.has(action)?c.SQLITE_OK:action===c.SQLITE_PRAGMA&&(['table_info','table_xinfo','table_list','index_info','index_xinfo','index_list','foreign_key_list'].includes(a)||['database_list','schema_version','data_version','user_version','application_id','encoding','freelist_count','page_count','compile_options','function_list','module_list','pragma_list'].includes(a)&&b===null||a==='query_only'&&['ON','1',null].includes(b))?c.SQLITE_OK:c.SQLITE_DENY;
 sqlite.DatabaseSync=class extends NativeDatabase{
  constructor(location,options={}){
   if(location!==':memory:')fs.realpathSync.native(location);
   if(typeof NativeDatabase.prototype.setAuthorizer!=='function')deny();
   super(location,{...options,readOnly:location!==':memory:',allowExtension:false,open:true});
   NativeDatabase.prototype.setAuthorizer.call(this,location===':memory:'?(action,a,b)=>action===c.SQLITE_ATTACH?c.SQLITE_DENY:action===c.SQLITE_PRAGMA?authorizer(action,a,b):c.SQLITE_OK:authorizer);
  }
  setAuthorizer(){deny();} enableLoadExtension(){deny();} loadExtension(){deny();}
 };
 sqlite.backup=deny;
 globalThis.__researchSqlite=Object.freeze({...sqlite});
 const Module=originalBuiltin('module'),nativeLoad=Module._load;
 Module._load=function(specifier,...rest){if(['sqlite','node:sqlite'].includes(specifier))return globalThis.__researchSqlite;return nativeLoad.call(this,specifier,...rest);};

}

if(originalBuiltin)process.getBuiltinModule=name=>{if(!allowed.has(name.replace(/^node:/,'')))deny();return ['sqlite','node:sqlite'].includes(name)?globalThis.__researchSqlite:originalBuiltin(name);};
registerHooks({resolve(specifier,context,next){if(['sqlite','node:sqlite'].includes(specifier))return {url:'data:text/javascript,'+encodeURIComponent('export const DatabaseSync=globalThis.__researchSqlite.DatabaseSync;export const StatementSync=globalThis.__researchSqlite.StatementSync;export const constants=globalThis.__researchSqlite.constants;export const backup=globalThis.__researchSqlite.backup;export default globalThis.__researchSqlite;'),shortCircuit:true};if((specifier.startsWith('node:')||!specifier.startsWith('.')&&!specifier.startsWith('/')&&!specifier.startsWith('file:'))&&!request.packages.some(p=>specifier===p||specifier.startsWith(p+'/'))){if(!allowed.has(specifier.replace(/^node:/,'')))deny();}return next(specifier,context);}});
// No raw stdout/stderr is sent to GitHub. Only the private result file is used.
const resolveArg=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===1&&typeof v.$dataPath==='string'?path.join(dataRoot,v.$dataPath):Array.isArray(v)?v.map(resolveArg):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,resolveArg(x)])):v;
const resolveInput=v=>{
 if(v&&typeof v==='object'&&!Array.isArray(v)&&Object.hasOwn(v,'$researchResult')){
  const ref=v.$researchResult;
  if(!retainedRoot||!Number.isSafeInteger(ref.issueNumber)||ref.issueNumber<1)deny();
  const bytes=fs.readFileSync(path.join(retainedRoot,'research-result-'+ref.issueNumber+'.json'));
  if(bytes.length>32*1024*1024||createHash('sha256').update(bytes).digest('hex')!==ref.resultSha256)deny();
  const a=JSON.parse(bytes);
  if(a.schema!=='ZGMINI_RESEARCH_PRIVATE_RESULT_V1'||a.status!=='COMPLETED'||a.requestId!==ref.requestId||a.sourceSha!==ref.sourceSha||!Object.hasOwn(a,'value'))deny();
  return a.value;
 }
 return resolveArg(v);
};
let stage='IMPORT';
const errorClasses=new Set(['Error','TypeError','RangeError','ReferenceError','SyntaxError','URIError','EvalError','AggregateError']);
const posixCodes=new Set(['ENOENT','EACCES','EPERM','EISDIR','ENOTDIR','EMFILE','ENOMEM']);
const safeCode=v=>typeof v==='string'&&(posixCodes.has(v)||/^ERR_[A-Z0-9_]{1,60}$/.test(v)||/^[A-Z][A-Z0-9_]{2,79}$/.test(v))?v:null;
const extractSourceLocation=error=>{
 try{
  if(!error||typeof error.stack!=='string')return null;
  const sourceBase=path.resolve(path.dirname(requestFile),'source');
  const sourcePrefix=sourceBase.replace(/\\/g,'/').replace(/\/+$/,'')+'/';
  for(const line of error.stack.split(/\r?\n/)){
   const m=line.match(/(file:\/\/\/[^\s():]+|[A-Za-z]:[\\/][^\s():]+|\/[^\s():]+):([1-9][0-9]{0,6})(?::[0-9]+)?/);
   if(!m)continue;
   let rawPath=m[1];
   if(rawPath.startsWith('file://')){try{rawPath=decodeURIComponent(new URL(rawPath).pathname);}catch{continue;}if(/^\/[A-Za-z]:/.test(rawPath))rawPath=rawPath.slice(1);}
   const norm=path.resolve(rawPath).replace(/\\/g,'/');
   const matchPrefix=process.platform==='win32'?norm.toLowerCase().startsWith(sourcePrefix.toLowerCase()):norm.startsWith(sourcePrefix);
   if(!matchPrefix)continue;
   const rel=norm.slice(sourcePrefix.length);
   if(!rel||rel.includes('..')||rel.includes('\\')||rel.length>180)continue;
   const candidate=rel+':'+m[2];
   if(/^[A-Za-z0-9_./-]+:[1-9][0-9]{0,6}$/.test(candidate))return candidate;
  }
 }catch{}
 return null;
};
try{
 stage='IMPORT';
 const module=await import(pathToFileURL(path.join(path.dirname(requestFile),'source',request.entry)).href);
 stage='EXPORT_CHECK';
 if(typeof module[request.exportName]!=='function')throw Object.assign(Error('RESEARCH_EXPORT_NOT_FOUND'),{code:'RESEARCH_EXPORT_NOT_FOUND'});
 stage='INPUT_RESOLVE';
 const resolvedArgs=request.args.map(resolveInput);
 stage='FUNCTION_EXECUTE';
 const value=await module[request.exportName](...resolvedArgs);
 stage='RESULT_SERIALIZE';
 const encoded=JSON.stringify({schema:'ZGMINI_RESEARCH_PRIVATE_RESULT_V1',requestId:request.requestId,sourceSha:request.sourceSha,nonce,status:'COMPLETED',value});
 if(Buffer.byteLength(encoded)>32*1024*1024)throw Object.assign(Error('RESEARCH_RESULT_TOO_LARGE'),{code:'RESEARCH_RESULT_TOO_LARGE'});
 stage='RESULT_COMMIT';
 commitResult(encoded);
}catch(error){
 const errorClass=error===null||error===undefined?'NullThrow':typeof error!=='object'?'NonErrorThrow':errorClasses.has(error?.name)?error.name:'Error';
 const rawCode=error&&typeof error==='object'?safeCode(error.code):null;
 const diagnosticCode=rawCode??errorClass;
 const explicitCodes=['ERR_ACCESS_DENIED','RESEARCH_EFFECT_NOT_ALLOWED','RESEARCH_EXPORT_NOT_FOUND','RESEARCH_RESULT_TOO_LARGE'];
 const code=explicitCodes.includes(rawCode)?rawCode:stage==='IMPORT'?'RESEARCH_IMPORT_FAILED':stage==='RESULT_SERIALIZE'?'RESEARCH_SERIALIZATION_FAILED':'RESEARCH_FUNCTION_FAILED';
 const sourceLocation=error&&typeof error==='object'?extractSourceLocation(error):null;
 commitResult(JSON.stringify({schema:'ZGMINI_RESEARCH_PRIVATE_RESULT_V1',requestId:request.requestId,sourceSha:request.sourceSha,nonce,status:'FAILED',diagnosticCode,errorClass,stage,code,...(sourceLocation?{sourceLocation}:{})}));
 process.exitCode=1;
}
`;
// One child is launched per durable claim. Subsequent polls only collect its
// result, so the Watchdog heartbeat and unrelated operations remain responsive.
export async function pollIndependentResearch(issue,{receipts,readJson,dataRoot='E:/ZGmini/data',resolveFrom='E:/ZGmini/projects/zgmini-earnings-history-pc-release',node='E:/ZGmini/runtime/node.exe',launch=spawnProcess,now=Date.now,sourceCacheRoot,freeMemory=()=>os.freemem(),isAlive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}}}={}){
 const queued=()=>({status:'QUEUED',code:'RESEARCH_RUNNING'});
 let r;try{r=validateIndependentResearchRequest(JSON.parse(issue.body));}catch{return {status:'BLOCKED',code:'RESEARCH_REQUEST_INVALID'};}
 const digest=researchHash(issue.body),stateFile=path.join(receipts,'research-'+r.requestId+'.json');
 let preparationStage='STATE_READ',preparationPath=null,executionStarted=false;
 const at=(stage,relative=null)=>{preparationStage=stage;preparationPath=relative;};
 try{
  if(fs.existsSync(stateFile)){
   executionStarted=null;
   const st=fs.lstatSync(stateFile);researchNeed(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<131072,'RESEARCH_STATE_UNTRUSTED');
   const state=JSON.parse(fs.readFileSync(stateFile));researchNeed(state.schema==='ZGMINI_RESEARCH_EXECUTION_V1'&&Number.isSafeInteger(state.issueNumber)&&state.issueNumber>0&&typeof state.workspace==='string'&&path.isAbsolute(state.workspace)&&/^zgmini-research-/.test(path.basename(state.workspace)),'RESEARCH_STATE_UNTRUSTED');researchNeed(state.bodyDigest===digest&&state.sourceSha===r.sourceSha,'RESEARCH_REQUEST_CHANGED');
   executionStarted=Number.isSafeInteger(state.pid)&&state.pid>0?true:null;
   if(state.terminal)return state.terminal;
   at('RESULT_READ');
   const output=path.join(state.workspace,'result.json');
   if(fs.existsSync(output)){
    const st=fs.lstatSync(output);researchNeed(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=32*1024*1024,'RESEARCH_RESULT_INVALID');
    const bytes=fs.readFileSync(output),result=JSON.parse(bytes);
    researchNeed(result.schema==='ZGMINI_RESEARCH_PRIVATE_RESULT_V1'&&result.requestId===r.requestId&&result.sourceSha===r.sourceSha&&result.nonce===state.nonce,'RESEARCH_RESULT_BINDING_MISMATCH');
    const artifact=path.join(receipts,'research-result-'+state.issueNumber+'.json');
    if(!fs.existsSync(artifact)){const temp=artifact+'.'+randomUUID()+'.tmp',fd=fs.openSync(temp,'wx',0o600);try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}fs.renameSync(temp,artifact);}
    researchNeed(fs.readFileSync(artifact).equals(bytes),'RESEARCH_RESULT_ARCHIVE_MISMATCH');
    const checks=result.status==='COMPLETED'?checkIndependentResearchResult(result.value,r.checks):[];
    const pass=result.status==='COMPLETED'&&checks.every(c=>c.passed);
    const diag=result.status==='FAILED'?normalizeResearchFailureDiagnostics(result):null;
    const terminal={status:pass?'PASS':'FAIL',code:pass?'RESEARCH_COMPLETED':result.status==='FAILED'?'RESEARCH_FUNCTION_FAILED':'RESEARCH_RESULT_CHECK_FAILED',researchSummary:{failureCode:diag?diag.failureCode:null,diagnosticCode:diag?diag.diagnosticCode:null,...(diag?.errorClass?{errorClass:diag.errorClass}:{}),...(diag?.stage?{stage:diag.stage}:{}),...(diag?.sourceLocation?{sourceLocation:diag.sourceLocation}:{}),...(diag?.diagnosticMissingReason?{diagnosticMissingReason:diag.diagnosticMissingReason}:{}),outcome:['CANDIDATE','PARTIAL','INPUTS_MISSING','READY','UNAVAILABLE'].includes(result.value?.status)?result.value.status:null,sourceSha:r.sourceSha,completed:result.status==='COMPLETED',checks,resultSha256:researchHash(bytes),operationalWrites:0,publicationAllowed:false}};
    writeResearchState(stateFile,{...state,terminal});return terminal;
   }
   if(state.childExit){
    const launchFailed=Boolean(state.childExit.launchErrorCode);
    const terminal={status:'FAIL',code:launchFailed?'RESEARCH_LAUNCH_UNVERIFIED':'RESEARCH_FUNCTION_FAILED',childExit:state.childExit};
    writeResearchState(stateFile,{...state,terminal});return terminal;
   }
   if(now()-state.startedAt>(r.timeoutSeconds+30)*1000)return {status:'UNKNOWN',code:'RESEARCH_OUTCOME_UNVERIFIED'};
   return queued();
  }
  // Reserve a research-only launch slot before the first asynchronous source read.
  // The active Watchdog is single-owner; this in-process claim closes the
  // simultaneous-poll race while durable state/PID receipts carry running work
  // across later polls. It never acquires or blocks Controller/Heavy leases.
  if(independentResearchLaunchClaims.has(r.requestId))return queued();
  at('CAPACITY_READ');
  const activeResearchIds=new Set();
  for(const name of fs.readdirSync(receipts).filter(x=>/^research-pc-[a-z0-9-]+\.json$/.test(x))){
   const file=path.join(receipts,name),stat=fs.lstatSync(file);
   researchNeed(stat.isFile()&&!stat.isSymbolicLink()&&stat.nlink===1&&stat.size<131072,'RESEARCH_STATE_UNTRUSTED');
   const prior=JSON.parse(fs.readFileSync(file));
   if(prior.terminal)continue;
   const childAlive=Number.isSafeInteger(prior.pid)&&prior.pid>0&&isAlive(prior.pid);
   // A state written immediately before spawn reserves a slot even if the
   // Watchdog restarts in the tiny spawn-to-PID-readback interval. The
   // reservation expires at the original request deadline; it never replays it.
   const launchReservationActive=!Number.isSafeInteger(prior.pid)&&
    Number.isSafeInteger(prior.startedAt)&&now()-prior.startedAt<=
     ((Number.isSafeInteger(prior.timeoutSeconds)?prior.timeoutSeconds:300)+30)*1000;
   if(childAlive||launchReservationActive)activeResearchIds.add(prior.requestId??name.slice('research-'.length,-'.json'.length));
  }
  const pendingClaims=[...independentResearchLaunchClaims].filter(id=>!activeResearchIds.has(id));
  const activeCount=activeResearchIds.size+pendingClaims.length;
  const capacity=independentResearchCapacity(freeMemory(),activeCount);
  if(activeCount>=capacity)
   return {status:'QUEUED',code:'RESEARCH_RESOURCE_WAIT'};
  independentResearchLaunchClaims.add(r.requestId);
  // Validate input scopes before any code is fetched or launched.
  const retained=r.args.filter(retainedRef).map(validateRetainedRef);
  at('RETAINED_INPUT_READ');
  const retainedFiles=retained.map(ref=>resolveRetainedResearchInput(receipts,ref));
  const retainedRoot=retained.length?fs.realpathSync.native(receipts):'';
  const readScopes=[...r.readPaths.map(p=>{at('READ_SCOPE',p);return researchDirectScope(dataRoot,p,relative=>at('READ_SCOPE',relative));}),...retainedFiles];
  at('WORKSPACE_PREPARE');
  const workspace=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-research-'));
  const sourceRoot=path.join(workspace,'source');fs.mkdirSync(sourceRoot);
  const source=await stageIndependentResearchSource(r,sourceRoot,cachedIndependentResearchReader(readJson,{cacheRoot:sourceCacheRoot}),at);
  at('PACKAGE_PREPARE');
  const packages=r.packages.map(p=>researchCopyPackage(p,sourceRoot,resolveFrom));
  const nonce=randomUUID(),requestFile=path.join(workspace,'request.json'),output=path.join(workspace,'result.json'),bootstrap=path.join(workspace,'invoke.mjs');
  at('REQUEST_WRITE');
  fs.writeFileSync(requestFile,JSON.stringify(r),{flag:'wx',mode:0o600});fs.writeFileSync(bootstrap,independentResearchBootstrap,{flag:'wx'});
  const state={schema:'ZGMINI_RESEARCH_EXECUTION_V1',issueNumber:issue.number,bodyDigest:digest,sourceSha:r.sourceSha,requestId:r.requestId,workspace,nonce,startedAt:now(),timeoutSeconds:r.timeoutSeconds,ownerPid:process.pid,source,packages};
  at('STATE_WRITE');
  writeResearchState(stateFile,state,{exclusive:true});
  const args=['--permission','--max-old-space-size='+independentResearchBudget.maxOldSpaceMiB,'--allow-fs-read='+workspace,...readScopes.map(p=>'--allow-fs-read='+p),'--allow-fs-write='+output,'--allow-fs-write='+output+'.pending',bootstrap,requestFile,output,fs.realpathSync.native(dataRoot),nonce,retainedRoot];
  at('LAUNCH');executionStarted=null;
  try{const child=launch(node,args,{cwd:workspace,windowsHide:true,detached:false,stdio:'ignore',timeout:r.timeoutSeconds*1000,env:{SystemRoot:process.env.SystemRoot??'',TEMP:workspace,TMP:workspace}});
   executionStarted=Number.isSafeInteger(child.pid)&&child.pid>0?true:null;
   const recordChildExit=({exitCode=null,signal=null,launchErrorCode=null})=>{
    try{
     if(!fs.existsSync(stateFile))return;
     const current=JSON.parse(fs.readFileSync(stateFile,'utf8'));
     if(current.terminal||current.childExit)return;
     const safeSignal=typeof signal==='string'&&/^[A-Z0-9_]{1,20}$/.test(signal)?signal:null;
     const childExit={exitCode:Number.isInteger(exitCode)?exitCode:null,signal:safeSignal,launchErrorCode:publicTechnicalCode(launchErrorCode)??null,stage:'CHILD_EXIT',observedAt:new Date(now()).toISOString()};
     writeResearchState(stateFile,{...current,childExit});
    }catch{}
   };
   child.on('error',err=>recordChildExit({launchErrorCode:err?.code??'CHILD_LAUNCH_ERROR'}));
   child.on('exit',(exitCode,exitSignal)=>recordChildExit({exitCode,signal:exitSignal}));
   child.unref();writeResearchState(stateFile,{...state,pid:child.pid??null,ownerPid:null});
  }catch{return {status:'UNKNOWN',code:'RESEARCH_LAUNCH_UNVERIFIED'};}
  return queued();
 }catch(error){
  const originalCode=publicTechnicalCode(error?.code);
  const code=independentResearchResultCodes.includes(originalCode)?originalCode:'RESEARCH_PREPARATION_FAILED';
  // Reuse the existing technical result -> durable evidence -> public receipt
  // route. Never publish exception messages, absolute error.path or stack.
  return {status:'BLOCKED',code,result:{status:'BLOCKED',code,stage:preparationStage,
   cause:{code:originalCode??'UNVERIFIED',...(researchRelative(preparationPath)?{path:preparationPath}:{})},
   diagnosticComplete:originalCode!==null,executionStarted,operationalWrites:0}};
 }
 finally{independentResearchLaunchClaims.delete(r.requestId);}
}

export const independentResearchResultCodes=Object.freeze(['RESEARCH_COMPLETED','RESEARCH_RUNNING','RESEARCH_RESOURCE_WAIT','RESEARCH_REQUEST_INVALID','RESEARCH_PREPARATION_FAILED','RESEARCH_FUNCTION_FAILED','RESEARCH_RESULT_CHECK_FAILED','RESEARCH_OUTCOME_UNVERIFIED','RESEARCH_LAUNCH_UNVERIFIED','RESEARCH_READ_SCOPE_UNTRUSTED','RESEARCH_READ_SCOPE_SENSITIVE','RESEARCH_BLOB_HASH_MISMATCH','RESEARCH_IMPORT_OUTSIDE_SOURCE','RESEARCH_SOURCE_LIMIT','RESEARCH_RESULT_ARCHIVE_MISMATCH','RESEARCH_REQUEST_CHANGED','RESEARCH_TREE_INCOMPLETE','RESEARCH_MODULE_UNVERIFIED','RESEARCH_PACKAGE_UNAVAILABLE','RESEARCH_PACKAGE_DEPENDENCIES_REQUIRED','RESEARCH_PACKAGE_LIMIT','RESEARCH_STATE_UNTRUSTED']);

// #5726: fixed external acquisition effect, separate from read-only research.
// No caller-provided paths, commands, URLs, export names or environment.
export const identityCollectionSchema='ZGMINI_COMPANY_IDENTITY_COLLECTION_V1';
export const identitySourceSha='c143d0583abe6c822a52645490a6e4d1ee55a462';
export const identitySourceEntry='scripts/research/company-universe-intake.mjs';
export const identitySourceExport='acquireIdentityResearch';
const identityMatchSourceSha='74835257a6d0eca6dbc3d97e45f834d2c80d0331';
const identityMatchEntry='scripts/research/company-official-identity-coverage.mjs';
const urls=Object.freeze({
 nasdaq:'https://www.nasdaqtrader.com/dynamic/SymDir/nasdaqlisted.txt',
 other:'https://www.nasdaqtrader.com/dynamic/SymDir/otherlisted.txt',
 sec:'https://www.sec.gov/files/company_tickers_exchange.json'
});
const names={nasdaq:'nasdaqlisted.txt',other:'otherlisted.txt',sec:'company_tickers_exchange.json'};
const need=(v,code)=>{if(!v)throw Error(code)};
const hash=b=>createHash('sha256').update(b).digest('hex');
export function validateIdentityCollectionRequest(r){
 const keys=['schema','requestId','sourceSha'];
 need(r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))&&r.schema===identityCollectionSchema&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId)&&r.sourceSha===identitySourceSha,'IDENTITY_COLLECTION_REQUEST_INVALID');
 return Object.freeze({...r});
}
function existingDirectory(p){
 need(typeof p==='string'&&path.isAbsolute(p),'IDENTITY_COLLECTION_CONTEXT_UNVERIFIED');
 const s=fs.lstatSync(p),real=fs.realpathSync.native(p);
 need(s.isDirectory()&&!s.isSymbolicLink()&&path.relative(path.resolve(p),real)==='','IDENTITY_COLLECTION_CONTEXT_UNVERIFIED');
 return real;
}
function outside(base,dir){const r=path.relative(base,dir);return r==='..'||r.startsWith('..'+path.sep)||path.isAbsolute(r)}
// Paths and existing SEC settings are supplied only by the trusted host adapter.
// Do not create a new permit root or infer a guard from the caller's JSON.
// Emit only fixed reason codes; never expose local paths, env values or ledger bytes.
const identityContextCodes=new Set([
 'IDENTITY_COLLECTION_DATA_ROOT_UNVERIFIED',
 'IDENTITY_COLLECTION_WORKSPACE_UNVERIFIED',
 'IDENTITY_COLLECTION_SEC_GUARD_UNVERIFIED',
 'IDENTITY_COLLECTION_SEC_ROOT_UNVERIFIED',
 'IDENTITY_COLLECTION_SEC_LEDGER_MISSING',
 'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED'
]);
function contextDirectory(p,code){
 try{return existingDirectory(p);}catch{throw Error(code);}
}
export function identityCollectionContext({base,workspace,env},{directoriesOnly=false}={}){
 const data=contextDirectory(base,'IDENTITY_COLLECTION_DATA_ROOT_UNVERIFIED');
 const work=contextDirectory(workspace,'IDENTITY_COLLECTION_WORKSPACE_UNVERIFIED');
 need(outside(data,work)&&outside(work,data),'IDENTITY_COLLECTION_WORKSPACE_UNVERIFIED');
 // Directory-only phase supplies no SEC settings and cannot access SEC.
 if(directoriesOnly===true)return {base:data,workspace:work,env:{}};
 need(env?.ZGMINI_SEC_SHARED_GUARD_ENABLED==='true','IDENTITY_COLLECTION_SEC_GUARD_UNVERIFIED');
 const permit=contextDirectory(env.ZGMINI_SEC_SHARED_STATE_ROOT,'IDENTITY_COLLECTION_SEC_ROOT_UNVERIFIED');
 const ledger=path.join(permit,'sec-shared-reservations.json');
 let s,state;
 try{s=fs.lstatSync(ledger);}
 catch(e){throw Error(e?.code==='ENOENT'?'IDENTITY_COLLECTION_SEC_LEDGER_MISSING':'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');}
 need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size>0&&s.size<=4096,'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');
 try{state=JSON.parse(fs.readFileSync(ledger,'utf8'));}
 catch{throw Error('IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');}
 need(state?.version===1&&Number.isSafeInteger(state.cooldownUntil)&&state.cooldownUntil>=0&&(state.lastReservedAt===null||Number.isSafeInteger(state.lastReservedAt)&&state.lastReservedAt>0)&&Object.keys(state).every(k=>['version','cooldownUntil','lastReservedAt'].includes(k)),'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');
 return {base:data,workspace:work,env:{ZGMINI_SEC_SHARED_GUARD_ENABLED:'true',ZGMINI_SEC_SHARED_STATE_ROOT:permit}};
}
// Transport used BELOW the existing SEC quota guard. No automatic follow or
// second physical GET to any source, even if an upstream wrapper retries.
export function fixedIdentityTransport(fetchImpl=globalThis.fetch,{directoriesOnly=false}={}){
 const seen=new Set();
 return async (input,init={})=>{
  const url=typeof input==='string'?input:input instanceof URL?input.href:null;
  need(Object.values(urls).includes(url)&&String(init.method??'GET').toUpperCase()==='GET'&&!init.body,'IDENTITY_COLLECTION_TRANSPORT_DENIED');
  need(!directoriesOnly||url!==urls.sec,'IDENTITY_COLLECTION_SEC_TRANSPORT_DENIED');
  need(!seen.has(url),'IDENTITY_COLLECTION_TRANSPORT_REPEAT_DENIED');
  seen.add(url);
  return fetchImpl(url,{...init,method:'GET',redirect:'manual',signal:AbortSignal.any([...(init.signal?[init.signal]:[]),AbortSignal.timeout(30000)])});
 };
}
function readReceipt(run,key){
 const file=path.join(run,names[key]),meta=file+'.receipt.json';
 const a=fs.lstatSync(file),b=fs.lstatSync(meta);
 need(a.isFile()&&!a.isSymbolicLink()&&a.nlink===1&&a.size>0&&a.size<=16*1024*1024&&b.isFile()&&!b.isSymbolicLink()&&b.nlink===1&&b.size<=4096,'IDENTITY_COLLECTION_RECEIPT_UNVERIFIED');
 const bytes=fs.readFileSync(file),r=JSON.parse(fs.readFileSync(meta,'utf8'));
 need(r.source===key&&r.sha256===hash(bytes)&&r.bytes===bytes.length&&r.transportCalls===1&&Number.isFinite(Date.parse(r.observedAt)),'IDENTITY_COLLECTION_RECEIPT_UNVERIFIED');
 return {source:key,sha256:r.sha256,bytes:r.bytes,observedAt:r.observedAt};
}
// Source loader is an internal port. It MUST verify the pinned commit and all
// imported bytes before invoking the exact export, in the separate effect lane.
// This module alone is not an installed or authenticated Watchdog receiver.
export async function runFixedIdentityCollection(request,{context,loadPinnedAcquire,fetchImpl=globalThis.fetch,directoriesOnly=false}={}){
 const r=validateIdentityCollectionRequest(request),ctx=identityCollectionContext(context,{directoriesOnly});
 need(typeof loadPinnedAcquire==='function','IDENTITY_COLLECTION_SOURCE_LOADER_UNAVAILABLE');
 const acquire=await loadPinnedAcquire({sourceSha:identitySourceSha,entry:identitySourceEntry,exportName:identitySourceExport});
 need(typeof acquire==='function','IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
 const run=path.join(ctx.workspace,'company-identity-'+r.requestId);
 // Intake owns the exclusive claim and per-source prior attempt receipts.
 let providerCalls=0;
 const transport=fixedIdentityTransport((url,init)=>{providerCalls++;return fetchImpl(url,init)},{directoriesOnly});
 const result=await acquire({...ctx,runId:r.requestId,execute:true,fetchImpl:transport});
 const receipts=[];
 for(const key of Object.keys(urls)){
  const status=result?.outcomes?.[key]?.status;
  if(status==='ACQUIRED_VERIFIED'||status==='REUSED_VERIFIED')receipts.push(readReceipt(run,key));
 }
 return {schema:'ZGMINI_COMPANY_IDENTITY_COLLECTION_RESULT_V1',status:receipts.length===3&&result?.status==='IDENTITY_SNAPSHOT_VERIFIED'?'PASS':'PARTIAL',requestId:r.requestId,sourceSha:r.sourceSha,receipts,summary:result?.summary??null,inventory:result?.inventory??null,analysisCode:result?.analysisCode??null,collectionScope:directoriesOnly?'NASDAQ_DIRECTORIES_ONLY':'THREE_OFFICIAL_SOURCES',providerCalls,collectorTransportAttempts:Number.isSafeInteger(result?.providerCalls)?result.providerCalls:null,operationalDbWrites:0,d1Writes:0,publicationAllowed:false};
}

// Reuse the existing content-addressed source stager. The request cannot
// select another export, source or dependency graph.
export async function stageFixedIdentitySource({sourceRoot,readJson,stageSource,matchOnly=false}){
 need(typeof stageSource==='function'&&typeof readJson==='function','IDENTITY_COLLECTION_SOURCE_LOADER_UNAVAILABLE');
 const sourceSha=matchOnly?identityMatchSourceSha:identitySourceSha,entry=matchOnly?identityMatchEntry:identitySourceEntry;
 const request={schema:'ZGMINI_INDEPENDENT_RESEARCH_V1',requestId:'pc-1883-fixed-identity-source',sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha,entry,exportName:matchOnly?'matchDirectoryStoredSubmissionCoverage':identitySourceExport,args:[],readPaths:[],packages:[],timeoutSeconds:600,checks:[]};
 sourceRoot=existingDirectory(sourceRoot);
 const staged=await stageSource(request,sourceRoot,readJson);
 need(staged?.sourceSha===sourceSha&&/^[a-f0-9]{40}$/.test(staged.treeSha??'')&&Array.isArray(staged.files)&&staged.files.length>0&&staged.files.some(f=>f.path===entry),'IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
 for(const f of staged.files){
  need(typeof f.path==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_./-]*$/.test(f.path)&&!f.path.split('/').some(x=>!x||x==='.'||x==='..')&&/^[a-f0-9]{64}$/.test(f.sha256??''),'IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
  const file=path.join(sourceRoot,f.path),st=fs.lstatSync(file);
  need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&path.relative(file,fs.realpathSync.native(file))===''&&hash(fs.readFileSync(file))===f.sha256,'IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
 }
 return staged;
}
const collectionTitle='pc-company-identity-collection';
const ownerId=327938088;
export function authenticateIdentityCollectionIssue(issue){
 need(issue?.state==='open'&&!issue.pull_request&&issue.title===collectionTitle&&Number.isSafeInteger(issue.number)&&issue.number>0&&issue.user?.id===ownerId&&issue.user.login==='ansqhd5774-Choi'&&issue.labels?.some(x=>x.name==='pc-independent'),'IDENTITY_COLLECTION_ISSUE_UNVERIFIED');
 return validateIdentityCollectionRequest(JSON.parse(issue.body));
}
// Durable claim is separate from the ordinary research ledger. The parent
// supplies the already ACL-verified receipt directory and launches only the
// fixed worker. Unknown launch/outcome never grants a replay.
export async function pollFixedIdentityCollection(issue,{receipts,startFixedWorker,now=Date.now,directoriesOnly=false}={}){
 const request=authenticateIdentityCollectionIssue(issue),root=existingDirectory(receipts);
 const file=path.join(root,'identity-collection-'+request.requestId+'.json');
 const digest=hash(issue.body);
 const output=path.join(root,'identity-collection-result-'+request.requestId+'.json');
 const readSafe=(p,max)=>{const st=fs.lstatSync(p);need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=max&&path.relative(p,fs.realpathSync.native(p))==='','IDENTITY_COLLECTION_STATE_UNVERIFIED');return JSON.parse(fs.readFileSync(p,'utf8'));};
 if(fs.existsSync(file)){
  const state=readSafe(file,8192);
  need(state.schema==='ZGMINI_COMPANY_IDENTITY_COLLECTION_CLAIM_V1'&&state.issueNumber===issue.number&&state.bodyDigest===digest&&state.requestId===request.requestId&&state.sourceSha===request.sourceSha&&/^[a-f0-9-]{36}$/.test(state.nonce??'')&&Number.isSafeInteger(state.startedAt),'IDENTITY_COLLECTION_STATE_UNVERIFIED');
  if(!fs.existsSync(output))return now()-state.startedAt<=630000?{status:'QUEUED',code:'IDENTITY_COLLECTION_RUNNING'}:{status:'UNKNOWN',code:'IDENTITY_COLLECTION_OUTCOME_UNVERIFIED'};
  const result=readSafe(output,1048576);
  need(result.schema==='ZGMINI_COMPANY_IDENTITY_COLLECTION_RESULT_V1'&&result.requestId===request.requestId&&result.sourceSha===request.sourceSha&&result.bodyDigest===digest&&result.nonce===state.nonce&&result.issueNumber===issue.number&&result.publicationAllowed===false&&result.operationalDbWrites===0&&result.d1Writes===0&&['PASS','PARTIAL','FAIL'].includes(result.status),'IDENTITY_COLLECTION_RESULT_UNVERIFIED');
  return {status:result.status,code:'IDENTITY_COLLECTION_COMPLETED',resultSha256:hash(fs.readFileSync(output)),result};
 }
 need(typeof startFixedWorker==='function','IDENTITY_COLLECTION_WORKER_UNAVAILABLE');
 const claim={schema:'ZGMINI_COMPANY_IDENTITY_COLLECTION_CLAIM_V1',issueNumber:issue.number,bodyDigest:digest,requestId:request.requestId,sourceSha:request.sourceSha,nonce:randomUUID(),startedAt:now(),...(directoriesOnly?{directoriesOnly:true}:{})};
 const fd=fs.openSync(file,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(claim)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd)}
 try{await startFixedWorker({request,claim,output});}catch{return {status:'UNKNOWN',code:'IDENTITY_COLLECTION_LAUNCH_UNVERIFIED'};}
 return {status:'QUEUED',code:'IDENTITY_COLLECTION_STARTED'};
}

// Fixed worker entry. The existing host adapter supplies the context and
// staged source manifest. The child receives only the selected guard settings,
// never the parent's GitHub credentials. Do not invoke before claim creation.
// Matching consumes the retained receipts and fixed existing financial inputs.
 // It has no network effect; an analysis failure must not lose collection proof.
export async function matchRetainedIdentitySources({result,context,requestId,loadMatch}){
 if(!result.receipts.some(r=>r.source==='nasdaq')||!result.receipts.some(r=>r.source==='other'))return {status:'BLOCKED',code:'DIRECTORY_RECEIPTS_INCOMPLETE'};
 try{
  const ctx=identityCollectionContext(context,{directoriesOnly:true});
  const mod=await loadMatch();
  const runDirectory=path.join(ctx.workspace,'company-identity-'+requestId);
  const stockDir=path.join(ctx.base,'marketparquet-paid','stock_daily');
  const incoming=path.join(ctx.base,'manual-input','e1-r5','incoming');
  // Reuse the already verified 2026-12-02 projection, not a new provider query.
  const options={runDirectory,stockFile:path.join(stockDir,'2026-12-02.parquet.rows.json'),receiptFile:path.join(stockDir,'2026-12-02.parquet.json'),factsZip:path.join(incoming,'companyfacts.zip'),submissionsDir:path.join(incoming,'submissions')};
  const full=result.receipts.some(r=>r.source==='sec');
  const match=full?mod.matchOfficialIdentityCoverage({...options,asOf:mod.readDirectoryReceipts(runDirectory).directory.date}):mod.matchDirectoryStoredSubmissionCoverage(options);
  need(match?.providerCalls===0&&match.operationalWrites===0&&match.publicationAllowed===false&&match.status==='CANDIDATE','IDENTITY_MATCH_RESULT_UNVERIFIED');
  return {status:'PASS',sourceSha:identityMatchSourceSha,value:match};
 }catch(e){return {status:'BLOCKED',code:'IDENTITY_OFFLINE_MATCH_UNVERIFIED'};}
}
export async function executeClaimedIdentityWorker({request,claim,output,context,sourceRoot,sourceManifest,matchRoot,matchManifest,loadModule,fetchImpl=globalThis.fetch}={}){
 const r=validateIdentityCollectionRequest(request),root=existingDirectory(sourceRoot);
 need(claim?.schema==='ZGMINI_COMPANY_IDENTITY_COLLECTION_CLAIM_V1'&&claim.requestId===r.requestId&&claim.sourceSha===r.sourceSha&&Number.isSafeInteger(claim.issueNumber)&&claim.issueNumber>0&&/^[a-f0-9]{64}$/.test(claim.bodyDigest??'')&&/^[a-f0-9-]{36}$/.test(claim.nonce??''),'IDENTITY_COLLECTION_STATE_UNVERIFIED');
 need(path.isAbsolute(output)&&path.basename(output)==='identity-collection-result-'+r.requestId+'.json'&&!fs.existsSync(output),'IDENTITY_COLLECTION_RESULT_UNVERIFIED');
 const outputRoot=existingDirectory(path.dirname(output));
 const onDisk=JSON.parse(fs.readFileSync(path.join(outputRoot,'identity-collection-'+r.requestId+'.json'),'utf8'));
 need(JSON.stringify(onDisk)===JSON.stringify(claim),'IDENTITY_COLLECTION_STATE_UNVERIFIED');
 const verified=await stageFixedIdentitySource({sourceRoot:root,readJson:async()=>{},stageSource:async()=>sourceManifest});
 need(verified.sourceSha===r.sourceSha,'IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
 need(typeof loadModule==='function','IDENTITY_COLLECTION_SOURCE_LOADER_UNAVAILABLE');
 const result=await runFixedIdentityCollection(r,{context,fetchImpl,directoriesOnly:claim.directoriesOnly===true,loadPinnedAcquire:async()=>{
  const mod=await loadModule(path.join(root,identitySourceEntry));
  return mod[identitySourceExport];
 }});
 const match=matchManifest?await matchRetainedIdentitySources({result,context,requestId:r.requestId,loadMatch:async()=>{
  await stageFixedIdentitySource({sourceRoot:matchRoot,readJson:async()=>{},stageSource:async()=>matchManifest,matchOnly:true});
  return loadModule(path.join(matchRoot,identityMatchEntry));
 }}):{status:'BLOCKED',code:'IDENTITY_MATCH_SOURCE_UNAVAILABLE'};
 const terminal={...result,match,issueNumber:claim.issueNumber,bodyDigest:claim.bodyDigest,nonce:claim.nonce};
 const temp=output+'.'+claim.nonce+'.tmp',fd=fs.openSync(temp,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(terminal)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd)}
 // Publish without replacing an existing terminal file.
 fs.linkSync(temp,output);fs.unlinkSync(temp);
 return {status:terminal.status,resultSha256:hash(fs.readFileSync(output))};
}

// Launch only the installed fixed worker, with immutable source staged by the
// existing parent and a minimal child environment. No caller-selected shell,
// arguments, provider credentials, extra paths or new SEC state root.
export async function launchFixedIdentityWorker(job,{context,receipts,readJson,node='E:/ZGmini/runtime/node.exe',launch=spawnProcess,handlerUrl=import.meta.url}={}){
 const ctx=identityCollectionContext(context,{directoriesOnly:job.claim.directoriesOnly===true}),root=existingDirectory(receipts);
 need(path.relative(root,path.dirname(job.output))===''&&typeof readJson==='function','IDENTITY_COLLECTION_CONTEXT_UNVERIFIED');
 const sourceRoot=path.join(root,'identity-collection-source-'+job.request.requestId);
 fs.mkdirSync(sourceRoot);
 const sourceManifest=await stageFixedIdentitySource({sourceRoot,readJson:cachedIndependentResearchReader(readJson),stageSource:stageIndependentResearchSource});
 const launchFile=path.join(sourceRoot,'fixed-collection-launch.json');
 const matchRoot=path.join(sourceRoot,'offline-match');
 let matchManifest=null;
 // Source staging is independent of provider acquisition. If it fails, still
 // collect and retain source receipts; never redownload to recover analysis.
 try{fs.mkdirSync(matchRoot);matchManifest=await stageFixedIdentitySource({sourceRoot:matchRoot,readJson:cachedIndependentResearchReader(readJson),stageSource:stageIndependentResearchSource,matchOnly:true});}catch{}
 const input={...job,context:ctx,sourceRoot,sourceManifest,matchRoot,matchManifest};
 const fd=fs.openSync(launchFile,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(input));fs.fsyncSync(fd);}finally{fs.closeSync(fd)}
 const bootstrap="import fs from 'node:fs';import {pathToFileURL} from 'node:url';const m=await import(process.argv[1]);const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));await m.executeClaimedIdentityWorker({...input,loadModule:p=>import(pathToFileURL(p).href)});";
 const child=launch(node,['--input-type=module','-e',bootstrap,handlerUrl,launchFile],{
  cwd:sourceRoot,windowsHide:true,detached:false,stdio:'ignore',timeout:600000,
  env:{SystemRoot:process.env.SystemRoot??'',WINDIR:process.env.WINDIR??'',PATH:process.platform==='win32'?'C:/Windows/System32':process.env.PATH??'',TEMP:sourceRoot,TMP:sourceRoot}
 });
 child.on('error',()=>{});child.unref();
}

// Result delivery uses the same existing private repository identity check.
// No source bodies or environment paths are placed in the public receipt.
export function projectFixedIdentityReceipt(result){
 need(result?.schema==='ZGMINI_COMPANY_IDENTITY_COLLECTION_RESULT_V1'&&['PASS','PARTIAL','FAIL'].includes(result.status)&&Array.isArray(result.receipts)&&result.receipts.length<=3&&Number.isSafeInteger(result.providerCalls)&&result.providerCalls>=0&&result.providerCalls<=3,'IDENTITY_COLLECTION_RESULT_UNVERIFIED');
 const seen=new Set();
 const receipts=result.receipts.map(r=>{
  need(Object.hasOwn(names,r.source)&&!seen.has(r.source)&&/^[a-f0-9]{64}$/.test(r.sha256??'')&&Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=16*1024*1024&&Number.isFinite(Date.parse(r.observedAt)),'IDENTITY_COLLECTION_RECEIPT_UNVERIFIED');
  seen.add(r.source);return {source:r.source,sha256:r.sha256,bytes:r.bytes,observedAt:r.observedAt};
 });
 need(result.status!=='PASS'||receipts.length===3,'IDENTITY_COLLECTION_RESULT_UNVERIFIED');
 return {status:result.status,sourceSha:result.sourceSha,providerCalls:result.providerCalls,verifiedSources:receipts.length,receipts,...(result.collectionScope?{collectionScope:result.collectionScope}:{}),operationalDbWrites:0,d1Writes:0,publicationAllowed:false};
}
export async function observeFixedIdentityCollection(issue,{receipts,env,readJson,launch=spawnProcess,node='E:/ZGmini/runtime/node.exe',dataRoot='E:/ZGmini/data/pc-writer'}={}){
 const context={base:dataRoot,workspace:receipts,env};
 const request=authenticateIdentityCollectionIssue(issue);
 const file=path.join(receipts,'identity-collection-'+request.requestId+'.json');
 // A completed claim must remain observable even if the guard environment
 // changes after execution. Only a new claim needs current effect context.
 let directoriesOnly=false;
 if(!fs.existsSync(file)){
  try{identityCollectionContext(context);}
  catch(e){
   const code=identityContextCodes.has(e?.message)?e.message:'IDENTITY_COLLECTION_EXISTING_CONTEXT_UNVERIFIED';
   // SEC-specific failure must not block the two independent directory GETs.
   // No new permit root, no guard bypass, no retry of a previous attempt.
   if(!code.startsWith('IDENTITY_COLLECTION_SEC_'))return {status:'BLOCKED',code};
   try{identityCollectionContext(context,{directoriesOnly:true});}
   catch(e){return {status:'BLOCKED',code:identityContextCodes.has(e?.message)?e.message:'IDENTITY_COLLECTION_EXISTING_CONTEXT_UNVERIFIED'};}
   directoriesOnly=true;
  }
 }
 return pollFixedIdentityCollection(issue,{receipts,directoriesOnly,startFixedWorker:job=>launchFixedIdentityWorker(job,{context,receipts,readJson,launch,node})});
}

export function deliverFixedIdentityResult({receipts,issue,resultSha256,api}){
 const pending={status:'PENDING',code:'IDENTITY_COLLECTION_PRIVATE_DELIVERY_PENDING'};
 try{
  const r=authenticateIdentityCollectionIssue(issue),root=existingDirectory(receipts);
  const file=path.join(root,'identity-collection-result-'+r.requestId+'.json'),st=fs.lstatSync(file);
  need(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size<=1048576&&path.relative(file,fs.realpathSync.native(file))==='','IDENTITY_COLLECTION_RESULT_UNVERIFIED');
  const bytes=fs.readFileSync(file),value=JSON.parse(bytes);
  need(hash(bytes)===resultSha256&&value.requestId===r.requestId&&value.issueNumber===issue.number&&value.bodyDigest===hash(issue.body)&&value.sourceSha===r.sourceSha&&value.publicationAllowed===false,'IDENTITY_COLLECTION_RESULT_UNVERIFIED');
  projectFixedIdentityReceipt(value);
  const repo=api('repos/'+privateResearchRepository);
  need(repo?.id===1483026037&&repo.private===true&&repo.visibility==='private'&&repo.owner?.id===327938088&&repo.full_name===privateResearchRepository&&repo.permissions?.push===true,'PRIVATE_RESEARCH_DESTINATION_UNVERIFIED');
  const relative='identity-collection/'+issue.number+'/'+resultSha256+'.json',endpoint='repos/'+privateResearchRepository+'/contents/'+relative;
  const blob=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
  let prior;try{prior=api(endpoint);}catch(e){if(e.status!==404)throw e;}
  if(prior)need(prior.type==='file'&&prior.sha===blob&&prior.size===bytes.length,'PRIVATE_RESEARCH_RESULT_CONFLICT');
  else api(endpoint,{method:'PUT',body:{message:'chore(identity): deliver retained collection result #'+issue.number,content:bytes.toString('base64')}});
  const observed=api(endpoint);
  need(observed?.type==='file'&&observed.sha===blob&&observed.size===bytes.length,'IDENTITY_COLLECTION_PRIVATE_DELIVERY_PENDING');
  return {status:'DELIVERED',repository:privateResearchRepository,path:relative,resultSha256,blobSha:blob};
 }catch{return pending;}
}
