import {createHash} from 'node:crypto';
const digest=b=>createHash('sha256').update(b).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
// readMetadata and download must use authenticated GitHub REST transport.
// extractSingle must enforce bounded decompression and exactly one expected entry.
export function createArtifactAuthority({repositoryId,repository,workflowId,workflowPath,readMetadata,readRun,download,extractSingle,verifySource,now=Date.now}={}){
 return async (artifactId,key)=>{
 try{
 if(!/^[a-f0-9]{64}$/.test(key??'')||!Number.isSafeInteger(artifactId)||artifactId<1||!Number.isSafeInteger(repositoryId)||!Number.isSafeInteger(workflowId))return null;
 const a=await readMetadata(artifactId), w=a?.workflow_run;
 if(a?.id!==artifactId||a.expired!==false||!Number.isFinite(Date.parse(a.expires_at))||Date.parse(a.expires_at)<=now()||w?.repository_id!==repositoryId||w.head_repository_id!==repositoryId||w.head_branch!=='main'||!sha(w.head_sha)||!Number.isSafeInteger(w.id)||!/^sha256:[a-f0-9]{64}$/.test(a.digest)||!Number.isSafeInteger(a.size_in_bytes)||a.size_in_bytes<1||a.size_in_bytes>16777216)return null;
 const run=await readRun(w.id);
 if(run?.id!==w.id||run.workflow_id!==workflowId||run.path!==workflowPath||run.repository?.id!==repositoryId||run.repository?.full_name!==repository||run.head_repository?.id!==repositoryId||run.head_branch!=='main'||run.head_sha!==w.head_sha||run.status!=='completed'||run.conclusion!=='success'||!['push','schedule','workflow_dispatch','workflow_run'].includes(run.event)||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1||a.name!==`shared-ops-comparison-${key}-${run.id}-${run.run_attempt}`)return null;
 if(await verifySource({repository,sha:run.head_sha,workflowPath,runId:run.id,attempt:run.run_attempt})!==true)return null;
 const zip=await download(artifactId);
 if(!Buffer.isBuffer(zip)||zip.length!==a.size_in_bytes||'sha256:'+digest(zip)!==a.digest)return null;
 const bytes=await extractSingle(zip,'comparison-evidence.json',16777216);
 if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>16777216)return null;
 return {authenticated:true,artifactId,expired:false,expiresAt:a.expires_at,bytes,evidenceSha256:digest(bytes)};
 }catch{return null;}
 };
}
