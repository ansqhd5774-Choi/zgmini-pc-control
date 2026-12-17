import fs from 'node:fs';import path from 'node:path';import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {inflateRawSync} from 'node:zlib';import {createHash} from 'node:crypto';
const run=promisify(execFile),root=path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217');
const output=path.join(root,'run-log-audit.jsonl');
const done=new Set(fs.existsSync(output)?fs.readFileSync(output,'utf8').trim().split('\n').filter(Boolean).map(l=>{const x=JSON.parse(l);return x.repo+':'+x.id+':'+x.attempt;}):[]);
function texts(bytes){
 let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(bytes.readUInt32LE(i)===0x06054b50){end=i;break;}
 if(end<0)throw Error('ZIP_DIRECTORY_MISSING');
 const count=bytes.readUInt16LE(end+10),out=[];let p=bytes.readUInt32LE(end+16);
 for(let i=0;i<count;i++){
  if(bytes.readUInt32LE(p)!==0x02014b50)throw Error('ZIP_DIRECTORY_INVALID');
  const method=bytes.readUInt16LE(p+10),size=bytes.readUInt32LE(p+20),nameLength=bytes.readUInt16LE(p+28),extra=bytes.readUInt16LE(p+30),comment=bytes.readUInt16LE(p+32),offset=bytes.readUInt32LE(p+42);
  const name=bytes.subarray(p+46,p+46+nameLength).toString('utf8');p+=46+nameLength+extra+comment;
  if(!name.endsWith('.txt')||size>64*1024*1024)continue;
  const start=offset+30+bytes.readUInt16LE(offset+26)+bytes.readUInt16LE(offset+28),data=bytes.subarray(start,start+size);
  const text=method===0?data:method===8?inflateRawSync(data,{maxOutputLength:128*1024*1024}):null;
  if(text)out.push(text.toString('utf8'));
 }return out;
}
const inventory=['zgmini-pc-control','zgmini'].flatMap(repo=>JSON.parse(fs.readFileSync(path.join(root,repo+(fs.existsSync(path.join(root,repo+'-runs.json'))?'-runs.json':'-runs.partial.json'))))).concat(fs.existsSync(path.join(root,'prior-attempts.json'))?JSON.parse(fs.readFileSync(path.join(root,'prior-attempts.json'))):[]);
// Skipped workflows are not automatically failures. Inspect actual failed/cancelled outcomes.
const jobs=inventory.filter(r=>['failure','cancelled','timed_out','startup_failure','action_required','stale'].includes(r.conclusion)&&!done.has(r.repo+':'+r.id+':'+r.attempt));
let index=0,finished=0;
async function collect(r){
 const result={repo:r.repo,id:r.id,attempt:r.attempt,conclusion:r.conclusion,codes:[],errorClasses:[],unresolvedSymbols:[]};
 let collectionStage='ARCHIVE_DOWNLOAD';
 try{
  const {stdout}=await run('gh',['api','--hostname','github.com',`repos/ansqhd5774-Choi/${r.repo}/actions/runs/${r.id}/attempts/${r.attempt}/logs`],{encoding:'buffer',windowsHide:true,maxBuffer:128*1024*1024,timeout:60000});
  result.archiveSha256=createHash('sha256').update(stdout).digest('hex');
  collectionStage='ZIP_DECODE';const logs=texts(stdout);collectionStage='ENUM_EXTRACTION';result.files=logs.length;result.status='READ';const codes=new Set(),classes=new Set(),symbols=new Set();let errorLines=0;
  for(const text of logs){for(const line of text.split('\n')){
   if(/##\[error\]|\b(?:Error|TypeError|ReferenceError|SyntaxError|RangeError):/.test(line))errorLines++;
   for(const m of line.matchAll(/(?:\bError:\s*|\bcode:\s*['"]|\bCODE:\s*|\bcode=)([A-Z][A-Z0-9_]{2,90})/g))codes.add(m[1]);
   for(const m of line.matchAll(/\b(ReferenceError|SyntaxError|TypeError|RangeError|AggregateError|Error):/g))classes.add(m[1]);
   for(const m of line.matchAll(/\bReferenceError:\s*([A-Za-z_$][A-Za-z0-9_$]{0,80}) is not defined/g))symbols.add(m[1]);
  }}result.codes=[...codes];result.errorClasses=[...classes];result.unresolvedSymbols=[...symbols];result.errorLines=errorLines;
 }catch(e){const error=String(e.stderr??e.message??'');result.status=/HTTP (404|410)/.test(error)?'UNAVAILABLE_OR_EXPIRED':/HTTP (401|403)/.test(error)?'ACCESS_UNAVAILABLE':'READ_FAILED';result.collectionStage=collectionStage;result.collectionDiagnostic=/^[A-Z][A-Z0-9_]{2,90}$/.test(e.code??'')?e.code:['ZIP_DIRECTORY_MISSING','ZIP_DIRECTORY_INVALID'].includes(e.message)?e.message:'AUDIT_LOG_READ_UNVERIFIED';}
 fs.appendFileSync(output,JSON.stringify(result)+'\n');finished++;
 fs.writeFileSync(path.join(root,'log-progress.json'),JSON.stringify({total:jobs.length,finished,at:new Date().toISOString()}));
}
await Promise.all(Array.from({length:10},async()=>{while(index<jobs.length)await collect(jobs[index++]);}));
console.log(JSON.stringify({total:jobs.length,finished,output}));
