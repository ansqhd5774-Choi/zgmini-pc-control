// Fail-closed selection of the official operating-PC workflow execution.
// The caller must supply GitHub API run/job records; this function does not
// infer authentication from an artifact filename or a PASS field.
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const PATH='.github/workflows/pc-process-inventory-readonly.yml';
const OWNER_ID=327938088;
const WORKFLOW='ZGMINI Operating PC Process Inventory Readonly';
const positive=x=>Number.isSafeInteger(x)&&x>0;
export function verifyOperatingInventoryRun({run,jobs,issueNumber,now,maxAgeMs}={}){
 if(!Number.isFinite(now)||!Number.isFinite(maxAgeMs)||maxAgeMs<=0)return null;
 if(!positive(issueNumber)||!run||!Array.isArray(jobs))return null;
 if(run.repository?.full_name!==REPO||run.repository?.id!==1442936296||
    run.repository?.owner?.id!==OWNER_ID||run.actor?.id!==OWNER_ID||
    run.triggering_actor?.id!==OWNER_ID||run.event!=='issues'||
    !(run.path===PATH||run.path===PATH+'@main')||run.name!==WORKFLOW||
    run.status!=='completed'||run.conclusion!=='success'||
    run.run_attempt!==1||!positive(run.id)||!(/^[a-f0-9]{40}$/.test(run.head_sha??''))||
    run.display_title!==`ZGMINI Operating Process Inventory issue #${issueNumber}`)return null;
 const completed=Date.parse(run.updated_at??'');
 if(!Number.isFinite(completed)||completed>now||now-completed>maxAgeMs)return null;
 const matches=jobs.filter(j=>j.name==='operating-process-snapshot');
 if(matches.length!==1||matches[0].run_id!==run.id||
    matches[0].status!=='completed'||matches[0].conclusion!=='success'||!matches[0].started_at||!matches[0].completed_at||!Number.isFinite(Date.parse(matches[0].started_at))||!Number.isFinite(Date.parse(matches[0].completed_at))||Date.parse(matches[0].completed_at)<Date.parse(matches[0].started_at)||Date.parse(matches[0].completed_at)>completed)return null;
 return {runId:String(run.id),attempt:1,issueNumber,workflowPath:PATH,authenticatedRun:true};
}
