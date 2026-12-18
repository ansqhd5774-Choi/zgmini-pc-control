// #2028 fixed A-grade consumption D1 current -> public API readback.
// No arbitrary SQL/URL, provider calls, D1 writes or source installation.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {selectR6GitBinary} from './employment-r6-d1-readback-readonly.mjs';
import {compareConsumptionD1Api} from './consumption-r5-d1-api-comparator.mjs';

export const CONSUMPTION_READBACK_OPERATION='consumption-r5-d1-api-readback-readonly';
const SQL='SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?';
const URL='https://zgmini.kr/api/market-score';
const SHA40=/^[a-f0-9]{40}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SOURCE_FILES=Object.freeze([
 'scripts/pc-writer/d1.mjs','scripts/pc-writer/d1-transient.mjs',
 'scripts/pc-writer/d1-diagnostics.mjs'
]);
const fail=code=>{throw Object.assign(new Error(code),{code});};
const unknown=code=>({
 status:'STATE_UNKNOWN',code,providerCalls:0,d1Writes:0,operationalWrites:0
});
const configSafe=c=>SHA40.test(c?.source??'')&&
 /^[a-f0-9]{32}$/.test(c?.account??'')&&UUID.test(c?.core??'');

function approvedCheckout(dataRoot,config,fileSystem){
 const fixed=path.resolve(dataRoot,'..','projects','zgmini-earnings-history-pc-release');
 let root;
 try{
  root=(fileSystem.realpathSync.native??fileSystem.realpathSync)(fixed);
  if(!fileSystem.statSync(root).isDirectory())fail('CONSUMPTION_SOURCE_UNVERIFIED');
 }catch{fail('CONSUMPTION_SOURCE_UNVERIFIED');}
 const gitBinary=selectR6GitBinary({exists:fileSystem.existsSync});
 if(!gitBinary)fail('CONSUMPTION_GIT_UNAVAILABLE');
 const git=args=>execFileSync(gitBinary,
  ['--no-optional-locks','-c','core.fsmonitor=false',
   '-c','core.untrackedCache=false','-C',root,...args],{
    encoding:'utf8',timeout:10000,maxBuffer:65536,windowsHide:true,
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
    stdio:['ignore','pipe','ignore']
  }).trim();
 if(git(['rev-parse','HEAD'])!==config.source)
  fail('CONSUMPTION_SOURCE_SHA_MISMATCH');
 for(const p of SOURCE_FILES){
  git(['ls-files','--error-unmatch','--',p]);
  git(['diff','--quiet','HEAD','--',p]);
  const f=path.join(root,...p.split('/'));
  const st=fileSystem.lstatSync(f);
  if(!st.isFile()||st.isSymbolicLink())fail('CONSUMPTION_SOURCE_FILE_UNVERIFIED');
  const real=(fileSystem.realpathSync.native??fileSystem.realpathSync)(f);
  const sub=path.relative(root,real);
  if(!sub||sub==='..'||sub.startsWith('..'+path.sep)||path.isAbsolute(sub))
   fail('CONSUMPTION_SOURCE_FILE_UNVERIFIED');
 }
 return root;
}

// Internal fixed read capability; caller must establish operation authorization.
export async function queryFixedMarketCurrent(dataRoot,{fileSystem=fs}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  fail('CONSUMPTION_DATA_ROOT_INVALID');
   const read=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),
    {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
   if(!read.ok)fail('CONSUMPTION_WRITER_CONFIG_MISSING');
   let config;
   try{config=JSON.parse(read.bytes.toString('utf8'));}
   catch{fail('CONSUMPTION_WRITER_CONFIG_INVALID');}
   if(!configSafe(config))fail('CONSUMPTION_WRITER_CONFIG_UNAPPROVED');
   const root=approvedCheckout(dataRoot,config,fileSystem);
   const {client,credential}=await import(pathToFileURL(
    path.join(root,'scripts','pc-writer','d1.mjs')).href);
   const remote=client(config,()=>credential(root));
   return (await remote.query(config.core,SQL,['current'])).results?.[0]??null;
}

// Fixed public GET, bounded serialized response for the common engine.
export async function fetchFixedMarketPublic(){
 const apiResponse={httpStatus:null,body:null};
   const response=await fetch(URL,{method:'GET',redirect:'error',
    headers:{accept:'application/json','cache-control':'no-cache'},
    signal:AbortSignal.timeout(12000)});
   apiResponse.httpStatus=response.status;
   if(response.ok){
    const length=Number(response.headers.get('content-length')??'0');
    if(Number.isFinite(length)&&length>=0&&length<=2_000_000&&response.body){
     const reader=response.body.getReader(),chunks=[];let size=0;
     try{
      while(size<=2_000_000){
       const {done,value}=await reader.read();if(done)break;
       size+=value.byteLength;if(size>2_000_000)break;chunks.push(value);
      }
      if(size<=2_000_000)apiResponse.body=Buffer.concat(chunks).toString('utf8');
     }finally{await reader.cancel().catch(()=>{});}
    }
   }
 return apiResponse;
}

export async function inspectConsumptionR5D1Api(dataRoot,{
 fileSystem=fs,queryFixed=null,fetchFixed=null
}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  return unknown('CONSUMPTION_DATA_ROOT_INVALID');
 let row;
 try{
  if(queryFixed)row=await queryFixed();
  else{
   row=await queryFixedMarketCurrent(dataRoot,{fileSystem});
  }
 }catch(e){return unknown(
  typeof e?.code==='string'&&/^CONSUMPTION_[A-Z_]+$/.test(e.code)?
   e.code:'CONSUMPTION_D1_READ_UNVERIFIED');}
 let apiResponse={httpStatus:null,body:null};
 try{
  if(fetchFixed)apiResponse=await fetchFixed();
  else{
   apiResponse=await fetchFixedMarketPublic();
   if(typeof apiResponse.body==='string')apiResponse.body=JSON.parse(apiResponse.body);
  }
 }catch{apiResponse={httpStatus:null,body:null};}
 return compareConsumptionD1Api({d1Row:row,apiResponse});
}
