// #1883: local SEC CompanyFacts archive audit; no extraction or network.
// File-index approach from zgmini/scripts/pc-writer/sec-dera-zip-r1.mjs.
// Bound reads/decompression, validate CIK/CRC and return counts only.
import fs from 'node:fs';
import path from 'node:path';
import {inflateRawSync,crc32} from 'node:zlib';
const MAX_ENTRY=64*1024*1024,MAX_DIRECTORY=32*1024*1024;
const fields=Object.freeze({
 revenue:['RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','SalesRevenueNet','Revenue','InterestAndDividendIncomeOperating'],
 netIncome:['NetIncomeLoss','ProfitLoss'],operatingIncome:['OperatingIncomeLoss','ProfitLossFromOperatingActivities'],
 assets:['Assets'],liabilities:['Liabilities'],equity:['StockholdersEquity','Equity'],
 cash:['CashAndCashEquivalentsAtCarryingValue','CashAndCashEquivalents'],
 operatingCashFlow:['NetCashProvidedByUsedInOperatingActivities','CashFlowsFromUsedInOperatingActivities'],
 eps:['EarningsPerShareBasic','BasicEarningsLossPerShare'],shares:['EntityCommonStockSharesOutstanding','CommonStockSharesOutstanding','NumberOfSharesOutstanding']
});
const fieldNames=Object.keys(fields);
const fail=code=>{throw Error(code)};
const read=(fd,n,offset,size)=>{
 if(!Number.isSafeInteger(n)||n<0||n>MAX_ENTRY||!Number.isSafeInteger(offset)||offset<0||offset+n>size)fail('ZIP_READ_RANGE');
 const b=Buffer.alloc(n);let pos=0;while(pos<n){const got=fs.readSync(fd,b,pos,n-pos,offset+pos);if(!got)fail('ZIP_SHORT_READ');pos+=got;}return b;
};
const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(Date.parse(s)).toISOString().slice(0,10)===s;
const same=(a,b)=>a.isFile()&&b.isFile()&&a.size===b.size&&a.mtimeMs===b.mtimeMs&&a.ino===b.ino&&a.dev===b.dev;
function indexArchive(fd,size){
 const n=Math.min(size,65557);if(n<22)fail('ZIP_TOO_SMALL');
 const t=read(fd,n,size-n,size);let e=-1;
 for(let i=n-22;i>=0;i--)if(t.readUInt32LE(i)===0x06054b50&&i+22+t.readUInt16LE(i+20)===n){e=i;break;}
 if(e<0)fail('ZIP_EOCD_MISSING');
 const count=t.readUInt16LE(e+10),len=t.readUInt32LE(e+12),off=t.readUInt32LE(e+16);
 if(t.readUInt16LE(e+4)!==0||t.readUInt16LE(e+6)!==0||t.readUInt16LE(e+8)!==count||!count||count===65535||len>MAX_DIRECTORY||off+len!==size-n+e)fail('ZIP_INDEX_UNSUPPORTED');
 const dir=read(fd,len,off,size),seen=new Set(),entries=[];let at=0,other=0;
 for(let i=0;i<count;i++){
  if(at+46>len||dir.readUInt32LE(at)!==0x02014b50)fail('ZIP_CENTRAL_INVALID');
  const flags=dir.readUInt16LE(at+8),method=dir.readUInt16LE(at+10),crc=dir.readUInt32LE(at+16),packed=dir.readUInt32LE(at+20),unpacked=dir.readUInt32LE(at+24);
  const nl=dir.readUInt16LE(at+28),xl=dir.readUInt16LE(at+30),cl=dir.readUInt16LE(at+32),offset=dir.readUInt32LE(at+42),end=at+46+nl+xl+cl;
  if(end>len||!nl||dir.readUInt16LE(at+34)!==0||offset>=off)fail('ZIP_CENTRAL_RANGE');
  const name=dir.subarray(at+46,at+46+nl).toString('utf8');at=end;
  const m=/^(?:companyfacts\/)?CIK(\d{10})\.json$/.exec(name);
  if(!m){other++;continue;}
  if(seen.has(m[1]))fail('ZIP_DUPLICATE_CIK');seen.add(m[1]);
  entries.push({name,cik:m[1],flags,method,crc,packed,unpacked,offset});
 }
 if(at!==len)fail('ZIP_CENTRAL_TRAILING');
 entries.sort((a,b)=>a.offset-b.offset);
 return {entries,other,off};
}
function readDocument(fd,size,entry,boundary){
 const e=entry;
 if(e.packed>MAX_ENTRY||e.unpacked>MAX_ENTRY||!e.unpacked||(e.flags&~0x080e)!==0||![0,8].includes(e.method))fail('ENTRY_UNSUPPORTED_OR_LIMIT');
 const h=read(fd,30,e.offset,size);
 if(h.readUInt32LE(0)!==0x04034b50||h.readUInt16LE(6)!==e.flags||h.readUInt16LE(8)!==e.method)fail('ENTRY_HEADER_MISMATCH');
 const nl=h.readUInt16LE(26),xl=h.readUInt16LE(28),start=e.offset+30+nl+xl;
 if(!nl||start+e.packed>boundary||read(fd,nl,e.offset+30,size).toString('utf8')!==e.name)fail('ENTRY_RANGE_OR_NAME');
 const packed=read(fd,e.packed,start,size);
 const raw=e.method===0?packed:inflateRawSync(packed,{maxOutputLength:e.unpacked});
 if(raw.length!==e.unpacked||crc32(raw)!==e.crc)fail('ENTRY_CRC_OR_LENGTH');
 const doc=JSON.parse(raw.toString('utf8'));
 if(!/^\d{1,10}$/.test(String(doc?.cik))||String(doc.cik).padStart(10,'0')!==e.cik||!doc.facts||typeof doc.facts!=='object'||Array.isArray(doc.facts))fail('ENTRY_CIK_OR_FACTS_INVALID');
 return doc;
}
export function observeCompanyFacts(doc,asOf,cutoff){
 const result={};
 for(const [key,tags] of Object.entries(fields)){
  let historical=false,recentPeriod=false;
  for(const ns of ['us-gaap','ifrs-full','dei'])for(const tag of tags){
   const units=doc.facts?.[ns]?.[tag]?.units;if(!units||typeof units!=='object')continue;
   for(const [unit,rows] of Object.entries(units)){
    const validUnit=key==='shares'?unit==='shares':key==='eps'?/^[A-Z]{3}\/shares$/.test(unit):/^[A-Z]{3}$/.test(unit);
    if(!validUnit||!Array.isArray(rows))continue;
    for(const row of rows){
     if(typeof row?.val!=='number'||!Number.isFinite(row.val)||!day(row.end)||!day(row.filed)||row.end>row.filed||row.filed>asOf)continue;
     historical=true;if(row.end>=cutoff)recentPeriod=true;
     if(recentPeriod)break;
    }
   }
  }
  result[key]={historical,recentPeriod};
 }
 return result;
}
// Use the observation date in US Eastern time (SEC filing calendar).
function easternDay(now){const d=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));const f=Object.fromEntries(d.map(x=>[x.type,x.value]));return f.year+'-'+f.month+'-'+f.day;}
export function inspectSecArchiveCoverage(dataRoot,{now=Date.now,maxMs=300000}={}){
 const base={scope:'ALL_ARCHIVE_CIK_NOT_LISTED_STOCK_UNIVERSE',providerCalls:0,operationalWrites:0,d1Writes:0};
 let fd;
 try{
  if(!path.isAbsolute(dataRoot??'')||!Number.isSafeInteger(maxMs)||maxMs<1||maxMs>300000)fail('ROOT_OR_BUDGET_INVALID');
  const root=fs.realpathSync(dataRoot),file=path.join(root,'pc-writer','manual-input','e1-r5','incoming','companyfacts.zip');
  const initial=fs.lstatSync(file),real=fs.realpathSync(file),rel=path.relative(root,real);
  if(!initial.isFile()||initial.isSymbolicLink()||!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel)||initial.size>16*1024**3)fail('ARCHIVE_UNSAFE');
  fd=fs.openSync(file,process.platform==='win32'?'r':fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0));
  const opened=fs.fstatSync(fd);if(!same(initial,opened))fail('ARCHIVE_CHANGED');
  const start=now(),asOf=easternDay(start),cutoff=new Date(Date.parse(asOf)-365*86400000).toISOString().slice(0,10);
  const idx=indexArchive(fd,opened.size),counts=Object.fromEntries(fieldNames.map(k=>[k,{historical:0,recentPeriod:0}]));
  let processed=0,valid=0,invalid=0;
  for(let i=0;i<idx.entries.length;i++){
   if(now()-start>=maxMs)break;
   let observations;
   try{observations=observeCompanyFacts(readDocument(fd,opened.size,idx.entries[i],idx.entries[i+1]?.offset??idx.off),asOf,cutoff);}
   catch{invalid++;processed++;continue;}
   for(const k of fieldNames){if(observations[k].historical)counts[k].historical++;if(observations[k].recentPeriod)counts[k].recentPeriod++;}
   valid++;processed++;
  }
  if(!same(opened,fs.fstatSync(fd))||!same(opened,fs.lstatSync(file)))fail('ARCHIVE_CHANGED');
  const complete=processed===idx.entries.length;
  return {...base,status:complete&&invalid===0?'PASS':'PARTIAL',code:complete?'SEC_ARCHIVE_CIK_SCAN_FINISHED':'SEC_ARCHIVE_CIK_SCAN_TIME_BOUNDED',asOf,cutoff,archiveCiks:idx.entries.length,otherEntries:idx.other,processed,validDocuments:valid,invalidDocuments:invalid,remaining:idx.entries.length-processed,fields:counts,complete};
 }catch{return {...base,status:'STATE_UNKNOWN',code:'SEC_ARCHIVE_CIK_SCAN_UNVERIFIED'};}
 finally{if(fd!==undefined)try{fs.closeSync(fd)}catch{}}
}
