// Fixed approved Writer A scope. No caller-selected paths, shell or B authority.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {inspectWriterInstallPreimage} from './independent-writer/writer-install-preimage-readonly.mjs';
export const writerScope=Object.freeze({scope:'APPROVED_MANIFEST',
 sourceRoot:'projects/zgmini-earnings-history-pc-release',
 manifestPath:'approvals/writer-preimage/us-breadth-r2-backfill-20261127.json',
 manifestSha256:'2091a2efb32ccbf4f9304fc12935bb65196adaa6ac649060c8afa8417fd44d5d',
 files:Object.freeze(['local-cycle.mjs','marketparquet-paid-store.mjs','us-breadth-paid-r2-cycle.mjs','us-breadth-paid-r2-stored.mjs'].map(n=>Object.freeze({path:'scripts/pc-writer/'+n,change:'M'})))});
const ids=['localCycle','paidStore','paidCycle','paidStored'];
const exact=(o,ks)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const sha=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
const optionalSha=(v,n)=>v===null||sha(v,n);
export function validWriterObservation(o){
 return exact(o,['schema','evidenceLevel','scopeSha256','files','source','coreTaskSha256','configSha256','installationAuthorized'])&&
  o.evidenceLevel==='FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS'&&
  o.schema==='ZGMINI_INDEPENDENT_WRITER_PREIMAGE_V1'&&o.scopeSha256===writerScope.manifestSha256&&o.installationAuthorized===false&&
  optionalSha(o.coreTaskSha256,64)&&optionalSha(o.configSha256,64)&&
  exact(o.source,['head','configApprovedSha','checkpointSha','identityConsistent','taskLinked'])&&
  ['head','configApprovedSha','checkpointSha'].every(k=>optionalSha(o.source[k],40))&&
  typeof o.source.identityConsistent==='boolean'&&typeof o.source.taskLinked==='boolean'&&
  Array.isArray(o.files)&&o.files.length===4&&o.files.every((f,i)=>
   exact(f,['id','state','sha256','trackedDirty'])&&f.id===ids[i]&&['PRESENT','ABSENT','UNKNOWN'].includes(f.state)&&
   (f.state==='PRESENT'?sha(f.sha256,64):f.sha256===null)&&[true,false,null].includes(f.trackedDirty));
}
export function projectWriterObservation(raw,taskBytes){
 const hex=(v,n)=>sha(v,n)?v:null;
 const observation={schema:'ZGMINI_INDEPENDENT_WRITER_PREIMAGE_V1',evidenceLevel:'FIXED_CHECKOUT_NOT_LIVE_CORE_PROCESS',scopeSha256:writerScope.manifestSha256,
  files:writerScope.files.map((entry,i)=>{const f=raw?.scopedPreimage?.files?.find(x=>x.path===entry.path);const state=f?.state==='PRESENT'&&hex(f.sha256,64)?'PRESENT':f?.state==='ABSENT'?'ABSENT':'UNKNOWN';return {id:ids[i],state,sha256:state==='PRESENT'?f.sha256:null,trackedDirty:typeof f?.trackedDirty==='boolean'?f.trackedDirty:null};}),
  source:{head:hex(raw?.sourceHead,40),configApprovedSha:hex(raw?.approvedConfigSource,40),checkpointSha:hex(raw?.checkpointSource,40),identityConsistent:raw?.sourceIdentityConsistent===true,taskLinked:raw?.coreTaskSourceLinked===true},
  coreTaskSha256:Buffer.isBuffer(taskBytes)?createHash('sha256').update(taskBytes).digest('hex'):null,
  configSha256:hex(raw?.r6Config?.configSha256,64),installationAuthorized:false};
 return validWriterObservation(observation)?observation:null;
}
export function observeIndependentWriter({inspect=inspectWriterInstallPreimage,queryTask=()=>execFileSync('C:/Windows/System32/schtasks.exe',['/Query','/TN','ZGMINI-PC-Local-Core','/XML'],{windowsHide:true,timeout:15000,maxBuffer:262144,stdio:['ignore','pipe','ignore']})}={}){
 try{
  const task=queryTask();if(!Buffer.isBuffer(task)||task.length<10||task.length>262144)throw Error('TASK_UNVERIFIED');
  const raw=inspect('E:/ZGmini/data',{coreTaskXml:task,approvedPreimageScope:writerScope});
  const observation=projectWriterObservation(raw,task);
  const complete=raw?.status==='PASS'&&raw.operationalWrites===0&&raw.providerCalls===0&&raw.d1Writes===0&&raw.sqliteOpened===false&&observation?.files.every(f=>f.state!=='UNKNOWN');
  return {status:complete?'PASS':'UNKNOWN',code:complete?'WRITER_PREIMAGE_READONLY_OBSERVED':'WRITER_PREIMAGE_OBSERVATION_UNVERIFIED',executionAuthorized:false,...(observation?{observation}:{})};
 }catch{return {status:'UNKNOWN',code:'WRITER_PREIMAGE_OBSERVATION_UNAVAILABLE',executionAuthorized:false};}
}
export function formatWriterReceipt(r){
 if(!exact(r,['schema','requestId','issueNumber','status','code','at','executionAuthorized','observation'])||
  r.schema!=='ZGMINI_INDEPENDENT_CAS_RECEIPT_V1'||r.executionAuthorized!==false||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(r.requestId??'')||
  !Number.isSafeInteger(r.issueNumber)||r.issueNumber<1||!['PASS','UNKNOWN'].includes(r.status)||
  !['WRITER_PREIMAGE_READONLY_OBSERVED','WRITER_PREIMAGE_OBSERVATION_UNVERIFIED'].includes(r.code)||
  typeof r.at!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(r.at)||!Number.isFinite(Date.parse(r.at))||!validWriterObservation(r.observation))return null;
 return '<!-- zgmini-independent-writer:'+r.requestId+' -->\nIndependent Watchdog Writer A result\n```json\n'+JSON.stringify(r,null,2)+'\n```';
}
