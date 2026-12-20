// GitHub Actions provenance selector. Missing, ambiguous or truncated evidence fails closed.
const repo='ansqhd5774-Choi/zgmini-pc-control';
const workflow='.github/workflows/pc-process-inventory-readonly.yml';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const validTime=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
export function createControllerInventoryLocator({reader}={}){
 if(typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('INVENTORY_LOCATOR_POLICY');
 return async function locate({repository,snapshot,now,maxAgeMs,evidenceMode='LIVE'}={}){
  if(!['LIVE','HISTORICAL'].includes(evidenceMode)||repository!==repo||!sha(snapshot?.[repo])||!validTime(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1)return null;
  try{
   const cutoff=new Date(Date.parse(now)-maxAgeMs).toISOString();
   const {data}=await reader.get(repo,'actions/runs',{event:'issues',...(evidenceMode==='LIVE'?{created:'>='+cutoff}:{}),per_page:100,page:1});
   if(!Number.isSafeInteger(data?.total_count)||data.total_count>100||!Array.isArray(data.workflow_runs)||data.workflow_runs.length!==data.total_count)return null;
   const candidates=data.workflow_runs.filter(r=>r.path===workflow);
   if(!candidates.length)return null;
   candidates.sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id);
   const run=candidates[0];
   if(!Number.isSafeInteger(run.id)||run.id<1||run.event!=='issues'||run.run_attempt!==1||run.status!=='completed'||run.conclusion!=='success'||run.repository?.id!==1442936296||run.actor?.id!==327938088||run.triggering_actor?.id!==327938088||!validTime(run.created_at)||Date.parse(run.created_at)>Date.parse(now))return null;
   const match=/^ZGMINI Operating Process Inventory issue #([1-9][0-9]*)$/.exec(run.display_title??'');
   if(!match)return null;
   const issueNumber=Number(match[1]);
   const [{data:issue},{data:jobs}]=await Promise.all([reader.get(repo,'issues/'+issueNumber),reader.get(repo,'actions/runs/'+run.id+'/jobs',{per_page:100,page:1})]);
   if(issue.number!==issueNumber||issue.title!=='pc-process-inventory-readonly'||issue.user?.id!==327938088||issue.pull_request||!issue.body?.includes('"role":"operating"')||!Array.isArray(jobs.jobs)||jobs.total_count!==jobs.jobs.length||jobs.total_count>100)return null;
   const operating=jobs.jobs.filter(j=>j.name==='operating-process-snapshot');
   if(operating.length!==1||operating[0].run_id!==run.id||operating[0].status!=='completed'||operating[0].conclusion!=='success'||!operating[0].runner_name||!validTime(operating[0].completed_at))return null;
   const path='results/pc-process-inventory-'+run.id+'-1-operating.json';
   const file=await reader.snapshotFile(snapshot,repo,path);
   if(file.revision!==snapshot[repo])return null;
   const record=JSON.parse(file.bytes.toString('utf8'));
   const observedAt=record.maintenance?.observedAtUtc;
   if(record.runId!==String(run.id)||record.attempt!=='1'||record.issueNumber!==issueNumber||record.role!=='operating'||!validTime(observedAt)||Date.parse(observedAt)>Date.parse(now)||(evidenceMode==='LIVE'&&Date.parse(now)-Date.parse(observedAt)>maxAgeMs)||Date.parse(observedAt)<Date.parse(run.created_at)-60000||Date.parse(observedAt)>Date.parse(operating[0].completed_at)+60000)return null;
   return {historicalOnly:evidenceMode==='HISTORICAL',authenticated:true,publicationAllowed:true,latestVerified:true,role:'operating',revision:snapshot[repo],path,requestId:record.requestId,observedAt};
  }catch{return null;}
 };
}
