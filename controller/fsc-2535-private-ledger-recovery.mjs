import path from 'node:path';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
const id='25350000-2535-4e7c-9a51-202612230029';
const source='4effb416ba590078fe46ffcad2935676520e9e97';
const expected='5a7e42be679f216bf48fb6a8e096c5bd6f07626a25e09fa3aa5ca8089d9f36d1';
const targets=Object.freeze({
 legacy:Object.freeze({id,source,expected,execution:'ef1dfeda4177987d36e1fed9f7c8daa856ff37dc',finalTime:'2026-12-23T10:43:00.503Z'}),
 '8667':Object.freeze({id:'25350000-2535-4e7c-9a51-202612251934',source:'27a70094e85590be49e9188e3196a5d23577457e',expected:'10e79271f2191f33cd37d7526f1a9bde4e001ffbe3b39c992beaf130533f9126',execution:'f688bcf688e3af342d73a62f24ea74494fdc5730',finalTime:'2026-12-25T10:35:20.691Z'}),
 '8722':Object.freeze({id:'25350000-2535-4e7c-9a51-202612252340',source:'069678a88604b894e1389c36c95a17ff20f35f14',expected:'a3c6dff1c63a34f358491484d07bca987a889c9feefea4e350b0450b41df00ed',execution:'625a45d548eccbe251b9fd0903499c3f407b4de7',finalTime:'2026-12-25T14:41:08.690Z'})
});
function fixedTarget(target){if(!Object.hasOwn(targets,target))throw coded('FSC_TARGET');return targets[target];}
export function selectFscRecoveryTarget(request){
 if(request?.operation!=='fsc-2535-private-ledger-recovery')throw coded('FSC_TARGET');
 const target=request.sourceSha===fixedTarget('8722').source?'8722':request.sourceSha===fixedTarget('8667').source?'8667':'legacy';
 if(target==='8722'&&(request.sourceRepository!=='ansqhd5774-Choi/zgmini'||request.sourceBranch!=='feat/2535-kr-fear-greed-commercial-data-20261222'))throw coded('FSC_TARGET');
 if(target==='8667'&&(request.sourceRepository!=='ansqhd5774-Choi/zgmini'||request.sourceBranch!=='feat/2535-konex-sample-20261225'))throw coded('FSC_TARGET');
 return target;
}
const repo='ansqhd5774-Choi/zgmini-private-results';
const coded=code=>Object.assign(Error(code),{code});
const sha=b=>createHash('sha256').update(b).digest('hex');
export function verifyFscReport(bytes, expectedHash=expected, target='legacy'){
 const pin=fixedTarget(target);if(target!=='legacy'&&expectedHash!==pin.expected)throw coded('FSC_TARGET');
 let report;
 try{({report}=JSON.parse(bytes.toString('utf8')));}catch{throw coded('FSC_LEDGER_MISMATCH');}
 if(report?.requestId!==pin.id||report.operation!=='fsc-2535-isolated-probe'||report.requestedSourceSha!==pin.source||report.actualExecutionSha!==pin.execution||report.status!=='PASS'||report.operationalWrites!==0||report.d1Writes!==0||report.result?.publicationAllowed!==false)throw coded('FSC_LEDGER_MISMATCH');
 const finalTime=pin.finalTime;
 const elapsed=Date.parse(finalTime)-Date.parse(report.startedAt);
 if(!Number.isSafeInteger(elapsed)||elapsed<0||elapsed>240000)throw coded('FSC_LEDGER_MISMATCH');
 const candidates=[report,{...report,finishedAt:finalTime,durationMs:elapsed}];
 const verified=candidates.find(x=>sha(JSON.stringify(x))===expectedHash);
 if(!verified)throw coded('FSC_LEDGER_MISMATCH');
 return Buffer.from(JSON.stringify(verified));
}
export function readVerifiedFscLedger(root,expectedHash=expected,target='legacy'){
 const pin=fixedTarget(target);
 const ledger=path.join(root,'ledger');
 try{if(!path.isAbsolute(root)||fs.lstatSync(ledger).isSymbolicLink()||path.relative(ledger,fs.realpathSync.native(ledger))!=='')throw coded('FSC_LEDGER_PATH');}catch{throw coded('FSC_LEDGER_PATH');}
 const read=readFixedReadonlyBytes(path.join(ledger,pin.id+'.json'),{verifiedRoot:ledger,maxBytes:1024*1024});
 if(!read.ok)throw coded('FSC_LEDGER_READ');
 return verifyFscReport(read.bytes,expectedHash,target);
}
export async function recoverFscLedger({root,api,target='legacy',expectedHash=fixedTarget(target).expected}){
 const pin=fixedTarget(target);
 const bytes=readVerifiedFscLedger(root,expectedHash,target);
 const destination=await api('repos/'+repo);
 if(destination?.id!==1483026037||destination.owner?.id!==327938088||destination.full_name!==repo||destination.private!==true||destination.visibility!=='private'||destination.permissions?.push!==true)throw coded('FSC_DESTINATION');
 const relative='fsc-recovery/'+pin.id+'/'+expectedHash+'.json';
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

export function createFscDeliveryApi(run=execFileSync,target='legacy'){
 const pin=fixedTarget(target);
 const base='repos/'+repo;
 const artifact=base+'/contents/fsc-recovery/'+pin.id+'/'+pin.expected+'.json';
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

export function readVerifiedFsc8667(root){return readVerifiedFscLedger(root,targets['8667'].expected,'8667');}

export function readVerifiedFsc8722(root){return readVerifiedFscLedger(root,targets['8722'].expected,'8722');}
