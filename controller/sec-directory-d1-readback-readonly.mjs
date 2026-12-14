// #2292: existing approved Native + existing pinned Writer D1 client only.
// Fail closed if the new SEC/directory parser files are not in the Native
// manifest. No network writes, provider requests, or operational mutations.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {approvedIonqNative,approvedCheckout} from './ionq-d1-readback-readonly.mjs';
import {inspectSecDirectoryRows} from './sec-directory-d1-readback-contract.mjs';
const FILES=Object.freeze([
 ['lib/ionq-submissions-public.mjs','parseIonqSubmissions'],
 ['lib/company-public-directory.mjs','parseCompanyPublicDirectory']
]); 
// Transitive imports must also be covered by the Native manifest, not merely present on disk.
const DEPENDENCIES=Object.freeze(['lib/company-security-identity.mjs','lib/company-detail-route.mjs']);
const SHA40=/^[a-f0-9]{40}$/,SHA64=/^[a-f0-9]{64}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const base={providerCalls:0,d1Writes:0,sqliteWrites:0,operationalWrites:0};
const SAFE_STATUS=/^[A-Z0-9_]{1,80}$/;
const SHA64=/^[a-f0-9]{64}$/;
const safeStatus=value=>typeof value==='string'&&SAFE_STATUS.test(value)?value:null;
export function readCompanyPublicationLedgers(dataRoot,{fileSystem=fs}={}){
 const specs={
  ionqSubmissions:{file:'ionq-submissions-publication-ledger.json',schema:'ZGMINI_COMPANY_SUBMISSIONS_PUBLICATION_LEDGER_V1',key:'public:company:ionq:submissions:v1',maxBytes:131072},
  companyDirectory:{file:'company-directory-publication-ledger.json',schema:'ZGMINI_COMPANY_DIRECTORY_PUBLICATION_LEDGER_V1',key:'public:company:directory:v1',maxBytes:4*1024*1024}
 };
 const out={};
 for(const [slot,spec] of Object.entries(specs)){
  const read=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer',spec.file),{fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:spec.maxBytes});
  if(!read.ok){out[slot]={state:read.reason==='NOT_FOUND'?'NOT_FOUND':'UNAVAILABLE'};continue;}
  try{
   const value=JSON.parse(read.bytes.toString('utf8'));
   if(!value||Array.isArray(value)||value.schema!==spec.schema||value.key!==spec.key){out[slot]={state:'INVALID'};continue;}
   const body=typeof value.body==='string'&&Buffer.byteLength(value.body)<=2_000_000?value.body:null;
   const storedAt=Number.isSafeInteger(value.storedAt)&&value.storedAt>0?value.storedAt:null;
   out[slot]={state:'READY',key:spec.key,status:safeStatus(value.status),
    sourceSha256:SHA64.test(value.sourceSha256??'')?value.sourceSha256:null,
    ledgerSha256:createHash('sha256').update(read.bytes).digest('hex'),
    bodySha256:body===null?null:createHash('sha256').update(body,'utf8').digest('hex'),storedAt};
  }catch{out[slot]={state:'INVALID'};}
 }
 return out;
}
const unknown=code=>({...base,status:'STATE_UNKNOWN',code,results:[]});
const digest=b=>createHash('sha256').update(b).digest('hex');
export async function inspectSecDirectoryD1Readback(dataRoot,{fileSystem=fs,preflightOnly=false}={}){
 let phase='CONFIG';
 try{
  if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return unknown('SEC_DATA_ROOT_INVALID');
  const read=(p,root,max,code)=>{
   const r=readFixedReadonlyBytes(p,{fileSystem,verifiedRoot:root,minBytes:2,maxBytes:max});
   if(!r.ok)throw Object.assign(Error(code),{code});return r.bytes;
  };
  const configPath=path.join(dataRoot,'pc-writer','config.json');
  const configBytes=read(configPath,dataRoot,131072,'SEC_CONFIG_UNAVAILABLE');
  const config=JSON.parse(configBytes.toString('utf8'));
  if(!SHA40.test(config?.source??'')||!/^[0-9a-f]{32}$/.test(config?.account??'')||!UUID.test(config?.core??'')||!UUID.test(config?.history??''))return unknown('SEC_CONFIG_INVALID');
  // The Native selector is mandatory; an unpinned working tree is never enough.
  phase='NATIVE';
  const selected=approvedIonqNative(dataRoot,config,fileSystem);
  const root=selected.root;
  phase='MANIFEST';
  const journal=path.join(dataRoot,'pc-writer','writer-b-install-once',config.coreRelease.requestId);
  const manifestBytes=read(path.join(journal,'core-runtime.json'),journal,32*1024*1024,'SEC_MANIFEST_UNAVAILABLE');
  if(digest(manifestBytes)!==config.coreRelease.manifestSha256)return unknown('SEC_MANIFEST_CHANGED');
  const manifest=JSON.parse(manifestBytes.toString('utf8'));
  if(manifest?.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'||manifest.source!==config.coreRelease.source||manifest.requestId!==config.coreRelease.requestId||!Array.isArray(manifest.files)||path.relative(root,path.resolve(manifest.root??''))!=='')return unknown('SEC_MANIFEST_IDENTITY_INVALID');
  const parsers=[],pinnedFiles=[];
  const verifyPinned=relative=>{
   const entries=manifest.files?.filter(x=>x?.path===relative);
   if(entries?.length!==1||!SHA64.test(entries[0].sha256??''))throw Object.assign(Error('SEC_PARSER_NOT_APPROVED'),{code:'SEC_PARSER_NOT_APPROVED'});
   const bytes=read(path.join(root,relative),root,2*1024*1024,'SEC_PARSER_UNVERIFIED');
   if(digest(bytes)!==entries[0].sha256)throw Object.assign(Error('SEC_PARSER_HASH_MISMATCH'),{code:'SEC_PARSER_HASH_MISMATCH'});
   pinnedFiles.push([relative,entries[0].sha256]);
  };
  for(const dependency of DEPENDENCIES)verifyPinned(dependency);
  for(const [relative] of FILES)verifyPinned(relative);
  if(preflightOnly===true){
   // Existing approvedIonqNative verifies the other six pinned Native files.
   selected.verify();
   if(!read(configPath,dataRoot,131072,'SEC_CONFIG_CHANGED').equals(configBytes))return unknown('SEC_CONFIG_CHANGED');
   if(!read(path.join(journal,'core-runtime.json'),journal,32*1024*1024,'SEC_MANIFEST_CHANGED').equals(manifestBytes))return unknown('SEC_MANIFEST_CHANGED');
   for(const [relative,expected] of pinnedFiles){
    if(digest(read(path.join(root,relative),root,2*1024*1024,'SEC_PARSER_CHANGED'))!==expected)return unknown('SEC_PARSER_CHANGED');
   }
   return {...base,status:'PASS',code:'SEC_NATIVE_TEN_FILES_PIN_VERIFIED',filesChecked:10,sourceSha:selected.sourceSha,manifestSha256:config.coreRelease.manifestSha256,executionRoute:'CONTROLLER_A_NATIVE_READONLY'};
  }
  phase='CLIENT_SOURCE';
  const clientRoot=approvedCheckout(dataRoot,config,fileSystem);
  for(const [relative,exportName] of FILES){
   const mod=await import(pathToFileURL(path.join(root,relative)).href);
   if(typeof mod[exportName]!=='function')return unknown('SEC_PARSER_EXPORT_UNAVAILABLE');
   parsers.push(mod[exportName]);
  }
  phase='CLIENT';
  const {client,credential}=await import(pathToFileURL(path.join(clientRoot,'scripts/pc-writer/d1.mjs')).href);
  if(typeof client!=='function'||typeof credential!=='function')return unknown('SEC_CLIENT_UNAVAILABLE');
  const remote=client(config,()=>credential(clientRoot));
  phase='RECHECK';
  selected.verify();
  if(approvedCheckout(dataRoot,config,fileSystem)!==clientRoot)return unknown('SEC_CLIENT_SOURCE_CHANGED');
  if(!read(configPath,dataRoot,131072,'SEC_CONFIG_CHANGED').equals(configBytes))return unknown('SEC_CONFIG_CHANGED');
  if(!read(path.join(journal,'core-runtime.json'),journal,32*1024*1024,'SEC_MANIFEST_CHANGED').equals(manifestBytes))return unknown('SEC_MANIFEST_CHANGED');
  for(const [relative,expected] of pinnedFiles){
   if(digest(read(path.join(root,relative),root,2*1024*1024,'SEC_PARSER_CHANGED'))!==expected)return unknown('SEC_PARSER_CHANGED');
  }
  const localLedgers=readCompanyPublicationLedgers(dataRoot,{fileSystem});
  const result=await inspectSecDirectoryRows({
   query:async(sql,params)=>(await remote.query(config.core,sql,params)).results,
   parseIonq:parsers[0],parseDirectory:parsers[1],localLedgers
  });
  return {...result,sourceSha:selected.sourceSha,clientSourceSha:config.source};
 }catch(e){
  return unknown(/^SEC_[A-Z0-9_]+$/.test(e?.code??'')?e.code:({
   CONFIG:'SEC_CONFIG_INVALID',NATIVE:'SEC_NATIVE_UNVERIFIED',
   CLIENT_SOURCE:'SEC_CLIENT_SOURCE_UNVERIFIED',MANIFEST:'SEC_MANIFEST_UNVERIFIED',
   CLIENT:'SEC_CLIENT_IMPORT_FAILED',RECHECK:'SEC_RECHECK_FAILED'
  }[phase]??'SEC_READER_UNVERIFIED'));
 }
}
