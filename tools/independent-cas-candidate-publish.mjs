import fs from 'node:fs';import{execFileSync}from'node:child_process';import{evaluateMainCandidate,resolveMainCommitPullRequestAssociation,resolveMergedMainPullRequest}from'./independent-cas-candidate.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',API=process.env.GITHUB_API_URL??'https://api.github.com',TOKEN=process.env.GITHUB_TOKEN,ISSUE=4751;
const fail=c=>{throw Object.assign(Error(c),{code:c});},read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
async function api(p,m='GET',body){const r=await fetch(API+'/repos/'+REPO+'/'+p,{method:m,headers:{authorization:'Bearer '+TOKEN,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28',...(body?{'content-type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});if(!r.ok)fail('GITHUB_API_'+r.status);return r.status===204?null:r.json();}
async function main(){
 if(!TOKEN||process.env.GITHUB_REPOSITORY!==REPO||process.env.GITHUB_EVENT_NAME!=='workflow_run'||process.env.GITHUB_EVENT_ACTION!=='completed'||process.env.GITHUB_REF!=='refs/heads/main')fail('PUBLISH_ENV_DENIED');
 const e=read(process.env.GITHUB_EVENT_PATH),w=e.workflow_run;
 if(e.repository?.id!==1442936296||e.repository?.owner?.id!==327938088||e.repository?.private!==false||w?.event!=='push'||w?.head_branch!=='main'||w?.head_repository?.id!==1442936296||w?.repository?.id!==1442936296||w?.status!=='completed'||w?.conclusion!=='success'||!/^[a-f0-9]{40}$/.test(w?.head_sha??''))fail('PUBLISH_EVENT_DENIED');
 if(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()!==w.head_sha)fail('CHECKOUT_SHA_MISMATCH');
 const associations=await api('commits/'+w.head_sha+'/pulls?per_page=100');
 const association=resolveMainCommitPullRequestAssociation({pullRequests:associations,mergeCommitSha:w.head_sha});
 if(!association)fail('MERGED_MAIN_PR_ASSOCIATION_REQUIRED');
 const mergedPrDetails=await api('pulls/'+association.number);
 const mergedPr=resolveMergedMainPullRequest({pullRequests:[mergedPrDetails],mergeCommitSha:w.head_sha});
 if(!mergedPr)fail('MERGED_OWNER_MAIN_PR_REQUIRED');
 const parents=execFileSync('git',['rev-list','--parents','-n','1',w.head_sha],{encoding:'utf8'}).trim().split(/\s+/);
 if(parents.length<2)fail('MAIN_COMMIT_PARENT_REQUIRED');
 const paths=execFileSync('git',['diff','--name-only','-z',parents[1],w.head_sha],{encoding:'utf8'}).split('\0').filter(Boolean);
 const runs=await api('actions/runs?head_sha='+w.head_sha+'&per_page=100'),result=evaluateMainCandidate({event:e,workflowRuns:runs.workflow_runs??[],changedPaths:paths});
 if(result.status==='WAITING_FOR_REQUIRED_CI'||result.status==='NO_CHANGE'){console.log(JSON.stringify({status:result.status,sha:w.head_sha,missing:result.missingWorkflows??[]}));return;}
 if(!result.candidate)fail('CANDIDATE_MISSING');
 const c=result.candidate,marker='<!-- independent-cas-candidate:'+c.candidateId+' -->';let comments=[],page=1;for(;page<=10;page++){const batch=await api('issues/'+ISSUE+'/comments?per_page=100&page='+page);comments.push(...(batch??[]));if((batch??[]).length<100)break;}if(page>10)fail('CANDIDATE_DEDUP_PAGINATION_LIMIT');
 if((comments??[]).some(x=>typeof x.body==='string'&&x.body.includes(marker))){console.log(JSON.stringify({status:'ALREADY_PUBLISHED',candidateId:c.candidateId}));return;}
 const posted=await api('issues/'+ISSUE+'/comments','POST',{body:[marker,'Independent CAS Main Release Candidate','Evidence candidate only. Not an approval. Execution and installation remain unauthorized.',JSON.stringify(c,null,2)].join('\n')});
 console.log(JSON.stringify({status:'PUBLISHED',candidateId:c.candidateId,commentId:posted.id}));
}
main().catch(e=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'PUBLISH_FAILED'}));process.exitCode=1;});
