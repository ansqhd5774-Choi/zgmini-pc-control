// #1883 fixed public D1 readback; no provider or write calls.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {selectR6GitBinary} from './employment-r6-d1-readback-readonly.mjs';
const slots=Object.freeze([
 ['filing','public:company:ionq:filing:v1','lib/ionq-filing-public.mjs','parseIonqPublic'],
 ['history','public:company:ionq:history:v1','lib/ionq-financial-history-public.mjs','parseIonqHistory'],
 ['supplemental','public:company:ionq:supplemental:v1','lib/ionq-supplemental-public.mjs','parseIonqSupplemental']
]);
const SOURCE_FILES=slots.map(s=>s[2]);
const D1_CLIENT_FILES=Object.freeze([
 'scripts/pc-writer/d1.mjs',
 'scripts/pc-writer/d1-transient.mjs',
 'scripts/pc-writer/d1-diagnostics.mjs',
]);

const SHA40=/^[a-f0-9]{40}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const fail=code=>{throw Object.assign(new Error(code),{code});};
const base={providerCalls:0,d1Writes:0,sqliteWrites:0,operationalWrites:0};
const unknown=code=>({...base,status:'STATE_UNKNOWN',code,results:[]});
const configSafe=c=>SHA40.test(c?.source??'')&&
 /^[0-9a-f]{32}$/.test(c?.account??'')&&UUID.test(c?.core??'')&&UUID.test(c?.history??'');

// Reuse the same fixed, already installed Writer checkout and git integrity
// checks as the separate W01/W04 A-grade D1 readbacks.
export function approvedCheckout(dataRoot,config,fileSystem=fs){
 const fixed=path.resolve(dataRoot,'..','projects','zgmini-earnings-history-pc-release');
 let root;
 try{
  root=(fileSystem.realpathSync.native??fileSystem.realpathSync)(fixed);
  if(!fileSystem.statSync(root).isDirectory())fail('IONQ_SOURCE_CHECKOUT_UNVERIFIED');
 }catch{fail('IONQ_SOURCE_CHECKOUT_UNVERIFIED');}
 const gitBinary=selectR6GitBinary({exists:fileSystem.existsSync});
 if(!gitBinary)fail('IONQ_GIT_UNAVAILABLE');
 const git=args=>execFileSync(gitBinary,
  ['--no-optional-locks','-c','core.fsmonitor=false',
   '-c','core.untrackedCache=false','-C',root,...args],{
    encoding:'utf8',timeout:10000,maxBuffer:65536,windowsHide:true,
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
    stdio:['ignore','pipe','ignore']
  }).trim();
 let head;
 try{head=git(['rev-parse','HEAD']);}catch{fail('IONQ_SOURCE_HEAD_UNVERIFIED');}
 if(head!==config.source)fail('IONQ_APPROVED_SOURCE_SHA_MISMATCH');
 for(const p of config.coreRelease===undefined?[...D1_CLIENT_FILES,...SOURCE_FILES]:D1_CLIENT_FILES){
  try{
   git(['ls-files','--error-unmatch','--',p]);
   git(['diff','--quiet','HEAD','--',p]);
   const relative=p.split('/'),file=path.join(root,...relative);
   const stat=fileSystem.lstatSync(file);
   if(!stat.isFile()||stat.isSymbolicLink())fail('IONQ_SOURCE_FILE_UNVERIFIED');
   const real=(fileSystem.realpathSync.native??fileSystem.realpathSync)(file);
   const subpath=path.relative(root,real);
   if(!subpath||subpath==='..'||subpath.startsWith('..'+path.sep)||
      path.isAbsolute(subpath))fail('IONQ_SOURCE_FILE_UNVERIFIED');
  }catch{fail('IONQ_SOURCE_FILE_UNVERIFIED');}
 }
 return root;
}


const digest=b=>createHash('sha256').update(b).digest('hex');
const SHA64=/^[a-f0-9]{64}$/;
export function approvedIonqNative(dataRoot,config,fileSystem=fs){
 const s=config.coreRelease;
 if(!s||!SHA40.test(s.source??'')||!UUID.test(s.requestId??'')||!SHA64.test(s.manifestSha256??''))fail('IONQ_NATIVE_SELECTOR_INVALID');
 const real=p=>(fileSystem.realpathSync.native??fileSystem.realpathSync)(p);
 const fixedDir=p=>{
  const stat=fileSystem.lstatSync(p);
  if(!stat.isDirectory()||stat.isSymbolicLink()||path.relative(p,real(p))!=='')fail('IONQ_NATIVE_ROOT_UNVERIFIED');
  return p;
 };
 const data=fixedDir(path.resolve(dataRoot));
 const parent=fixedDir(path.resolve(data,'..','projects','core-releases'));
 const root=fixedDir(path.join(parent,s.source));
 const journal=fixedDir(path.join(data,'pc-writer','writer-b-install-once',s.requestId));
 const read=(p,verifiedRoot,maxBytes,code)=>{
  const b=readFixedReadonlyBytes(p,{fileSystem,verifiedRoot,maxBytes});
  if(!b.ok)fail(code);
  return b.bytes;
 };
 const manifestPath=path.join(journal,'core-runtime.json');
 const bytes=read(manifestPath,journal,32*1024*1024,'IONQ_NATIVE_MANIFEST_UNAVAILABLE');
 if(digest(bytes)!==s.manifestSha256)fail('IONQ_NATIVE_MANIFEST_HASH_MISMATCH');
 let m;try{m=JSON.parse(bytes.toString('utf8'));}catch{fail('IONQ_NATIVE_MANIFEST_INVALID');}
 if(m?.schema!=='ZGMINI_NATIVE_CORE_RELEASE_V1'||m.source!==s.source||typeof m.root!=='string'||path.relative(root,path.resolve(m.root))!==''||!Array.isArray(m.files))fail('IONQ_NATIVE_MANIFEST_INVALID');
 const verify=()=>{
  for(const p of [...D1_CLIENT_FILES,...SOURCE_FILES]){
   const rows=m.files.filter(x=>x?.path===p);
   if(rows.length!==1||!SHA64.test(rows[0].sha256??''))fail('IONQ_NATIVE_FILE_UNAPPROVED');
   const b=read(path.join(root,p),root,2*1024*1024,'IONQ_NATIVE_FILE_UNVERIFIED');
   if(digest(b)!==rows[0].sha256)fail('IONQ_NATIVE_FILE_HASH_MISMATCH');
  }
  if(!read(manifestPath,journal,32*1024*1024,'IONQ_NATIVE_MANIFEST_UNAVAILABLE').equals(bytes))fail('IONQ_NATIVE_MANIFEST_CHANGED');
 };
 verify();
 return {root,sourceSha:s.source,verify};
}

