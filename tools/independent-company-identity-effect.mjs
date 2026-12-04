// #5726: fixed external acquisition effect, separate from read-only research.
// No caller-provided paths, commands, URLs, export names or environment.
import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
export const identityCollectionSchema='ZGMINI_COMPANY_IDENTITY_COLLECTION_V1';
export const identitySourceSha='c143d0583abe6c822a52645490a6e4d1ee55a462';
export const identitySourceEntry='scripts/research/company-universe-intake.mjs';
export const identitySourceExport='acquireIdentityResearch';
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
export function identityCollectionContext({base,workspace,env}){
 const data=existingDirectory(base),work=existingDirectory(workspace);
 need(outside(data,work)&&outside(work,data),'IDENTITY_COLLECTION_WORKSPACE_UNVERIFIED');
 need(env?.ZGMINI_SEC_SHARED_GUARD_ENABLED==='true','IDENTITY_COLLECTION_SEC_GUARD_UNVERIFIED');
 const permit=existingDirectory(env.ZGMINI_SEC_SHARED_STATE_ROOT);
 const ledger=path.join(permit,'sec-shared-reservations.json'),s=fs.lstatSync(ledger);
 need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size>0&&s.size<=4096,'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');
 const state=JSON.parse(fs.readFileSync(ledger,'utf8'));
 need(state?.version===1&&Number.isSafeInteger(state.cooldownUntil)&&state.cooldownUntil>=0&&(state.lastReservedAt===null||Number.isSafeInteger(state.lastReservedAt)&&state.lastReservedAt>0)&&Object.keys(state).every(k=>['version','cooldownUntil','lastReservedAt'].includes(k)),'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');
 return {base:data,workspace:work,env:{ZGMINI_SEC_SHARED_GUARD_ENABLED:'true',ZGMINI_SEC_SHARED_STATE_ROOT:permit}};
}
// Transport used BELOW the existing SEC quota guard. No automatic follow or
// second physical GET to any source, even if an upstream wrapper retries.
export function fixedIdentityTransport(fetchImpl=globalThis.fetch){
 const seen=new Set();
 return async (input,init={})=>{
  const url=typeof input==='string'?input:input instanceof URL?input.href:null;
  need(Object.values(urls).includes(url)&&String(init.method??'GET').toUpperCase()==='GET'&&!init.body,'IDENTITY_COLLECTION_TRANSPORT_DENIED');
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
export async function runFixedIdentityCollection(request,{context,loadPinnedAcquire,fetchImpl=globalThis.fetch}={}){
 const r=validateIdentityCollectionRequest(request),ctx=identityCollectionContext(context);
 need(typeof loadPinnedAcquire==='function','IDENTITY_COLLECTION_SOURCE_LOADER_UNAVAILABLE');
 const acquire=await loadPinnedAcquire({sourceSha:identitySourceSha,entry:identitySourceEntry,exportName:identitySourceExport});
 need(typeof acquire==='function','IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
 const run=path.join(ctx.workspace,'company-identity-'+r.requestId);
 // Intake owns the exclusive claim and per-source prior attempt receipts.
 let providerCalls=0;
 const transport=fixedIdentityTransport((url,init)=>{providerCalls++;return fetchImpl(url,init)});
 const result=await acquire({...ctx,runId:r.requestId,execute:true,fetchImpl:transport});
 const receipts=[];
 for(const key of Object.keys(urls)){
  const status=result?.outcomes?.[key]?.status;
  if(status==='ACQUIRED_VERIFIED'||status==='REUSED_VERIFIED')receipts.push(readReceipt(run,key));
 }
 return {schema:'ZGMINI_COMPANY_IDENTITY_COLLECTION_RESULT_V1',status:receipts.length===3&&result?.status==='IDENTITY_SNAPSHOT_VERIFIED'?'PASS':'PARTIAL',requestId:r.requestId,sourceSha:r.sourceSha,receipts,providerCalls,collectorTransportAttempts:Number.isSafeInteger(result?.providerCalls)?result.providerCalls:null,operationalDbWrites:0,d1Writes:0,publicationAllowed:false};
}

// Reuse the existing content-addressed source stager. The request cannot
// select another export, source or dependency graph.
export async function stageFixedIdentitySource({sourceRoot,readJson,stageSource}){
 need(typeof stageSource==='function'&&typeof readJson==='function','IDENTITY_COLLECTION_SOURCE_LOADER_UNAVAILABLE');
 const request={schema:'ZGMINI_INDEPENDENT_RESEARCH_V1',requestId:'pc-1883-fixed-identity-source',sourceRepository:'ansqhd5774-Choi/zgmini',sourceSha:identitySourceSha,entry:identitySourceEntry,exportName:identitySourceExport,args:[],readPaths:[],packages:[],timeoutSeconds:600,checks:[]};
 sourceRoot=existingDirectory(sourceRoot);
 const staged=await stageSource(request,sourceRoot,readJson);
 need(staged?.sourceSha===identitySourceSha&&/^[a-f0-9]{40}$/.test(staged.treeSha??'')&&Array.isArray(staged.files)&&staged.files.length>0&&staged.files.some(f=>f.path===identitySourceEntry),'IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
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
export async function pollFixedIdentityCollection(issue,{receipts,startFixedWorker,now=Date.now}={}){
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
 const claim={schema:'ZGMINI_COMPANY_IDENTITY_COLLECTION_CLAIM_V1',issueNumber:issue.number,bodyDigest:digest,requestId:request.requestId,sourceSha:request.sourceSha,nonce:randomUUID(),startedAt:now()};
 const fd=fs.openSync(file,'wx',0o600);try{fs.writeFileSync(fd,JSON.stringify(claim)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd)}
 try{await startFixedWorker({request,claim,output});}catch{return {status:'UNKNOWN',code:'IDENTITY_COLLECTION_LAUNCH_UNVERIFIED'};}
 return {status:'QUEUED',code:'IDENTITY_COLLECTION_STARTED'};
}

// Fixed worker entry. The existing host adapter supplies the context and
// staged source manifest. The child receives only the selected guard settings,
// never the parent's GitHub credentials. Do not invoke before claim creation.
export async function executeClaimedIdentityWorker({request,claim,output,context,sourceRoot,sourceManifest,loadModule,fetchImpl=globalThis.fetch}={}){
 const r=validateIdentityCollectionRequest(request),root=existingDirectory(sourceRoot);
 need(claim?.schema==='ZGMINI_COMPANY_IDENTITY_COLLECTION_CLAIM_V1'&&claim.requestId===r.requestId&&claim.sourceSha===r.sourceSha&&Number.isSafeInteger(claim.issueNumber)&&claim.issueNumber>0&&/^[a-f0-9]{64}$/.test(claim.bodyDigest??'')&&/^[a-f0-9-]{36}$/.test(claim.nonce??''),'IDENTITY_COLLECTION_STATE_UNVERIFIED');
 need(path.isAbsolute(output)&&path.basename(output)==='identity-collection-result-'+r.requestId+'.json'&&!fs.existsSync(output),'IDENTITY_COLLECTION_RESULT_UNVERIFIED');
 const outputRoot=existingDirectory(path.dirname(output));
 const onDisk=JSON.parse(fs.readFileSync(path.join(outputRoot,'identity-collection-'+r.requestId+'.json'),'utf8'));
 need(JSON.stringify(onDisk)===JSON.stringify(claim),'IDENTITY_COLLECTION_STATE_UNVERIFIED');
 const verified=await stageFixedIdentitySource({sourceRoot:root,readJson:async()=>{},stageSource:async()=>sourceManifest});
 need(verified.sourceSha===r.sourceSha,'IDENTITY_COLLECTION_SOURCE_UNVERIFIED');
 need(typeof loadModule==='function','IDENTITY_COLLECTION_SOURCE_LOADER_UNAVAILABLE');
 const result=await runFixedIdentityCollection(r,{context,fetchImpl,loadPinnedAcquire:async()=>{
  const mod=await loadModule(path.join(root,identitySourceEntry));
  return mod[identitySourceExport];
 }});
 const terminal={...result,issueNumber:claim.issueNumber,bodyDigest:claim.bodyDigest,nonce:claim.nonce};
 const temp=output+'.'+claim.nonce+'.tmp',fd=fs.openSync(temp,'wx',0o600);
 try{fs.writeFileSync(fd,JSON.stringify(terminal)+'\n');fs.fsyncSync(fd);}finally{fs.closeSync(fd)}
 // Publish without replacing an existing terminal file.
 fs.linkSync(temp,output);fs.unlinkSync(temp);
 return {status:terminal.status,resultSha256:hash(fs.readFileSync(output))};
}
