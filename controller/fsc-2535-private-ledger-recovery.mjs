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
 '8722':Object.freeze({id:'25350000-2535-4e7c-9a51-202612252340',source:'069678a88604b894e1389c36c95a17ff20f35f14',expected:'a3c6dff1c63a34f358491484d07bca987a889c9feefea4e350b0450b41df00ed',execution:'625a45d548eccbe251b9fd0903499c3f407b4de7',finalTime:'2026-12-25T14:41:08.690Z'}),
 '8362':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230009',source:'29642dccc513997958b76c0730225c481cd47ace',expected:'d1f16d266491d3d90aebbb2ef828947d2a7c638c6c46b84c6a3370d4d1170892',execution:'26c1332060e8a19ddcf76ce490870aa93b31141c',finalTime:'2026-12-23T06:30:40.166Z'}),
 '8363':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230010',source:'29642dccc513997958b76c0730225c481cd47ace',expected:'6c96de0cc586a66ec09191d27445806b5322da4b936832d796b526a249738891',execution:'26c1332060e8a19ddcf76ce490870aa93b31141c',finalTime:'2026-12-23T06:30:39.019Z'}),
 '8364':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230011',source:'29642dccc513997958b76c0730225c481cd47ace',expected:'8506b7cf325b1263e0227496948a9ff6cbbf02d620c433ea664b64b8963df510',execution:'26c1332060e8a19ddcf76ce490870aa93b31141c',finalTime:'2026-12-23T06:30:46.291Z'}),
 '8365':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230012',source:'29642dccc513997958b76c0730225c481cd47ace',expected:'5c3ee52ee5bb8db7679d36fa40598d0d51e4f4da7e263be61d48deeaa3a37c4c',execution:'26c1332060e8a19ddcf76ce490870aa93b31141c',finalTime:'2026-12-23T06:30:44.809Z'}),
 '8407':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230018',source:'5e08151076cd6dab1a7ddc3996172812a5752f8b',expected:'8b8da5f7d1ffae139e2cabc62b52e5fcc67c7402d02907c4d324eacefaff16ba',execution:'be5ccab1558034e8665f09c5bf555e6402477132',finalTime:'2026-12-23T08:50:21.586Z'}),
 '8408':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230019',source:'5e08151076cd6dab1a7ddc3996172812a5752f8b',expected:'2ffee898a64905da08262d9239975c055c7b7a09d12ef6ec33d86b9b5fb4859b',execution:'be5ccab1558034e8665f09c5bf555e6402477132',finalTime:'2026-12-23T08:51:48.764Z'}),
 '8410':Object.freeze({id:'25350000-2535-4e7c-9a51-202612230020',source:'5e08151076cd6dab1a7ddc3996172812a5752f8b',expected:'6083d3c87658554c992a183922a83e5c7922e8fbdfb0417a25783646795e0bec',execution:'be5ccab1558034e8665f09c5bf555e6402477132',finalTime:'2026-12-23T08:53:41.625Z'})
});
function fixedTarget(target){if(!Object.hasOwn(targets,target))throw coded('FSC_TARGET');return targets[target];}
export function selectFscRecoveryTarget(request){
 if(request?.operation!=='fsc-2535-private-ledger-recovery')throw coded('FSC_TARGET');
 const lifecycleTargets=['8362','8363','8364','8365','8407','8408','8410'];
 if(Object.hasOwn(request,'fscRecoveryTarget')||lifecycleTargets.some(key=>fixedTarget(key).source===request.sourceSha)){
  const key=request.fscRecoveryTarget;
  if(typeof key!=='string'||!lifecycleTargets.includes(key)||request.sourceSha!==fixedTarget(key).source||request.sourceRepository!=='ansqhd5774-Choi/zgmini'||request.sourceBranch!=='feat/2535-kr-fear-greed-commercial-data-20261222')throw coded('FSC_TARGET');
  return key;
 }
 const target=request.sourceSha===fixedTarget('8722').source?'8722':request.sourceSha===fixedTarget('8667').source?'8667':'legacy';
 if(target==='8722'&&(request.sourceRepository!=='ansqhd5774-Choi/zgmini'||request.sourceBranch!=='feat/2535-kr-fear-greed-commercial-data-20261222'))throw coded('FSC_TARGET');
 if(target==='8667'&&(request.sourceRepository!=='ansqhd5774-Choi/zgmini'||request.sourceBranch!=='feat/2535-konex-sample-20261225'))throw coded('FSC_TARGET');
 return target;
}
const repo='ansqhd5774-Choi/zgmini-private-results';
const coded=code=>Object.assign(Error(code),{code});
const sha=b=>createHash('sha256').update(b).digest('hex');
export function verifyFscReport(bytes, expectedHash, target='legacy'){
 const pin=fixedTarget(target);expectedHash??=pin.expected;if(target!=='legacy'&&expectedHash!==pin.expected)throw coded('FSC_TARGET');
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
export function readVerifiedFscLedger(root,expectedHash,target='legacy'){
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
