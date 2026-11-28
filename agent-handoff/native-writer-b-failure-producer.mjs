import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativeWriterBFailureEvidence,prepareNativeWriterBFailureHandoff} from './native-writer-b-failure-evidence.mjs';
import {reconcileHandoffInventory,MAX_HANDOFF_INVENTORY_ISSUES} from './pc-result-to-incident.mjs';
import {routeVerifiedBotIssue} from './bot-direct-route.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control',API='https://api.github.com/repos/ansqhd5774-Choi/zgmini-pc-control/';
const fail=x=>{throw Error('NATIVE_WRITER_B_INTAKE_'+x);},positive=x=>Number.isSafeInteger(x)&&x>0;
async function request(route,{method='GET',body}={}){
 const token=process.env.GITHUB_TOKEN;if(!token)fail('TOKEN_UNAVAILABLE');
 if(typeof route!=='string'||route.includes('..')||
 !/^(?:actions\/runs\/[1-9][0-9]*\/jobs\?per_page=100|search\/issues\?q=[^#]+&per_page=100|issues\/[1-9][0-9]*|contents\/approvals\/writer-updates\/[a-z0-9][a-z0-9._-]{0,95}\.json\?ref=main|issues\?state=all&labels=agent-handoff&per_page=100&page=[1-9][0-9]*|issues|issues\/[1-9][0-9]*\/comments\?per_page=100&page=[1-9][0-9]*|issues\/[1-9][0-9]*\/labels)$/.test(route))fail('ROUTE_DENIED');
 const res=await fetch(API+route,{method,signal:AbortSignal.timeout(20000),headers:{Accept:'application/vnd.github+json',
  Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},
  ...(body?{body:JSON.stringify(body)}:{})});
 if(!res.ok)fail('HTTP_'+res.status);const raw=await res.text();if(raw.length>500000)fail('RESPONSE_BOUND');return JSON.parse(raw);
}
async function pages(route,cap,label){const rows=[];for(let p=1;p<=cap;p++){const x=await request(route(p));
 if(!Array.isArray(x)||x.length>100)fail(label+'_PAGE_INVALID');rows.push(...x);if(x.length<100)return rows;}fail(label+'_PAGINATION_INCOMPLETE');}
function readPair(event){
 const dir=process.env.RUNNER_TEMP,run=event?.workflow_run;
 if(typeof dir!=='string'||!path.isAbsolute(dir)||!positive(run?.id))fail('ARTIFACT_ROOT_INVALID');
 const root=path.join(dir,'native-writer-b-failure'),st=fs.lstatSync(root);
 if(!st.isDirectory()||st.isSymbolicLink())fail('ARTIFACT_ROOT_UNTRUSTED');
 const base='zgmini-ci-native-writer-b-'+run.id+'-setup-';
 const names=fs.readdirSync(root),json=names.filter(x=>x===base+'preflight.json'||x===base+'execute.json'),
 txt=names.filter(x=>x===base+'preflight.txt'||x===base+'execute.txt');
 if(json.length!==1||txt.length!==1)fail('ARTIFACT_PAIR_INCOMPLETE');
 const stage=json[0].endsWith('preflight.json')?'preflight':'execute';if(txt[0]!==base+stage+'.txt')fail('ARTIFACT_STAGE_MISMATCH');
 const read=name=>{const p=path.join(root,name),s=fs.lstatSync(p);
  if(!s.isFile()||s.isSymbolicLink()||s.size<2||s.size>4096)fail('ARTIFACT_FILE_INVALID');
  const a=fs.readFileSync(p),b=fs.readFileSync(p);if(!a.equals(b)||a.length!==s.size)fail('ARTIFACT_BYTES_UNSTABLE');return a.toString('utf8');};
 return {json:read(json[0]),txt:read(txt[0])};
}
async function main(){
 if(process.env.GITHUB_REPOSITORY!==REPO||process.env.GITHUB_EVENT_NAME!=='workflow_run'||!process.env.GITHUB_EVENT_PATH)fail('ENV_NOT_ALLOWED');
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),run=event.workflow_run;
 const pair=readPair(event),evidence=verifyNativeWriterBFailureEvidence({event,reportJson:pair.json,reportTxt:pair.txt});
 const jobData=await request('actions/runs/'+run.id+'/jobs?per_page=100');
 const matches=(jobData.jobs||[]).filter(x=>x.name==='verify-native-receiver');if(matches.length!==1)fail('RECEIVER_JOB_AMBIGUOUS');
 const job=matches[0],step=n=>job.steps?.filter(x=>x.name===n)||[],one=(n,c)=>{const x=step(n);return x.length===1&&x[0].conclusion===c;};
 if(job.conclusion!=='failure'||!one('Independently verify CI receiver scope without PC execution','success')||
  !one('Verify installed native Writer B grant and emit exact approved candidate','failure')||
  !one('Checkout only the independently approved Writer B candidate SHA','skipped')||
  !one('Execute existing Writer B CAS lease and rollback transaction once','skipped')||
  !one('Upload bounded native Writer B result pair','success'))fail('STEP_PROVENANCE_STOP');
 const query='repo:'+REPO+' is:issue in:body "'+evidence.requestId+'"',found=await request('search/issues?q='+encodeURIComponent(query)+'&per_page=100');
 if(found?.total_count!==1||!Array.isArray(found.items)||found.items.length!==1)fail('ORIGIN_SEARCH_NOT_UNIQUE');
 const origin=await request('issues/'+found.items[0].number),mf=await request('contents/'+evidence.approvalManifestPath+'?ref=main');
 if(mf?.type!=='file'||mf.path!==evidence.approvalManifestPath||mf.encoding!=='base64')fail('MANIFEST_READBACK_INVALID');
 const prepared=prepareNativeWriterBFailureHandoff({evidence,originIssue:{...origin,repository:REPO},manifestBytes:Buffer.from(mf.content,'base64')});
 const rows=await pages(p=>'issues?state=all&labels=agent-handoff&per_page=100&page='+p,100,'HANDOFF');
 const inventory={repository:REPO,complete:true,issues:rows.filter(x=>!x.pull_request).map(x=>({...x,repository:REPO}))};
 if(inventory.issues.length>MAX_HANDOFF_INVENTORY_ISSUES)fail('INVENTORY_BOUND');
 const decision=reconcileHandoffInventory(prepared,inventory);let n,created=false;
 if(decision.state==='REUSE_EXISTING'){n=decision.issueNumber;if(decision.closed){console.log(JSON.stringify({state:'REUSED_CLOSED_EXISTING',issueNumber:n,automaticPcRetries:0}));return;}}
 else{const item=await request('issues',{method:'POST',body:{title:'agent-handoff '+prepared.incidentId,labels:['agent-handoff'],body:prepared.body}});
  if(!positive(item?.number))fail('CREATE_UNVERIFIED');n=item.number;created=true;}
 const routed=await routeVerifiedBotIssue(prepared,n,{
  readIssue:async k=>({...await request('issues/'+k),repository:REPO}),listHandoffs:async()=>inventory,
  listIssueComments:k=>pages(p=>'issues/'+k+'/comments?per_page=100&page='+p,4,'ROUTE_COMMENTS'),
  postIssueComment:(k,b)=>request('issues/'+k+'/comments',{method:'POST',body:{body:b}}),
  addIssueLabel:(k,l)=>request('issues/'+k+'/labels',{method:'POST',body:{labels:[l]}})
 });
 const result={state:created?'INCIDENT_CREATED_AND_ROUTED':routed.state,issueNumber:n,incidentId:prepared.incidentId,
  reportStatus:evidence.status,installEffect:evidence.installEffect,confirmedFailures:1,automaticPcRetries:0,pcOperationalWrites:0};
 console.log(JSON.stringify(result));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{
 process.stderr.write((e?.message||'NATIVE_WRITER_B_INTAKE_STOP')+'\n');process.exitCode=1;});
