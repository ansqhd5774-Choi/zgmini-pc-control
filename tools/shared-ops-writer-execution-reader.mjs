// Read-only Writer execution lane evidence at a fixed public Main commit.
// The protected locator establishes latest-result completeness and publication authority;
// this reader independently verifies owner, comment, Git blob and execution bindings.
import {createHash} from 'node:crypto';
const repository='ansqhd5774-Choi/zgmini-pc-control',ownerId=327938088;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const iso=x=>typeof x==='string'&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const digest=(b,a='sha256')=>createHash(a).update(b).digest('hex');
const blob=b=>digest(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]),'sha1');
const validPath=p=>typeof p==='string'&&/^results\/[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/.test(p);
const requestId=x=>typeof x==='string'&&/^[a-z0-9-]{8,96}$/.test(x);
// This function never performs a job, installation, replay or mutation.
export function createOfficialWriterExecutionReader({reader,locate,component}={}){
 if(!['WriterA','WriterB'].includes(component)||typeof locate!=='function'||typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('WRITER_LANE_POLICY');
 return async function read({snapshot,now,maxAgeMs}={}){
  try{
   if(!sha(snapshot?.[repository])||!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
   const ref=await locate({component,repository,snapshot,now,maxAgeMs,get:(path,params)=>reader.get(repository,path,params)});
   if(ref?.latestVerified!==true||ref.authenticated!==true||ref.publicationAllowed!==true||ref.component!==component||
      ref.repository!==repository||ref.revision!==snapshot[repository]||!Number.isSafeInteger(ref.issueNumber)||ref.issueNumber<1||
      !Number.isSafeInteger(ref.commentId)||ref.commentId<1||!validPath(ref.path)||!requestId(ref.requestId)||
      !hash(ref.evidenceSha256)||!iso(ref.observedAt)||Date.parse(ref.observedAt)>Date.parse(now)||
      Date.parse(now)-Date.parse(ref.observedAt)>maxAgeMs)return null;
   const [issue,comment,file]=await Promise.all([
    reader.get(repository,'issues/'+ref.issueNumber),
    reader.get(repository,'issues/comments/'+ref.commentId),
    reader.snapshotFile(snapshot,repository,ref.path)
   ]);
   const q=issue?.data,c=comment?.data,f=file;
   if(q?.number!==ref.issueNumber||q.pull_request||q.user?.id!==ownerId||q.user?.login!=='ansqhd5774-Choi'||
      !Array.isArray(q.labels)||!q.labels.some(l=>l.name==='pc-independent')||
      c?.id!==ref.commentId||c.user?.id!==ownerId||c.user?.login!=='ansqhd5774-Choi'||
      c.issue_url!=='https://api.github.com/repos/'+repository+'/issues/'+ref.issueNumber||
      !Number.isFinite(Date.parse(c.created_at))||Date.parse(c.created_at)<Date.parse(ref.observedAt)||Date.parse(c.created_at)>Date.parse(now)||
      typeof c.body!=='string'||Buffer.byteLength(c.body)>65536||
      f?.revision!==snapshot[repository]||!Buffer.isBuffer(f.bytes)||blob(f.bytes)!==f.blobSha||
      digest(f.bytes)!==ref.evidenceSha256)return null;
   const result=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(f.bytes));
   const request=JSON.parse(q.body);
   if(request?.requestId!==ref.requestId)return null;
   let executionSha,observedAt;
   if(component==='WriterA'){
    if(q.title!=='pc-independent-job'||result.schema!=='ZGMINI_PC_RESULT_V1'||result.status!=='PASS'||
       result.reused===true||result.requestId!==ref.requestId||!sha(result.actualExecutionSha)||
       result.controlSourceSha!==result.actualExecutionSha||result.operationalWrites!==0||
       result.result?.runtimeSourceVerified!==true||!hash(result.result?.installedManifestSha256)||!iso(result.result?.observedAt))return null;
    executionSha=result.actualExecutionSha;observedAt=result.result.observedAt;
    // Explicit original reporter binding, not a historical summary.
    if(!c.body.split(/\r?\n/).includes('RESULT_JSON: '+ref.path)||
       !c.body.split(/\r?\n/).includes('ACTUAL_EXECUTION_SHA: '+executionSha))return null;
   }else{
    const i=result.writerExecutionIdentity;
    if(q.title!=='pc-writer-source-install'||result.schema!=='ZGMINI_PC_MAINTENANCE_RESULT_V1'||
       result.status!=='SUCCEEDED'||result.writerStatus!=='WRITER_B_INSTALLED_VERIFIED'||
       result.requestId!==ref.requestId||result.reused===true||result.automaticRetryAllowed!==false||
       request.effectSha256!==result.writerEffectSha256||!hash(result.writerEffectSha256)||
       !hash(result.writerManifestSha256)||!sha(result.writerSourceSha)||
       i?.schema!=='ZGMINI_WRITER_EXECUTION_IDENTITY_V1'||i.requestId!==result.requestId||
       i.effectSha256!==result.writerEffectSha256||i.lane!=='WriterB'||i.executionRepository!==repository||
       i.executionRoute!=='INDEPENDENT_MAINTENANCE_RECEIVER'||i.executionVerified!==true||
       !sha(i.executionSha)||!hash(i.installedManifestSha256)||!iso(i.observedAt)||!hash(i.evidenceSha256))return null;
    const {evidenceSha256,...proof}=i;
    if(i.installedManifestSha256===result.writerManifestSha256&&result.writerSourceSha===i.executionSha){/* Distinct bindings are permitted, never inferred. */}
    if(digest(Buffer.from(JSON.stringify(proof)))!==evidenceSha256)return null;
    executionSha=i.executionSha;observedAt=i.observedAt;
    const lines=c.body.split(/\r?\n/);
    if(lines[0]!=='<!-- zgmini-pc-maintenance-result:'+ref.requestId+' -->'||
       !lines.includes('REQUEST_ID: '+ref.requestId)||!lines.includes('STATUS: SUCCEEDED')||
       !lines.includes('WRITER_EFFECT_SHA256: '+result.writerEffectSha256)||
       !lines.includes('WRITER_MANIFEST_SHA256: '+result.writerManifestSha256)||
       !lines.includes('WRITER_SOURCE_SHA: '+result.writerSourceSha)||
       !lines.includes('WRITER_EXECUTION_IDENTITY: '+JSON.stringify(i))||
       !lines.includes('RESULT_JSON: '+ref.path))return null;
   }
   if(observedAt!==ref.observedAt||Date.parse(observedAt)>Date.parse(now)||
      Date.parse(now)-Date.parse(observedAt)>maxAgeMs)return null;
   return {component,repository,scope:'LANE_EXECUTION',lane:component,
    executionVerified:true,executionSha,observedAt,evidenceSha256:ref.evidenceSha256,
    authenticated:true,publicationAllowed:true};
  }catch{return null;}
 };
}
