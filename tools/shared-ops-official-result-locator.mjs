// Select existing official receipts; never use request order as execution order.
import {createHash} from 'node:crypto';
import {renderBoundedReport} from '../controller/report-upload-verified.mjs';
import {projectOfficialInstallationResult,projectOfficialPostcheckResult} from './shared-ops-official-results.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner=327938088;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const request=x=>/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x??'');
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
  // Bounded complete pagination; any truncation or duplicate fails closed.
export async function readOfficialPages(get,path,params={}){
   const all=[],seen=new Set();
   for(let page=1;page<=10;page++){
    const {data,link}=await get(path,{...params,per_page:100,page});
    if(!Array.isArray(data)||data.length>100)throw Error('PAGE_SHAPE');
    for(const item of data){if(!Number.isSafeInteger(item.id)||seen.has(item.id))throw Error('PAGE_ID');seen.add(item.id);all.push(item);}
    if(!/rel="next"/.test(link??'')){if(data.length===100&&!link)throw Error('PAGE_AMBIGUOUS');return all;}
   }
   throw Error('PAGE_LIMIT');
  }

export function createOfficialResultLocator({reader,onDiagnostic=()=>{}}={}){
 if(typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('OFFICIAL_LOCATOR_POLICY');
 return async ({repository,snapshot,now,maxAgeMs,queueDiagnostic=false}={})=>{
  if(repository!==repo||!sha(snapshot?.[repo])||!time(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  const get=(path,params)=>reader.get(repo,path,params);
  const pages=(path,params)=>readOfficialPages(get,path,params);
  async function read(path){
   const f=await reader.snapshotFile(snapshot,repo,path);
   if(f.revision!==snapshot[repo]||!Buffer.isBuffer(f.bytes)||hash('sha1',Buffer.concat([Buffer.from('blob '+f.bytes.length+'\0'),f.bytes]))!==f.blobSha)throw Error('BLOB');
   return {record:JSON.parse(f.bytes.toString('utf8')),evidenceSha256:hash('sha256',f.bytes)};
  }
  let stage='maintenance-pages',issueNumber=null;
  const reject=code=>{onDiagnostic({stage,issueNumber,code});return null;};
  try{
   // Enumerate the official maintenance queue, independent of live-state TTL.
   const issues=await pages('issues',{state:'all',labels:'pc-maintenance',sort:'updated',direction:'desc'});
   const installs=[],unresolved=[];
   const classify=(i,code)=>{onDiagnostic({stage,issueNumber:i.number,code});unresolved.push({number:i.number,upper:Date.parse(i.updated_at??''),code});};
   const upper=i=>Date.parse(i.updated_at??'');
   const ordered=issues.filter(i=>!i.pull_request&&i.title==='pc-controller-update').sort((a,b)=>(Number.isFinite(upper(b))?upper(b):Infinity)-(Number.isFinite(upper(a))?upper(a):Infinity));
   let latest=-Infinity;
   for(const i of ordered){
    if(!queueDiagnostic&&Number.isFinite(upper(i))&&upper(i)<latest)continue;
    issueNumber=i.number;stage='maintenance-request';
    let q;try{q=JSON.parse(i.body);}catch{classify(i,'REQUEST_JSON');continue;}
    if(i.user?.id!==owner||!['open','closed'].includes(i.state)||q.schema!=='ZGMINI_PC_MAINTENANCE_REQUEST_V1'||q.operation!=='controller-update'||q.controlRepository!==repo||!request(q.requestId)||!sha(q.targetControllerSha)){classify(i,'REQUEST_CONTRACT');continue;}
    stage='maintenance-comments';
    const comments=await pages('issues/'+i.number+'/comments');
    const marker='<!-- zgmini-pc-maintenance-result:'+q.requestId+' -->';
    const receipts=comments.filter(c=>c.body?.startsWith(marker+'\n'));
    if(receipts.length!==1||receipts[0].user?.id!==owner||!time(receipts[0].created_at)){classify(i,'RECEIPT_CONTRACT');continue;}
    const c=receipts[0],at=Date.parse(c.created_at);
    if(at>Date.parse(now))return reject('FUTURE_RECEIPT');
    const path='results/maintenance-'+q.requestId+'.json';
    stage='maintenance-blob';
    let evidence;try{evidence=await read(path);}catch(e){if(!queueDiagnostic)throw e;classify(i,'RECEIPT_BLOB_UNAVAILABLE');continue;}const v=evidence.record;
    const lines=c.body.split(/\r?\n/);
    const uploads=comments.filter(u=>u.body?.startsWith('<!-- zgmini-pc-maintenance-upload:'+q.requestId+' -->\n'));
    const uploadVerified=lines.includes('REPORT_UPLOAD: VERIFIED')||(lines.includes('REPORT_UPLOAD: REPORT_UPLOAD_PENDING')&&uploads.length===1&&uploads[0].user?.id===owner&&time(uploads[0].created_at)&&Date.parse(uploads[0].created_at)>=at&&Date.parse(uploads[0].created_at)<=Date.parse(now)&&['REPORT_UPLOAD_VERIFIED','RESULT_JSON: '+path,'RESULT_TXT: '+path.replace(/\.json$/,'.txt')].every(line=>uploads[0].body.split(/\r?\n/).includes(line)));
    if(!uploadVerified){classify(i,'UPLOAD_NOT_VERIFIED');continue;}
    if(v.requestId!==q.requestId||v.targetControllerSha!==q.targetControllerSha||!['STATUS: '+v.status,'CODE: '+v.code,'ACTUAL_CONTROLLER_SHA: '+(v.actualControllerSha===null?'UNVERIFIED':v.actualControllerSha),'RESULT_JSON: '+path].every(line=>c.body.split(/\r?\n/).includes(line))){classify(i,'RECEIPT_BLOB_MISMATCH');continue;}
    if(Number.isFinite(upper(i))&&at>upper(i))return reject('RECEIPT_AFTER_ISSUE_BOUND');
    installs.push({q,evidence,at,observedAt:new Date(at).toISOString(),issueNumber:i.number});
    latest=Math.max(latest,at);
   }
   if(queueDiagnostic)return {scope:'CONTROLLER_OFFICIAL_QUEUE_DIAGNOSTIC',publicationAllowed:false,complete:true,revision:snapshot[repo],candidateCount:ordered.length,receipts:installs.map(x=>({issueNumber:x.issueNumber,requestId:x.q.requestId,targetSha:x.q.targetControllerSha,status:x.evidence.record.status,evidenceSha256:x.evidence.evidenceSha256})),unresolved:unresolved.map(x=>({issueNumber:x.number,code:x.code}))};
   installs.sort((a,b)=>b.at-a.at);
   if(!installs.length||installs[0].at===installs[1]?.at)return null;
   if(unresolved.some(u=>!Number.isFinite(u.upper)||u.upper>=installs[0].at))return reject('UNRESOLVED_LATEST_BOUND');
   const {q,evidence,observedAt}=installs[0];
   if(!projectOfficialInstallationResult({...evidence,observedAt,authenticated:true,publicationAllowed:true})[15])return null;
   const ref={requestId:q.requestId,observedAt,revision:snapshot[repo],authenticated:true,publicationAllowed:true,latestVerified:true};
   const postIssues=await pages('issues',{state:'all',labels:'pc-job',since:new Date(installs[0].at-86400000).toISOString(),sort:'updated',direction:'desc'});
   const posts=postIssues.filter(i=>!i.pull_request&&i.title==='PC Update '+q.requestId+' postcheck');
   if(posts.length!==1)return ref;
   const p=posts[0],pq=JSON.parse(p.body);
   if(p.user?.id!==owner||!['open','closed'].includes(p.state)||pq.schema!=='ZGMINI_PC_JOB_V1'||pq.requestId!==q.requestId+'-postcheck'||pq.operation!=='core-status')return ref;
   const candidates=[];
   for(const c of await pages('issues/'+p.number+'/comments')){
    const m=/^<!-- zgmini-pc-result:([1-9][0-9]*):([1-9][0-9]*):([1-9][0-9]*) -->/.exec(c.body??'');
    if(!m)continue;
    if(c.user?.id!==41898282)return ref;
    const path='results/'+m.slice(1).join('-').replace(/-([0-9]+)$/,'-seat-$1')+'.json';
    const post=await read(path);
    if(post.record.requestId!==pq.requestId||post.record.jobId!=='run-'+m[1]+'-'+m[2]+'-seat-'+m[3])return ref;
    if(post.record.reused===true)continue;
    candidates.push({path,post});
   }
   if(candidates.length!==1)return ref;
   const {path,post}=candidates[0];
   if(projectOfficialPostcheckResult({...post,installation:evidence.record,authenticated:true,publicationAllowed:true})[16]&&Date.parse(post.record.finishedAt)<=Date.parse(now)){
    ref.postcheckPath=path;ref.postcheckLatestVerified=true;
   }
   return ref;
  }catch(e){return reject(typeof e?.message==='string'&&/^[A-Z_0-9]+$/.test(e.message)?e.message:'UNEXPECTED_ERROR');}
 };
}


 // Fixed public Independent Core contract: owner receipts and pinned JSON/TXT.
 // Optional additional origin authority can only reject an otherwise valid result.
export function createOfficialCoreResultLocator({reader,verifyOrigin}={}){
 if(typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function'||(verifyOrigin!==undefined&&typeof verifyOrigin!=='function'))throw Error('CORE_LOCATOR_POLICY');
 const core='ansqhd5774-Choi/zgmini';
 const iso=x=>time(x)&&new Date(x).toISOString()===x;
 return async ({snapshot,now,maxAgeMs,evidenceMode='LIVE'}={})=>{
  if(!sha(snapshot?.[repo])||!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  if(!['LIVE','HISTORICAL'].includes(evidenceMode))return null;
  const end=Date.parse(now),cut=evidenceMode==='HISTORICAL'?-Infinity:end-maxAgeMs;
  const get=(path,params)=>reader.get(repo,path,params);
  try{
   const issues=await readOfficialPages(get,'issues',{state:'all',labels:'pc-independent',...(evidenceMode==='LIVE'?{since:new Date(cut-1000).toISOString()}:{}),sort:'updated',direction:'desc'});
   const candidates=[];
   for(const i of issues){
    if(i.pull_request||i.title!=='pc-independent-job')continue;
    let q;try{q=JSON.parse(i.body);}catch{return null;}
    if(q.operation!=='core-status')continue;
    if(i.user?.id!==owner||q.schema!=='ZGMINI_PC_JOB_V1'||q.sourceRepository!==core||q.sourceBranch!=='main'||!sha(q.sourceSha)||!/^pc-[a-z0-9-]{5,77}$/.test(q.requestId)||!Number.isSafeInteger(i.number)||i.number<1||!time(i.created_at)||!time(i.updated_at))return null;
    const comments=await readOfficialPages(get,'issues/'+i.number+'/comments');
    const receipt=comments.filter(c=>c.body?.startsWith('<!-- zgmini-independent-job:'+i.number+' -->\n'));
    const diag=comments.filter(c=>c.body?.startsWith('<!-- zgmini-independent-diagnostic-v1:'+i.number+' -->\n'));
    if(receipt.length!==1||diag.length!==1)return null;
    const [r]=receipt,[d]=diag;
    if(r.user?.id!==owner||d.user?.id!==owner||!time(r.created_at)||!time(d.created_at)||r.updated_at!==r.created_at||d.updated_at!==d.created_at)return null;
    const lines=r.body.split('\n'),dl=d.body.split('\n');
    const ev=lines.filter(x=>x.startsWith('OPERATION_EVIDENCE: ')),delivery=lines.filter(x=>x.startsWith('OPERATION_EVIDENCE_DELIVERY: '));
    if(ev.length!==delivery.length||ev.length>1)return null;
    let envelope=null,digest=null;
    if(ev.length){
    const raw=ev[0].slice('OPERATION_EVIDENCE: '.length),transfer=JSON.parse(delivery[0].slice('OPERATION_EVIDENCE_DELIVERY: '.length));
    envelope=JSON.parse(raw);digest=hash('sha256',Buffer.from(raw));
    if(transfer.status!=='DELIVERED'||transfer.kind!=='INLINE'||transfer.sha256!==digest||envelope.returnContract?.schema!=='ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1'||envelope.returnContract.status!=='COMPLETE')return null;
    }
    const historical=JSON.parse(dl[3]).historical,at=Date.parse(historical?.finishedAt);
    if(historical?.operation!=='core-status'||!iso(historical.finishedAt)||at<Date.parse(i.created_at)||at>Date.parse(r.created_at)+999||at>Date.parse(d.created_at)+999||at>end)return null;
    if(at<cut)continue;
    const seat=historical.seat,jobId='run-90'+i.number+'-1-seat-'+seat;
    if(!Number.isInteger(seat)||seat<1||seat>6||historical.jobId!==jobId||historical.status!=='PASS'||(envelope&&envelope.value?.status!=='PASS'))return null;
    const execution=lines.find(x=>x.startsWith('executionRoute=INDEPENDENT_WATCHDOG; issue='+i.number+';'));
    const actual=execution?.match(/; actualExecutionSha=([a-f0-9]{40})$/)?.[1];
    if(!actual||!lines.includes('Independent Controller A — PASS'))return null;
    const path='results/90'+i.number+'-1-seat-'+seat+'.json';
    if(!dl.includes('https://github.com/'+repo+'/blob/main/'+path))return null;
    const f=await reader.snapshotFile(snapshot,repo,path);
    if(f.revision!==snapshot[repo]||!Buffer.isBuffer(f.bytes)||hash('sha1',Buffer.concat([Buffer.from('blob '+f.bytes.length+'\0'),f.bytes]))!==f.blobSha)return null;
    const record=JSON.parse(f.bytes.toString('utf8')),native=record.nativeCore,original=envelope?.value?.core?.nativeCore;
    const txtPath=path.replace(/\.json$/,'.txt');
    if(!dl.includes('https://github.com/'+repo+'/blob/main/'+txtPath))return null;
    const t=await reader.snapshotFile(snapshot,repo,txtPath);
    if(t.revision!==snapshot[repo]||!Buffer.isBuffer(t.bytes)||hash('sha1',Buffer.concat([Buffer.from('blob '+t.bytes.length+'\0'),t.bytes]))!==t.blobSha)return null;
    const rendered=renderBoundedReport(record,32768);
    if(!f.bytes.equals(Buffer.from(rendered.json))||!t.bytes.equals(Buffer.from(rendered.txt)))return null;
    if(record.schema!=='ZGMINI_PC_RESULT_V1'||record.executionRoute!=='INDEPENDENT_WATCHDOG'||record.operation!=='core-status'||record.status!=='PASS'||record.requestId!==q.requestId||record.jobId!==jobId||record.seat!==seat||record.sourceRepository!==core||record.sourceBranch!==q.sourceBranch||record.requestedSourceSha!==q.sourceSha||record.actualExecutionSha!==actual||record.reportTransfer?.status!=='NATIVE_SUMMARY'||record.reportTransfer.code!=='FIXED_NATIVE_PROJECTION'||!native||JSON.stringify(native)!==JSON.stringify(historical.nativeCore))return null;
    if(native.status!=='PASS'||native.mode!=='NATIVE'||native.code!=='NATIVE_CORE_OBSERVED'||native.operationalWrites!==0||native.providerCalls!==0||native.d1Writes!==0||native.sqliteOpened!==false||native.selected?.status!=='VERIFIED'||!sha(native.selected.sourceSha)||!/^[a-f0-9]{64}$/.test(native.selected.manifestSha256??''))return null;
    if(envelope&&(!original||original.status!==native.status||original.mode!==native.mode||original.code!==native.code||original.operationalWrites!==0||original.providerCalls!==0||original.d1Writes!==0||original.sqliteOpened!==false||original.selected?.status!==native.selected.status||original.selected.sourceSha!==native.selected.sourceSha||original.selected.manifestSha256!==native.selected.manifestSha256||['status','verified','sourceSha','manifestSha256','taskOriginVerified'].some(k=>original.active?.[k]!==native.active?.[k])))return null;
    const evidenceSha256=hash('sha256',f.bytes);
    candidates.push({at,issueNumber:i.number,requestId:q.requestId,jobId,actualExecutionSha:actual,requestBodySha256:hash('sha256',i.body),technicalEvidenceSha256:digest,evidenceSha256,record:{...record,result:{core:{nativeCore:native}}},observedAt:historical.finishedAt});
   }
   candidates.sort((a,b)=>b.at-a.at);
   if(!candidates.length||candidates[0].at===candidates[1]?.at)return null;
   const x=candidates[0];
   if(verifyOrigin&&await verifyOrigin({issueNumber:x.issueNumber,requestId:x.requestId,jobId:x.jobId,actualExecutionSha:x.actualExecutionSha,requestBodySha256:x.requestBodySha256,technicalEvidenceSha256:x.technicalEvidenceSha256,evidenceSha256:x.evidenceSha256,observedAt:x.observedAt,revision:snapshot[repo]})!==true)return null;
   return {repository:core,record:x.record,evidenceSha256:x.evidenceSha256,observedAt:x.observedAt,authenticated:true,publicationAllowed:true,...(evidenceMode==='HISTORICAL'?{historicalOnly:true}:{})};
  }catch{return null;}
 };
}


// Select a single latest Writer lane execution proof from the official, bounded
// GitHub queue. This is READ ONLY: a completed install or preimage alone is
// never promoted into live execution evidence.
export function createOfficialWriterExecutionLocator({reader,component}={}){
 if(!['WriterA','WriterB'].includes(component)||typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('WRITER_LOCATOR_POLICY');
 const a=component==='WriterA',label=a?'pc-job':'pc-writer-b-install',title=a?'pc-job':'pc-writer-source-install';
 const iso=x=>time(x)&&new Date(x).toISOString()===x;
 const hash64=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
 const id=x=>typeof x==='string'&&/^[a-z0-9-]{8,96}$/.test(x);
 return async ({repository,snapshot,now,maxAgeMs,evidenceMode='LIVE'}={})=>{
  if(repository!==repo||!sha(snapshot?.[repo])||!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  if(!['LIVE','HISTORICAL'].includes(evidenceMode))return null;
  const end=Date.parse(now),cut=evidenceMode==='HISTORICAL'?-Infinity:end-maxAgeMs;
  try{
   const get=(path,params)=>reader.get(repo,path,params);
   const issues=await readOfficialPages(get,'issues',{state:'all',labels:label,...(evidenceMode==='LIVE'?{since:new Date(cut-60000).toISOString()}:{}),sort:'updated',direction:'desc'});
   const candidates=[],unresolved=[];
   for(const i of issues){
    if(i.pull_request||i.title!==title)continue;
    const upper=Date.parse(i.updated_at);
    if(Number.isFinite(upper)&&upper<cut)continue;
    const reject=()=>unresolved.push(upper);
    if(!Number.isSafeInteger(i.number)||i.number<1||i.user?.id!==owner||
       !['open','closed'].includes(i.state)||!time(i.created_at)||!time(i.updated_at)||
       !Array.isArray(i.labels)||!i.labels.some(v=>v.name===label)||
       (!a&&!i.labels.some(v=>v.name==='pc-independent'))){reject();continue;}
    let q;
    try{q=JSON.parse(i.body);}catch{reject();continue;}
    // Unrelated pc-job operations are not unresolved Writer A executions.
    if(a&&q?.operation!=='writer-install-preimage-readonly')continue;
    if(!id(q?.requestId)||(a?(q.schema!=='ZGMINI_PC_JOB_V1'||q.operation!=='writer-install-preimage-readonly'||
       q.sourceRepository!=='ansqhd5774-Choi/zgmini'||q.sourceBranch!=='main'||!sha(q.sourceSha)||!hash64(q.preimageManifestSha256)):
       (q.schema!=='ZGMINI_PC_WRITER_INDEPENDENT_B_REQUEST_V1'||q.operation!=='pc-writer-source-install'||
       q.controlRepository!==repo||!hash64(q.effectSha256)))){reject();continue;}
    const comments=await readOfficialPages(get,'issues/'+i.number+'/comments');
    const marker='<!-- zgmini-pc-maintenance-result:'+q.requestId+' -->';
    const receipts=comments.filter(c=>typeof c.body==='string'&&
       (a?/^<!-- zgmini-pc-result:[1-9][0-9]*:[1-9][0-9]*:[1-6] -->\r?\n/.test(c.body):
         c.body.startsWith(marker+'\n')));
    if(receipts.length!==1){reject();continue;}
    const c=receipts[0],m=a?/^<!-- zgmini-pc-result:([1-9][0-9]*):([1-9][0-9]*):([1-6]) -->\r?\n/.exec(c.body):null;
    const path=a&&m?'results/'+m[1]+'-'+m[2]+'-seat-'+m[3]+'.json':'results/maintenance-'+q.requestId+'.json';
    if(!Number.isSafeInteger(c.id)||c.id<1||c.user?.id!==(a?41898282:owner)||
       !time(c.created_at)||(c.updated_at!==undefined&&c.updated_at!==c.created_at)||
       Date.parse(c.created_at)>end||Date.parse(c.created_at)<Date.parse(i.created_at)||
       !/^results\/[a-zA-Z0-9._-]+\.json$/.test(path)){reject();continue;}
    let f,v;
    try{
     f=await reader.snapshotFile(snapshot,repo,path);
     if(f.revision!==snapshot[repo]||!Buffer.isBuffer(f.bytes)||f.bytes.length>1048576||
        hash('sha1',Buffer.concat([Buffer.from('blob '+f.bytes.length+'\0'),f.bytes]))!==f.blobSha)throw Error('BLOB');
     v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(f.bytes));
    }catch{reject();continue;}
    const lines=c.body.split(/\r?\n/),at=a?v.result?.observedAt:v.writerExecutionIdentity?.observedAt;
    if(!iso(at)||Date.parse(at)>end||Date.parse(at)<cut||
       Date.parse(at)<Date.parse(i.created_at)-60000||Date.parse(at)>Date.parse(c.created_at)+60000||
       v.requestId!==q.requestId){reject();continue;}
    if(a){
     if(v.schema!=='ZGMINI_PC_RESULT_V1'||v.status!=='PASS'||v.reused===true||
        v.jobId!=='run-'+m[1]+'-'+m[2]+'-seat-'+m[3]||
        v.operation!==q.operation||v.sourceRepository!==q.sourceRepository||v.sourceBranch!==q.sourceBranch||
        v.requestedSourceSha!==q.sourceSha||!sha(v.actualExecutionSha)||v.controlSourceSha!==v.actualExecutionSha||
        v.operationalWrites!==0||v.result?.runtimeSourceVerified!==true||
        !c.body.includes('https://github.com/'+repo+'/blob/main/'+path)||
        !c.body.includes('https://github.com/'+repo+'/blob/main/'+path.replace(/\.json$/,'.txt'))){reject();continue;}
    }else{
     const x=v.writerExecutionIdentity;
     if(v.schema!=='ZGMINI_PC_MAINTENANCE_RESULT_V1'||v.status!=='SUCCEEDED'||v.reused===true||
        !['WRITER_B_INSTALLED_VERIFIED','WRITER_NATIVE_CORE_REGISTERED'].includes(v.writerStatus)||
        v.automaticRetryAllowed!==false||!hash64(v.writerEffectSha256)||
        v.writerEffectSha256!==q.effectSha256||!hash64(v.writerManifestSha256)||!sha(v.writerSourceSha)||
        x?.schema!=='ZGMINI_WRITER_EXECUTION_IDENTITY_V1'||x.requestId!==q.requestId||
        x.effectSha256!==q.effectSha256||x.lane!=='WriterB'||x.executionVerified!==true||
        x.executionRepository!==repo||x.executionRoute!=='INDEPENDENT_MAINTENANCE_RECEIVER'||
        !sha(x.executionSha)||!hash64(x.installedManifestSha256)||!hash64(x.evidenceSha256)||
        !lines.includes('STATUS: SUCCEEDED')||!lines.includes('REPORT_UPLOAD: VERIFIED')||
        !lines.includes('WRITER_EFFECT_SHA256: '+q.effectSha256)||
        !lines.includes('WRITER_MANIFEST_SHA256: '+v.writerManifestSha256)||
        !lines.includes('WRITER_EXECUTION_IDENTITY: '+JSON.stringify(x))||
        !lines.includes('RESULT_JSON: '+path)){reject();continue;}
     const {evidenceSha256,...proof}=x;
     if(hash('sha256',Buffer.from(JSON.stringify(proof)))!==evidenceSha256){reject();continue;}
    }
    candidates.push({at:Date.parse(at),upper,ref:{component,repository:repo,revision:snapshot[repo],
     issueNumber:i.number,commentId:c.id,requestId:q.requestId,path,
     observedAt:at,evidenceSha256:hash('sha256',f.bytes),
     latestVerified:true,authenticated:true,publicationAllowed:true}});
   }
   candidates.sort((x,y)=>y.at-x.at);
   if(!candidates.length||candidates.length>1&&candidates[0].at===candidates[1].at)return null;
   // Do not claim a latest result when newer unresolved issues could supersede it.
   if(unresolved.some(x=>!Number.isFinite(x)||x>=candidates[0].at))return null;
   return evidenceMode==='HISTORICAL'?{...candidates[0].ref,historicalOnly:true}:candidates[0].ref;
  }catch{return null;}
 };
}
