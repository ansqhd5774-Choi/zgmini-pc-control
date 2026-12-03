// #1883 fixed local source inventory. No provider, database, scheduler or
// production writes; only aggregate counts and dates may leave the PC.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const validDay=d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'')&&Number.isFinite(Date.parse(d))&&new Date(Date.parse(d)).toISOString().slice(0,10)===d;
const within=(root,p)=>{const r=path.relative(root,p);return !!r&&r!=='..'&&!r.startsWith('..'+path.sep)&&!path.isAbsolute(r);};
const state=(root,p,type)=>{try{const s=fs.lstatSync(p);if(s.isSymbolicLink()||!within(root,fs.realpathSync(p))||(type==='dir'?!s.isDirectory():!s.isFile()))return {state:'UNSAFE'};return {state:'PRESENT',stat:s};}catch(e){return {state:e.code==='ENOENT'?'MISSING':'UNREADABLE'};}};
export function summarizeStockRows(receipt,projection,date){
 if(receipt?.schema!=='ZGMINI_MP_PAID_FILE_V1'||receipt.plan!=='full'||receipt.assetType!=='stock_daily'||receipt.date!==date||projection?.sha256!==receipt.sha256||!Array.isArray(projection.rows)||projection.rows.length!==receipt.rows||receipt.rows<1||receipt.rows>100000)throw Error('STOCK_CONTRACT_INVALID');
 const symbols=new Map();let valid=0,invalid=0;
 for(const r of projection.rows){
  if(typeof r?.symbol==='string'&&r.symbol.trim()&&r.symbol===r.symbol.trim())symbols.set(r.symbol,(symbols.get(r.symbol)??0)+1);
  if(r?.date===date&&typeof r.symbol==='string'&&r.symbol.trim()&&r.symbol===r.symbol.trim()&&Number.isFinite(r.close)&&r.close>0&&Number.isFinite(r.volume)&&r.volume>=0)valid++;else invalid++;
 }
 return {rows:projection.rows.length,uniqueSymbols:symbols.size,duplicateSymbols:[...symbols.values()].filter(n=>n>1).length,validPriceVolumeRows:valid,invalidRows:invalid};
}
export function summarizeArchiveNames(names){
 const seen=new Set(),dup=new Set();let other=0;
 for(const n of names){const m=/^(?:companyfacts\/)?CIK(\d{10})\.json$/.exec(n.replace(/\\/g,'/'));if(!m){other++;continue;}if(seen.has(m[1]))dup.add(m[1]);seen.add(m[1]);}
 return {uniqueCikEntries:seen.size,duplicateCikEntries:dup.size,otherEntries:other};
}
function countDirectory(root,p){
 const st=state(root,p,'dir');if(st.state!=='PRESENT')return {state:st.state};
 try{const names=fs.readdirSync(p,{withFileTypes:true});if(names.length>100000)return {state:'LIMIT_EXCEEDED'};const list=names.filter(e=>e.isFile()&&/^CIK\d{10}\.json$/.test(e.name));return {state:'INVENTORIED',fileCount:list.length};}catch{return {state:'UNREADABLE'};}
}
function stockInventory(root,base){
 const dir=path.join(base,'marketparquet-paid','stock_daily'),d=state(root,dir,'dir');if(d.state!=='PRESENT')return {state:d.state};
 try{
  const entries=fs.readdirSync(dir);if(entries.length>100000)return {state:'LIMIT_EXCEEDED'};
  const dates=entries.map(n=>/^(\d{4}-\d{2}-\d{2})\.parquet\.json$/.exec(n)?.[1]).filter(validDay).sort();
  const date=dates.at(-1);if(!date)return {state:'NO_RECEIPTS',receiptDates:0};
  const prefix=path.join(dir,date+'.parquet'),summary={receiptDates:dates.length,firstDate:dates[0],latestDate:date};
  const read=(p,maxBytes)=>readFixedReadonlyBytes(p,{verifiedRoot:root,minBytes:1,maxBytes});
  const r=read(prefix+'.json',32768),p=read(prefix+'.rows.json',32*1024*1024),raw=read(prefix,64*1024*1024);
  if(!r.ok||!p.ok||!raw.ok)return {state:'RECEIPT_OR_FILE_UNVERIFIED',...summary};
  const receipt=JSON.parse(r.bytes.toString('utf8')),projection=JSON.parse(p.bytes.toString('utf8'));
  if(sha(raw.bytes)!==receipt.sha256||raw.bytes.length!==receipt.bytes||sha(p.bytes)!==receipt.projectionSha256)return {state:'SHA_MISMATCH',...summary};
  return {state:'LATEST_RAW_AND_PROJECTION_SHA_VERIFIED',...summary,...summarizeStockRows(receipt,projection,date)};
 }catch{return {state:'UNREADABLE_OR_INVALID'};}
}
function archiveInventory(root,base,execFile){
 const file=path.join(base,'manual-input','e1-r5','incoming','companyfacts.zip'),before=state(root,file,'file');
 if(before.state!=='PRESENT')return {state:before.state};
 const s=before.stat;if(s.size<1||s.size>16*1024**3)return {state:'LIMIT_EXCEEDED'};
 try{
  const tar=process.platform==='win32'?path.join(process.env.SystemRoot??'C:\\Windows','System32','tar.exe'):'tar';
  const list=String(execFile(tar,['-tf',file],{encoding:'utf8',timeout:45000,maxBuffer:32*1024*1024,windowsHide:true})).split(/\r?\n/).filter(Boolean);
  const after=state(root,file,'file');if(after.state!=='PRESENT'||after.stat.size!==s.size||after.stat.mtimeMs!==s.mtimeMs||after.stat.ino!==s.ino||after.stat.dev!==s.dev)return {state:'CHANGED_DURING_READ'};
  return {state:'ZIP_MEMBER_NAMES_INVENTORIED_NOT_CONTENT_VALIDATED',bytes:s.size,modifiedAt:s.mtime.toISOString(),...summarizeArchiveNames(list)};
 }catch{return {state:'ZIP_LIST_UNVERIFIED'};}
}
export function inspectCompanyUniverseSources(dataRoot,{execFile=execFileSync}={}){
 const common={status:'PASS',code:'COMPANY_UNIVERSE_LOCAL_SOURCE_INVENTORY',scope:'EXISTING_PRIVATE_SOURCE_AVAILABILITY_NOT_FINAL_UNIVERSE_COVERAGE',providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false};
 if(!path.isAbsolute(dataRoot??''))return {...common,status:'STATE_UNKNOWN',code:'COMPANY_UNIVERSE_DATA_ROOT_UNVERIFIED'};
 let root;try{root=fs.realpathSync(dataRoot);if(!fs.statSync(root).isDirectory())throw Error('ROOT');}catch{return {...common,status:'STATE_UNKNOWN',code:'COMPANY_UNIVERSE_DATA_ROOT_UNVERIFIED'};}
 const base=path.join(root,'pc-writer'),dir=state(root,base,'dir');if(dir.state!=='PRESENT')return {...common,status:'STATE_UNKNOWN',code:'COMPANY_UNIVERSE_DATA_ROOT_UNVERIFIED'};
 const incoming=path.join(base,'manual-input','e1-r5','incoming');
 return {...common,stockDaily:stockInventory(root,base),secArchive:archiveInventory(root,base,execFile),secFacts:countDirectory(root,path.join(incoming,'companyfacts')),secSubmissions:countDirectory(root,path.join(incoming,'submissions'))};
}
