// #5726: fixed external acquisition effect, separate from read-only research.
// No caller-provided paths, commands, URLs, export names or environment.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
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
 need(s.isFile()&&!s.isSymbolicLink()&&s.nlink===1&&s.size>0&&s.size<=1048576,'IDENTITY_COLLECTION_SEC_LEDGER_UNVERIFIED');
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
