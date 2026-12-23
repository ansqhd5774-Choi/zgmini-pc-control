import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {selectR6GitBinary} from './employment-r6-d1-readback-readonly.mjs';
const SHA40=/^[a-f0-9]{40}$/;
const configSafe=c=>c&&SHA40.test(c.source??'')&&/^[a-f0-9]{32}$/.test(c.account??'')&&/^[a-f0-9-]{36}$/.test(c.core??'');
const SQL='SELECT snapshot_key,body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key BETWEEN ? AND ? ORDER BY snapshot_key ASC LIMIT 370';
const day=t=>new Date(t).toISOString().slice(0,10);
export function compareAnnualRows(local,remote){
 const a=new Map(local.map(r=>[r.snapshot_key,r])),b=new Map(remote.map(r=>[r.snapshot_key,r]));
 if(a.size!==local.length||b.size!==remote.length)throw Error('DUPLICATE_SNAPSHOT');
 const dates=[...new Set([...a.keys(),...b.keys()])].sort();
 const matched=dates.filter(d=>a.has(d)&&b.has(d)&&a.get(d).stored_at===b.get(d).stored_at&&a.get(d).body===b.get(d).body);
 return {localCount:a.size,d1Count:b.size,matchedDates:matched,localOnly:dates.filter(d=>!b.has(d)),d1Only:dates.filter(d=>!a.has(d)),mismatch:dates.filter(d=>a.has(d)&&b.has(d)&&!matched.includes(d))};
}
export async function inspectMarketRegimeAnnualD1(dataRoot,{fileSystem=fs,now=Date.now()}={}){
 const out={operationalWrites:0,d1Writes:0,providerCalls:0};
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))return {...out,status:'STATE_UNKNOWN',code:'INVALID_DATA_ROOT'};
 try{
   const configFile=path.join(dataRoot,'pc-writer','config.json');
   const c=readFixedReadonlyBytes(configFile,
    {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
   if(!c.ok)throw Error('R54_WRITER_CONFIG_MISSING');
   let config;try{config=JSON.parse(c.bytes.toString('utf8'));}
   catch{throw Error('R54_WRITER_CONFIG_INVALID');}
   if(!configSafe(config))throw Error('R54_D1_CONFIG_UNAPPROVED');
   const checkout=path.resolve(dataRoot,'..','projects','zgmini-earnings-history-pc-release');
   const real=(fileSystem.realpathSync.native??fileSystem.realpathSync)(checkout);
   const module=path.join(real,'scripts','pc-writer','d1.mjs');
   if(!fileSystem.statSync(module).isFile())
    throw Error('R54_APPROVED_D1_CLIENT_MISSING');
   const binary=selectR6GitBinary({exists:fileSystem.existsSync});
   if(!binary)throw Error('R54_GIT_NOT_INSTALLED');
   const git=args=>execFileSync(binary,
    ['--no-optional-locks','-c','core.fsmonitor=false',
     '-c','core.untrackedCache=false','-C',real,...args],
    {encoding:'utf8',timeout:10000,maxBuffer:65536,windowsHide:true,
     env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
     stdio:['ignore','pipe','ignore']}).trim();
   if(git(['rev-parse','HEAD'])!==config.source)
    throw Error('R54_D1_CLIENT_SOURCE_MISMATCH');
   for(const p of ['scripts/pc-writer/d1.mjs',
    'scripts/pc-writer/d1-transient.mjs','scripts/pc-writer/d1-diagnostics.mjs']){
    git(['ls-files','--error-unmatch','--',p]);
    git(['diff','--quiet','HEAD','--',p]);
   }
   const {client,credential}=await import(pathToFileURL(module).href);
   const remote=client(config,()=>credential(real));

 const toDay=day(now),fromDay=day(now-365*86400000);
 const db=new DatabaseSync(path.join(dataRoot,'pc-writer','storage','core.sqlite'),{readOnly:true});
 let local;try{local=db.prepare(SQL).all(fromDay,toDay);}finally{db.close();}
 const rows=[];
 for(let t=Date.parse(fromDay);t<=Date.parse(toDay);t+=7*86400000){const result=await remote.query(config.core,SQL,[day(t),day(Math.min(t+6*86400000,Date.parse(toDay)))]);if(!Array.isArray(result?.results))throw Error('D1_RESULTS_MISSING');rows.push(...result.results);}
 const comparison=compareAnnualRows(local,rows);
 return {...out,status:'PASS',code:'ANNUAL_D1_READ_COMPLETED',fromDay,toDay,...comparison};
 }catch{return {...out,status:'STATE_UNKNOWN',code:'ANNUAL_D1_READ_FAILED'};}
}
