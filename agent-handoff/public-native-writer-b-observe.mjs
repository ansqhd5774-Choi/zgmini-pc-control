import {parseNativeWriterBArtifactZip} from './native-writer-b-artifact-zip.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',RID=1442936296,OWNER=327938088,BOT=41898282;
const PATH='.github/workflows/ci-approved-writer-b-once.yml',NAME='ZGMINI CI Native Writer B Receiver Admission';
const exactRepo=r=>r?.id===RID&&r.full_name===REPO&&r.private===false&&r.owner?.id===OWNER&&r.owner?.login==='ansqhd5774-Choi';
const denied=()=>({state:'EVIDENCE_UNVERIFIED',incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0,archiveDigestVerified:false,artifactContentVerified:false,installationVerified:false});
export async function observePublicNativeWriterB({event,env,getWorkflow,getRun,getJobs,getArtifacts,getArtifactZip}={}){
 const r=event?.workflow_run;
 if(event?.action!=='completed'||!exactRepo(event.repository)||!exactRepo(r?.repository)||
  env?.GITHUB_REPOSITORY!==REPO||env.GITHUB_EVENT_NAME!=='workflow_run'||
  env.GITHUB_REF!=='refs/heads/main'||env.ZGMINI_OBSERVER_RUNNER_ENV!=='github-hosted'||
  r.name!==NAME||r.path!==PATH||r.event!=='workflow_dispatch'||r.status!=='completed'||
  r.run_attempt!==1||r.actor?.id!==BOT||r.actor?.login!=='github-actions[bot]'||
  !exactRepo(r.head_repository)||r.head_branch!=='main'||!/^[a-f0-9]{40}$/.test(r.head_sha??'')||
  !Number.isSafeInteger(r.id)||r.id<1||!Number.isSafeInteger(r.workflow_id)||r.workflow_id<1||
  typeof getWorkflow!=='function'||typeof getRun!=='function'||typeof getJobs!=='function'||
  typeof getArtifacts!=='function'||typeof getArtifactZip!=='function')return denied();
 try{
  const w=await getWorkflow(PATH);
  if(w?.id!==r.workflow_id||w.path!==PATH||w.name!==NAME||w.state!=='active')return denied();
  const a=await getRun(r.id,1);
  if(!exactRepo(a?.repository)||!exactRepo(a.head_repository)||a.actor?.id!==BOT||a.actor?.login!=='github-actions[bot]'||a.head_branch!=='main'||
   ['id','workflow_id','path','name','event','status','conclusion','run_attempt','head_sha','head_branch'].some(k=>a[k]!==r[k]))return denied();
  const jobs=await getJobs(r.id,1);
  if(!Array.isArray(jobs)||jobs.length!==1||jobs[0]?.name!=='verify-native-receiver')return denied();
  const job=jobs[0];
  if(!['success','failure','cancelled','skipped'].includes(job.conclusion))return denied();
  const inventory=await getArtifacts(r.id);
  if(!inventory||!Number.isSafeInteger(inventory.total_count)||!Array.isArray(inventory.artifacts)||
   inventory.total_count!==inventory.artifacts.length)return denied();
  if(inventory.total_count===0)return {
   state:job.conclusion==='skipped'?'RECEIVER_JOB_SKIPPED':'RUN_OBSERVED_ARTIFACT_MISSING',
   runId:r.id,attempt:1,jobConclusion:job.conclusion,artifactState:'MISSING',
   archiveDigestVerified:false,artifactContentVerified:false,installationVerified:false,
   incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0
  };
  if(inventory.total_count!==1)return denied();
  const artifact=inventory.artifacts[0],expectedName='zgmini-ci-native-writer-b-'+r.id+'-1';
  if(!Number.isSafeInteger(artifact?.id)||artifact.id<1||artifact.name!==expectedName||
   artifact.expired!==false||!/^sha256:[a-f0-9]{64}$/i.test(artifact.digest??'')||
   !Number.isSafeInteger(artifact.size_in_bytes)||artifact.size_in_bytes<1||artifact.size_in_bytes>1048576||
   typeof artifact.created_at!=='string'||!Number.isFinite(Date.parse(artifact.created_at)))return denied();
  const zipBytes=await getArtifactZip(artifact.id,artifact.size_in_bytes);
  const content=parseNativeWriterBArtifactZip({runId:r.id,zipBytes,expectedSize:artifact.size_in_bytes,expectedDigest:artifact.digest});
  const pairState=content.receipt?.state??content.state;
  const state=content.state==='EVIDENCE_UNVERIFIED'?'ARTIFACT_CONTENT_INCONSISTENT':
   content.state==='DIAGNOSTIC_FIELDS_MISSING'?'ARTIFACT_DIAGNOSTIC_FIELDS_MISSING':
   'ARTIFACT_CONTENT_VERIFIED_DIAGNOSTIC_ONLY';
  return {
   state,runId:r.id,attempt:1,jobConclusion:job.conclusion,
   artifactState:'CONTENT_READ_AND_DIGEST_CHECKED',artifactId:artifact.id,
   artifactName:artifact.name,artifactSizeBytes:artifact.size_in_bytes,
   artifactCreatedAt:artifact.created_at,artifactDigest:artifact.digest,
   archiveDigestVerified:content.archiveDigestVerified===true,
   artifactContentVerified:content.state!=='EVIDENCE_UNVERIFIED',
   receiptState:pairState,receiptReason:content.reason??content.receipt?.reason??null,
   missingFields:content.receipt?.missingFields??[],
   installationVerified:false,incidentAuthorized:false,
   pcOperationalWrites:0,automaticPcRetries:0
  };
 }catch{return denied();}
}
