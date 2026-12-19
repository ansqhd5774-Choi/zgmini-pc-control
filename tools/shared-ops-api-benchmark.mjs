import assert from 'node:assert/strict';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
import {createOfficialResultLocator as optimized} from './shared-ops-official-result-locator.mjs';
// Select existing official receipts; never use request order as execution order.
import {createHash} from 'node:crypto';
import {projectOfficialInstallationResult,projectOfficialPostcheckResult} from './shared-ops-official-results.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',owner=327938088;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const time=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const request=x=>/^pc-update-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(x??'');
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
function baseline({reader,onDiagnostic=()=>{}}={}){
 if(typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('OFFICIAL_LOCATOR_POLICY');
 return async ({repository,snapshot,now,maxAgeMs}={})=>{
  if(repository!==repo||!sha(snapshot?.[repo])||!time(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  const get=(path,params)=>reader.get(repo,path,params);
  // Bounded complete pagination; any truncation or duplicate fails closed.
  async function pages(path,params={}){
   const all=[],seen=new Set();
   for(let page=1;page<=10;page++){
    const {data,link}=await get(path,{...params,per_page:100,page});
    if(!Array.isArray(data)||data.length>100)throw Error('PAGE_SHAPE');
    for(const item of data){if(!Number.isSafeInteger(item.id)||seen.has(item.id))throw Error('PAGE_ID');seen.add(item.id);all.push(item);}
    if(!/rel="next"/.test(link??'')){if(data.length===100&&!link)throw Error('PAGE_AMBIGUOUS');return all;}
   }
   throw Error('PAGE_LIMIT');
  }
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
   const classify=(i,code)=>{onDiagnostic({stage,issueNumber:i.number,code});unresolved.push({number:i.number,upper:Date.parse(i.updated_at??'')});};
   for(const i of issues.filter(i=>!i.pull_request&&i.title==='pc-controller-update')){
    issueNumber=i.number;stage='maintenance-request';
    let q;try{q=JSON.parse(i.body);}catch{classify(i,'REQUEST_JSON');continue;}
    if(i.user?.id!==owner||i.state!=='closed'||q.schema!=='ZGMINI_PC_MAINTENANCE_REQUEST_V1'||q.operation!=='controller-update'||q.controlRepository!==repo||!request(q.requestId)||!sha(q.targetControllerSha)){classify(i,'REQUEST_CONTRACT');continue;}
    stage='maintenance-comments';
    const comments=await pages('issues/'+i.number+'/comments');
    const marker='<!-- zgmini-pc-maintenance-result:'+q.requestId+' -->';
    const receipts=comments.filter(c=>c.body?.startsWith(marker+'\n'));
    if(receipts.length!==1||receipts[0].user?.id!==owner||!time(receipts[0].created_at)){classify(i,'RECEIPT_CONTRACT');continue;}
    const c=receipts[0],at=Date.parse(c.created_at);
    if(at>Date.parse(now))return reject('FUTURE_RECEIPT');
    const path='results/maintenance-'+q.requestId+'.json';
    stage='maintenance-blob';
    const evidence=await read(path),v=evidence.record;
    const lines=c.body.split(/\r?\n/);
    const uploads=comments.filter(u=>u.body?.startsWith('<!-- zgmini-pc-maintenance-upload:'+q.requestId+' -->\n'));
    const uploadVerified=lines.includes('REPORT_UPLOAD: VERIFIED')||(lines.includes('REPORT_UPLOAD: REPORT_UPLOAD_PENDING')&&uploads.length===1&&uploads[0].user?.id===owner&&time(uploads[0].created_at)&&Date.parse(uploads[0].created_at)>=at&&Date.parse(uploads[0].created_at)<=Date.parse(now)&&['REPORT_UPLOAD_VERIFIED','RESULT_JSON: '+path,'RESULT_TXT: '+path.replace(/\.json$/,'.txt')].every(line=>uploads[0].body.split(/\r?\n/).includes(line)));
    if(!uploadVerified){classify(i,'UPLOAD_NOT_VERIFIED');continue;}
    if(v.requestId!==q.requestId||v.targetControllerSha!==q.targetControllerSha||!['STATUS: '+v.status,'CODE: '+v.code,'ACTUAL_CONTROLLER_SHA: '+(v.actualControllerSha===null?'UNVERIFIED':v.actualControllerSha),'RESULT_JSON: '+path].every(line=>c.body.split(/\r?\n/).includes(line))){classify(i,'RECEIPT_BLOB_MISMATCH');continue;}
    installs.push({q,evidence,at,observedAt:new Date(at).toISOString()});
   }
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
   if(p.user?.id!==owner||p.state!=='closed'||pq.schema!=='ZGMINI_PC_JOB_V1'||pq.requestId!==q.requestId+'-postcheck'||pq.operation!=='core-status')return ref;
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

const token=process.env.GITHUB_TOKEN;
const cache=new Map(), counts={baseline:{},optimized:{}};
let mode='baseline';
const reader=createRepositoryReader({token,repositories:[{name:repo,private:false,id:1442936296}],fetchImpl:async(url,options)=>{
 const path=new URL(url).pathname;
 const kind=path.includes('/contents/')?'files':path.endsWith('/comments')?'comments':'lists';
 counts[mode][kind]=(counts[mode][kind]??0)+1;
 if(options.method!=='GET')throw Error('READ_ONLY');
 if(!cache.has(url)){
  if(mode==='optimized')throw Error('REPLAY_MISS');
  const res=await fetch(url.endsWith('/'+repo+'/')?url.slice(0,-1):url,options);
  cache.set(url,{body:await res.text(),status:res.status,headers:[...res.headers]});
 }
 const x=cache.get(url);return new Response(x.body,{status:x.status,headers:x.headers});
}});
const snapshot=await reader.repositorySnapshot();
counts.baseline={};
const args={repository:repo,snapshot,now:new Date().toISOString(),maxAgeMs:300000};
const a=await baseline({reader})(args);
mode='optimized';
const b=await optimized({reader})(args);
assert.ok(a&&b&&a.postcheckPath);
assert.deepEqual(a,b);
const total=x=>Object.values(x).reduce((a,b)=>a+b,0);
console.log('BENCHMARK '+JSON.stringify({snapshot,now:args.now,counts,before:total(counts.baseline),after:total(counts.optimized),result:b}));
