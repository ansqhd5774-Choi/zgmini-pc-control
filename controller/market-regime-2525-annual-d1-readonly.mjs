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
const weights={rates:10,credit:10,liquidity:10,fundFlows:8,breadth:8,dollarFx:5,inflation:8,employment:7,growth:8,consumption:7,earnings:13,commodities:6};
const ids=Object.keys(weights);
const validSnapshotDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const score=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100;
const str=s=>typeof s==='string'&&s.trim()?s:null;
const q=(a,p)=>{const k=(a.length-1)*p,i=Math.floor(k);return a[i]+(a[Math.ceil(k)]-a[i])*(k-i)};
function inspectSnapshots(rows){
 const points=[],rejected={},coverage=Object.fromEntries(ids.map(id=>[id,0]));
 const reject=k=>rejected[k]=(rejected[k]??0)+1;
 for(const row of rows){
  let b;try{b=JSON.parse(row.body)}catch{reject('JSON');continue}
  const date=row.snapshot_key,at=Date.parse(b.updatedAt);
  if(!validSnapshotDay(date)||b.asOfDate!==date||b.status!=='SUCCESS'||!Number.isFinite(at)||!Number.isSafeInteger(row.stored_at)||at>row.stored_at||new Date(at).toISOString().slice(0,10)!==date){reject('SNAPSHOT_TIME');continue}
  const domains={};
  for(const id of ids){
   const matches=(Array.isArray(b.domains)?b.domains:[]).filter(d=>d?.id===id);
   const d=matches[0];if(matches.length!==1||d.status!=='READY'||!score(d.score))continue;
   coverage[id]++;
   domains[id]={score:d.score,asOfDate:validSnapshotDay(d.asOfDate)?d.asOfDate:null,source:str(d.source),method:str(d.methodologyVersion??d.modelVersion),calculatedAt:str(d.lastCalculationEvent?.calculatedAt),releaseDate:validSnapshotDay(d.releaseDate)?d.releaseDate:null};
  }
  const complete=ids.every(id=>domains[id]);
  const p={date,calculatedAt:b.updatedAt,storedAt:row.stored_at,domains,complete,overall:score(b.overall?.score)?b.overall.score:null};
  if(complete&&b.overall?.status==='READY'){
   const sum=ids.reduce((s,id)=>s+weights[id]*domains[id].score,0);
   if(p.overall!==null&&Math.abs(sum/100-p.overall)<1e-6){
    const a=ids.map(id=>domains[id].score).sort((a,b)=>a-b);
    p.leading=ids.slice(0,6).reduce((s,id)=>s+weights[id]*domains[id].score,0)/51;
    p.lagging=ids.slice(6).reduce((s,id)=>s+weights[id]*domains[id].score,0)/49;
    p.spread=p.leading-p.lagging;p.q1=q(a,.25);p.q3=q(a,.75);
   }else reject('OVERALL_MISMATCH');
  }
  points.push(p);
 }
 return {rows:rows.length,coverage,rejected,points,completePoints:points.filter(p=>Number.isFinite(p.leading)).length,releaseDateCoverage:Object.fromEntries(ids.map(id=>[id,points.filter(p=>p.domains[id]?.releaseDate).length])),timeMeaning:'STORED_EVALUATION_SNAPSHOT_NOT_PROVIDER_PIT',operationalWrites:0,providerCalls:0};
}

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
 const eligible=r=>inspectSnapshots(r).points.filter(p=>Number.isFinite(p.leading));
 const localEligible=eligible(local),d1Eligible=eligible(rows);
 const response=await fetch('https://zgmini.kr/api/market-score',{method:'GET',redirect:'error',headers:{accept:'application/json','cache-control':'no-cache'},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('API_HTTP_FAILURE');
 const body=await response.json();
 if(body.status!=='SUCCESS'||!Array.isArray(body.marketRegime?.points))throw Error('API_CONTRACT_INVALID');
 const api=new Map(body.marketRegime.points.filter(p=>p.date>=fromDay&&p.date<=toDay).map(p=>[p.date,p]));
 const d1=new Map(d1Eligible.map(p=>[p.date,p]));
 const apiMismatch=[...api].filter(([date,p])=>d1.has(date)&&['leading','lagging','q1','q3'].some(k=>!Number.isFinite(p[k])||Math.abs(p[k]-d1.get(date)[k])>1e-6)).map(([date])=>date);
 const apiComparison={apiCount:api.size,localEligibleDates:localEligible.map(p=>p.date),d1EligibleDates:[...d1.keys()],apiOnly:[...api.keys()].filter(d=>!d1.has(d)),d1EligibleNotInApi:[...d1.keys()].filter(d=>!api.has(d)),apiMismatch};
 return {...out,status:'PASS',code:'ANNUAL_D1_READ_COMPLETED',fromDay,toDay,...comparison,apiComparison};
 }catch{return {...out,status:'STATE_UNKNOWN',code:'ANNUAL_D1_READ_FAILED'};}
}
