// Narrow read-only process inventory completion. Never treat a PASS for an
// unverified maintenance/Controller state as operational acceptance.
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const BOT=41898282, OWNER=327938088;
const denied=reason=>Object.freeze({closeAuthorized:false,reason});
const exactText=(text,fields)=>{
 const lines=String(text).split(/\r?\n/).filter(Boolean),values=new Map();
 for(const line of lines){
  const index=line.indexOf('=');
  if(index<1)return false;
  const key=line.slice(0,index);
  if(values.has(key))return false;
  values.set(key,line.slice(index+1));
 }
 return Object.entries(fields).every(([key,value])=>values.get(key)===String(value));
};
export function verifyProcessInventoryCompletion({issue,run,job,comment,jsonText,txtText,artifactVerified=false}={}){
 if(!issue||!run||!job||!comment||!artifactVerified)return denied('MISSING_VERIFIED_PROVENANCE');
 if(issue.state!=='open'||issue.title!=='pc-process-inventory-readonly'||
    issue.user?.id!==OWNER||issue.pull_request||!Number.isSafeInteger(issue.number))
  return denied('ISSUE_NOT_ELIGIBLE');
 let request,report;
 try{request=JSON.parse(issue.body);report=JSON.parse(jsonText);}catch{return denied('REQUEST_OR_REPORT_INVALID');}
 if(request?.schema!=='ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1'||
    request.operation!=='process-inventory-readonly'||request.role!=='operating'||
    typeof request.requestId!=='string'||!request.requestId||
    request.probe!=='w06-cnn-task-cadence-readonly'||
    Object.keys(request).sort().join(',')!=='operation,probe,requestId,role,schema')
  return denied('OBJECTIVE_NOT_APPROVED');
 if(run.name!=='ZGMINI Operating PC Process Inventory Readonly'||
    run.event!=='issues'||run.head_branch!=='main'||
    run.status!=='completed'||run.conclusion!=='success'||
    run.run_attempt!==1||run.actor?.id!==OWNER||
    run.repository?.id!==1442936296||run.repository?.full_name!==REPO||
    job.name!=='operating-process-snapshot'||job.conclusion!=='success'||
    !job.labels?.includes('zgmini-pc-control'))
  return denied('RUN_OR_JOB_UNVERIFIED');
 const runId=String(run.id);
 if(!/^\d{1,20}$/.test(runId)||!/^zgmini-pc-0[1-6]$/.test(job.runner_name||''))
  return denied('RUNNER_IDENTITY_UNVERIFIED');
 const basename='results/pc-process-inventory-'+runId+'-1-operating';
 if(report.schema!=='ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1'||
    report.requestId!==request.requestId||report.issueNumber!==issue.number||
    String(report.runId)!==runId||String(report.attempt)!=='1'||
    report.role!=='operating'||report.host!=='PC'||
    report.runnerName!==job.runner_name||report.runnerLabel!=='zgmini-pc-control')
  return denied('EXACT_RECEIPT_MISMATCH');
 if(!exactText(txtText,{schema:report.schema,requestId:request.requestId,
    role:'operating',runId,attempt:'1',host:'PC',runner:job.runner_name,
    status:report.status,code:report.code,observedAtUtc:report.observedAtUtc,
    operationalWrites:0,automaticRetries:0}))
  return denied('RESULT_PAIR_MISMATCH');
 const expected='<!-- zgmini-pc-process:'+runId+':operating -->\n'+
  'Process inventory operating: '+report.status+' / '+report.code+
  '; exact result pair '+basename+'.json and '+basename+
  '.txt verified; operationalWrites=0; retries=0.';
 if(comment.user?.id!==BOT||comment.user?.login!=='github-actions[bot]'||
    comment.body!==expected)return denied('BOT_RECEIPT_NOT_VERIFIED');
 if(report.status!=='PASS'||report.code!=='W06_TASK_CADENCE_COLLECTED'||
    report.operationalWrites!==0||report.providerCalls!==0||
    report.d1Writes!==0||report.automaticRetries!==0||
    report.commandLinesCaptured!==false||report.environmentValuesCaptured!==false)
  return denied('NOT_COMPLETE_SAFE_READONLY');
 const detail=report.w06TaskCadence;
 if(detail?.schema!=='ZGMINI_W06_CNN_TASK_CADENCE_A_V1'||
    detail.status!=='PASS'||detail.code!==report.code||
    !Array.isArray(detail.tasks)||detail.tasks.length===0||
    detail.tasks.some(t=>t?.infoAvailable!==true||t.unverifiedIntervals!==0))
  return denied('NESTED_OBSERVATION_INCOMPLETE');
 return Object.freeze({closeAuthorized:true,reason:'EXACT_CADENCE_OBSERVATION_VERIFIED',
  requestId:request.requestId,issueNumber:issue.number,runId});
}