export async function inspectIonqRows(query,parsers,now=Date.now()){
 if(!Number.isSafeInteger(now)||now<1)return unknown('IONQ_CLOCK_INVALID');
 const results=[];
 for(const [slot,key] of slots){
  const row={slot,status:'QUERY_FAILED'};
  try{
   const rows=await query('SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?',[key]);
   if(!Array.isArray(rows))row.status='QUERY_FAILED';
   else if(rows.length===0)row.status='MISSING';
   else if(rows.length!==1)row.status='DUPLICATE';
   else{
    const t=Number(rows[0].stored_at);
    if(!Number.isSafeInteger(t)||t<1||t>now)row.status='INVALID_STORED_AT';
    else{
     row.storedAt=t;
     row.status='INVALID_CONTRACT';
     const parsed=parsers[slot](JSON.parse(rows[0].body),new Date(now).toISOString().slice(0,10));
     if(parsed){
      const points=slot==='filing'?Object.values(parsed.fields):parsed.series.flatMap(s=>s.points);
      const valid=points.filter(p=>Number.isFinite(p?.value)).length;
      row.totalPoints=points.length;
      row.validPoints=valid;
      row.missingPoints=points.length-valid;
      row.periodEnd=slot==='filing'?parsed.periodEnd:parsed.anchor.periodEnd;
      row.status='VALID';
     }
    }
   }
  }catch{}
  results.push(row);
 }
 const valid=results.filter(r=>r.status==='VALID').length;
 return {...base,status:valid===3?'PASS':'STATE_UNKNOWN',code:valid===3?'IONQ_D1_CONTRACTS_VERIFIED':'IONQ_D1_READBACK_INCOMPLETE',keysChecked:3,valid,results};
}
export async function inspectIonqD1Readback(dataRoot,{fileSystem=fs}={}){
 let phase='CONFIG';
 try{
  if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return unknown('IONQ_DATA_ROOT_INVALID');
  const read=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),{fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
  if(!read.ok)return unknown('IONQ_CONFIG_UNAVAILABLE');
  const config=JSON.parse(read.bytes.toString('utf8'));
  if(!configSafe(config))return unknown('IONQ_CONFIG_INVALID');
  phase='SOURCE';
  const selected=config.coreRelease===undefined?{root:approvedCheckout(dataRoot,config,fileSystem),sourceSha:config.source,verify:()=>{}}:approvedIonqNative(dataRoot,config,fileSystem);
  const {root}=selected;
  phase='CLIENT_SOURCE';
  const clientRoot=approvedCheckout(dataRoot,config,fileSystem);
  phase='PARSER_IMPORT';
  const parsers={};
  for(const [slot,,file,name] of slots){
   parsers[slot]=(await import(pathToFileURL(path.join(root,file)).href))[name];
   if(typeof parsers[slot]!=='function')return unknown('IONQ_PARSER_UNAVAILABLE');
  }
  phase='CLIENT_IMPORT';
  const {client,credential}=await import(pathToFileURL(path.join(clientRoot,'scripts/pc-writer/d1.mjs')).href);
  phase='CLIENT_INITIALIZE';
  if(typeof client!=='function'||typeof credential!=='function')return unknown('IONQ_CLIENT_EXPORT_UNAVAILABLE');
  const remote=client(config,()=>credential(clientRoot));
  phase='SOURCE_RECHECK';
  selected.verify();
  if(approvedCheckout(dataRoot,config,fileSystem)!==clientRoot)return unknown('IONQ_CLIENT_SOURCE_CHANGED');
  const fresh=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),{fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
  if(!fresh.ok||!fresh.bytes.equals(read.bytes))return unknown('IONQ_CONFIG_CHANGED');
  return {...await inspectIonqRows(async(sql,params)=>(await remote.query(config.core,sql,params)).results,parsers),sourceSha:selected.sourceSha,clientSourceSha:config.source};
 }catch(e){return unknown(/^IONQ_[A-Z0-9_]+$/.test(e?.code??'')?e.code:({CONFIG:'IONQ_CONFIG_INVALID',SOURCE:'IONQ_SOURCE_UNVERIFIED',CLIENT_SOURCE:'IONQ_CLIENT_SOURCE_UNVERIFIED',SOURCE_RECHECK:'IONQ_SOURCE_RECHECK_FAILED',PARSER_IMPORT:'IONQ_PARSER_IMPORT_FAILED',CLIENT_IMPORT:'IONQ_CLIENT_IMPORT_FAILED',CLIENT_INITIALIZE:'IONQ_CLIENT_INITIALIZE_FAILED'}[phase]??'IONQ_APPROVED_READER_UNVERIFIED'));}
}
