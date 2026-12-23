import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
const id='25350000-2535-4e7c-9a51-202612230017';
const source='5e08151076cd6dab1a7ddc3996172812a5752f8b';
const expected='0281e483c7827382299167298d0b29b48e1bbc352c8ced1b8d37f3ffd7111f2d';
const repo='ansqhd5774-Choi/zgmini-private-results';
const coded=code=>Object.assign(Error(code),{code});
const sha=b=>createHash('sha256').update(b).digest('hex');
export function verifyFscReport(bytes, expectedHash=expected){
 let report;
 try{({report}=JSON.parse(bytes.toString('utf8')));}catch{throw coded('FSC_LEDGER_MISMATCH');}
 if(report?.requestId!==id||report.operation!=='fsc-2535-isolated-probe'||report.requestedSourceSha!==source||report.actualExecutionSha!=='be5ccab1558034e8665f09c5bf555e6402477132'||report.status!=='PASS'||report.operationalWrites!==0||report.d1Writes!==0||report.result?.publicationAllowed!==false)throw coded('FSC_LEDGER_MISMATCH');
 const finalTime='2026-12-23T08:48:28.845Z';
 const elapsed=Date.parse(finalTime)-Date.parse(report.startedAt);
 if(!Number.isSafeInteger(elapsed)||elapsed<0||elapsed>240000)throw coded('FSC_LEDGER_MISMATCH');
 const candidates=[report,{...report,finishedAt:finalTime,durationMs:elapsed}];
 const verified=candidates.find(x=>sha(JSON.stringify(x))===expectedHash);
 if(!verified)throw coded('FSC_LEDGER_MISMATCH');
 return Buffer.from(JSON.stringify(verified));
}
export function readVerifiedFscLedger(root,expectedHash=expected){
 const ledger=path.join(root,'ledger');
 try{if(!path.isAbsolute(root)||fs.lstatSync(ledger).isSymbolicLink()||path.relative(ledger,fs.realpathSync.native(ledger))!=='')throw coded('FSC_LEDGER_PATH');}catch{throw coded('FSC_LEDGER_PATH');}
 const read=readFixedReadonlyBytes(path.join(ledger,id+'.json'),{verifiedRoot:ledger,maxBytes:1024*1024});
 if(!read.ok)throw coded('FSC_LEDGER_READ');
 return verifyFscReport(read.bytes,expectedHash);
}
export async function recoverFscLedger({root,api,expectedHash=expected}){
 const bytes=readVerifiedFscLedger(root,expectedHash);
 const destination=await api('repos/'+repo);
 if(destination?.id!==1483026037||destination.owner?.id!==327938088||destination.full_name!==repo||destination.private!==true||destination.visibility!=='private'||destination.permissions?.push!==true)throw coded('FSC_DESTINATION');
 const relative='fsc-recovery/'+id+'/'+expectedHash+'.json';
 const endpoint='repos/'+repo+'/contents/'+relative;
 const blobSha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 const matches=x=>x?.type==='file'&&x.sha===blobSha&&x.size===bytes.length;
 let prior;
 try{prior=await api(endpoint)}catch(e){if(e.status!==404)throw e}
 if(prior&&!matches(prior))throw coded('FSC_REMOTE_CONFLICT');
 if(!prior)await api(endpoint,{method:'PUT',body:{message:'chore: recover fixed FSC evidence',content:bytes.toString('base64')}});
 if(!matches(await api(endpoint)))throw coded('FSC_READBACK');
 return {status:'DELIVERED',repository:repo,path:relative,sha256:expectedHash,blobSha,bytes:bytes.length,operationalWrites:0,providerCalls:0,d1Writes:0};
}

export function createFscDeliveryApi(run=execFileSync){
 const base='repos/'+repo;
 const artifact=base+'/contents/fsc-recovery/'+id+'/'+expected+'.json';
 return async (endpoint,options={})=>{
  const method=options.method??'GET';
  if((endpoint!==base&&endpoint!==artifact)||!['GET','PUT'].includes(method)||method==='PUT'&&(endpoint!==artifact||Object.hasOwn(options.body??{},'sha')))throw coded('FSC_ENDPOINT');
  const args=['api',endpoint,...(method==='PUT'?['--method','PUT','--input','-']:['-H','Accept: application/vnd.github.object+json'])];
  let raw;
  try{raw=run('C:/Program Files/GitHub CLI/gh.exe',args,{encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:20000,maxBuffer:2*1024*1024,...(method==='PUT'?{input:JSON.stringify(options.body)}:{})});}
  catch(e){if(/\(HTTP 404\)/.test(String(e.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});const stderr=String(e.stderr??'');
   if(/HTTP 401|not logged|authentication|gh auth login/i.test(stderr))throw coded('FSC_DELIVERY_AUTH');
   if(/HTTP 403/i.test(stderr))throw coded('FSC_DELIVERY_PERMISSION');
   if(e.code==='ENOENT')throw coded('FSC_DELIVERY_EXECUTABLE');
   throw coded('FSC_DELIVERY_PENDING');}
  try{return JSON.parse(raw);}catch{throw coded('FSC_DELIVERY_JSON');}
 };
}
