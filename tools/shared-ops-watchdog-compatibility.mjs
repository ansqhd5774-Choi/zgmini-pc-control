import {createHash} from 'node:crypto';
const repo='ansqhd5774-Choi/zgmini-pc-control',workflow='.github/workflows/pc-independent-cas-refresh-preflight.yml';
const owner=u=>u?.id===327938088&&u.login==='ansqhd5774-Choi';
const hex=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const time=v=>Date.parse(v);
export function authenticateWatchdogObservation({issue,comment,run,jobs,now,maxAgeMs}={}){
 try{
 const q=JSON.parse(issue.body),marker='<!-- independent-cas-refresh-preflight:'+q.requestId+' -->';
 if(!owner(issue.user)||issue.title!=='pc-independent-cas-refresh-preimage'||issue.pull_request||!issue.labels?.some(x=>x.name==='pc-maintenance')||q.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1'||q.operation!=='independent-cas-read-only-observation'||! /^[a-f0-9-]{36}$/.test(q.requestId)||issue.body!==JSON.stringify(q))return null;
 if(comment.user?.id!==41898282||comment.user?.login!=='github-actions[bot]'||comment.issue_url!=='https://api.github.com/repos/'+repo+'/issues/'+issue.number||comment.created_at!==comment.updated_at||!comment.body.startsWith(marker+'\n'))return null;
 if(run.repository?.id!==1442936296||run.head_repository?.id!==1442936296||!owner(run.actor)||!owner(run.triggering_actor)||run.event!=='issues'||run.run_attempt!==1||run.head_branch!=='main'||run.path!==workflow||run.status!=='completed'||run.conclusion!=='success'||! /^[a-f0-9]{40}$/.test(run.head_sha))return null;
 const reads=jobs.filter(j=>j.name==='refresh-preimage-readonly'),deliveries=jobs.filter(j=>j.name==='deliver-readonly-receipt');
 if(reads.length!==1||deliveries.length!==1||![...reads,...deliveries].every(j=>j.run_id===run.id&&j.conclusion==='success'))return null;
 const steps=reads[0].steps.filter(s=>s.name==='Observe installed Controller, Writer A, Lease and transition markers without mutation'&&s.conclusion==='success');
 if(steps.length!==1)return null;
 const at=time(steps[0].started_at),end=time(steps[0].completed_at),posted=time(comment.created_at),n=time(now);
 if(![at,end,posted,n,time(issue.created_at),time(run.created_at),time(run.updated_at),time(deliveries[0].started_at),time(deliveries[0].completed_at)].every(Number.isFinite)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||time(issue.created_at)>time(run.created_at)||time(run.created_at)>at||at>end||end>posted||posted>n||posted>time(run.updated_at)||posted<time(deliveries[0].started_at)||posted>time(deliveries[0].completed_at)||n-at>maxAgeMs)return null;
 const lines=comment.body.split('\n');const v=JSON.parse(lines.slice(3).join('\n')),w=v.watchdogRuntime;
 if(v.schema!=='ZGMINI_INDEPENDENT_CAS_READ_ONLY_OBSERVATION_V1'||!['COMPLETE','INCOMPLETE'].includes(v.status)||v.requestId!==q.requestId||v.issueNumber!==issue.number||v.runId!==String(run.id)||v.sourceSha!==run.head_sha||v.runnerName!==reads[0].runner_name||! /^zgmini-pc-0[1-6]$/.test(v.runnerName)||v.observationOnly!==true||v.executionAuthorized!==false||v.installationAuthorized!==false)return null;
 if(w?.evidenceScope!=='FIXED_EXECUTABLE_PROBE_NOT_IN_PROCESS'||!['COMPATIBLE','INCOMPATIBLE'].includes(w.status)||w.registerHooksAvailable!==(w.status==='COMPATIBLE')||! /^v[0-9]+\.[0-9]+\.[0-9]+$/.test(w.nodeVersion)||w.ownerVerified!==true||w.installedBytesVerified!==true||!hex(w.installedWatchdogSha256)||w.installedWatchdogSha256!==v.files?.watchdog?.sha256)return null;
 return {authenticated:true,publicationAllowed:true,latestVerified:true,observedAt:new Date(at).toISOString(),evidenceSha256:createHash('sha256').update(comment.body).digest('hex'),records:{controller:{state:'UNKNOWN'},maintenance:{state:'UNKNOWN'},'writer-a':{state:'UNKNOWN'},'writer-b':{state:'UNKNOWN'},core:{state:'UNKNOWN'},'watchdog-fixed-executable':{state:w.status}}};
 }catch{return null;}
}
