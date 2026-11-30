// Delivers only the sanitized read-only 16-module preimage. No host writes.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';
import {installSourceFiles} from './independent-cas-install.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const OWNER='ansqhd5774-Choi';
const OWNER_ID=327938088;
const gh='C:/Program Files/GitHub CLI/gh.exe';
const hash=b=>createHash('sha256').update(b).digest('hex');
const exact=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const fail=c=>{throw Object.assign(Error(c),{code:c});};
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
function ghRun(args){
 return execFileSync(gh,args,{encoding:'utf8',windowsHide:true,timeout:30000,
  maxBuffer:1000000,env:{...process.env,GH_TOKEN:process.env.GITHUB_TOKEN}});
}
function validateEvent(event,env){
 if(env.GITHUB_ACTIONS!=='true'||env.GITHUB_EVENT_NAME!=='issues'||
  env.GITHUB_EVENT_ACTION!=='opened'||env.GITHUB_RUN_ATTEMPT!=='1'||
  env.GITHUB_REPOSITORY!==REPO||env.GITHUB_ACTOR!==OWNER||env.GITHUB_ACTOR_ID!==String(OWNER_ID)||
  env.GITHUB_WORKFLOW_REF!==REPO+'/.github/workflows/pc-independent-cas-refresh-preflight.yml@refs/heads/main'||
  env.RUNNER_OS!=='Windows'||env.RUNNER_ARCH!=='X64'||!/^zgmini-pc-0[1-6]$/.test(env.RUNNER_NAME??''))
  fail('REFRESH_PREFLIGHT_ENV_DENIED');
 if(event?.action!=='opened'||event.repository?.full_name!==REPO||
  event.repository?.id!==1442936296||event.repository?.owner?.id!==OWNER_ID||
  event.repository?.private!==false||event.sender?.login!==OWNER||event.sender?.id!==OWNER_ID||
  event.issue?.user?.login!==OWNER||event.issue?.user?.id!==OWNER_ID||
  event.issue?.title!=='pc-independent-cas-refresh-preimage'||event.issue?.pull_request!=null||
  !Array.isArray(event.issue.labels)||!event.issue.labels.some(x=>x?.name==='pc-maintenance'))
  fail('REFRESH_PREFLIGHT_EVENT_DENIED');
 const raw=event.issue.body;
 if(typeof raw!=='string'||raw.length>1024)fail('REFRESH_PREFLIGHT_REQUEST_INVALID');
 let request;try{request=JSON.parse(raw);}catch{fail('REFRESH_PREFLIGHT_REQUEST_INVALID');}
 if(raw!==JSON.stringify(request)||!exact(request,['schema','operation','requestId'])||
  request.schema!=='ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1'||
  request.operation!=='writer-bundle-refresh-preimage-readonly'||
  !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(request.requestId??'')||
  !Number.isSafeInteger(event.issue.number)||event.issue.number<1)
  fail('REFRESH_PREFLIGHT_REQUEST_INVALID');
 return request;
}
function validateResult(result,request,event,env){
 const keys=['status','mode','receiptPathAclSha256','preimageManifestSha256','preimageSourceSha256',
  'preimageBundleManifestSha256','preimageBundleFiles','installedModuleCount','expectedRunnerName',
  'preflightRequestId','preflightIssueNumber','sourceSha','expectedNewModules','newModulePresent','aclWrites'];
 if(!exact(result,keys)||result.status!=='UPGRADE_PREPARED'||result.mode!=='UPGRADE_16_TO_16_WRITER_A'||
  result.installedModuleCount!==16||result.expectedRunnerName!==env.RUNNER_NAME||
  result.preflightRequestId!==request.requestId||result.preflightIssueNumber!==event.issue.number||
  !Array.isArray(result.expectedNewModules)||result.expectedNewModules.length!==0||
  result.newModulePresent!==false||result.aclWrites!==0||
  !/^[a-f0-9]{64}$/.test(result.receiptPathAclSha256??'')||
  !/^[a-f0-9]{64}$/.test(result.preimageManifestSha256??'')||
  !/^[a-f0-9]{64}$/.test(result.preimageSourceSha256??'')||
  !/^[a-f0-9]{64}$/.test(result.preimageBundleManifestSha256??'')||
  !/^[a-f0-9]{40}$/.test(result.sourceSha??'')||
  !result.preimageBundleFiles||typeof result.preimageBundleFiles!=='object'||
  Array.isArray(result.preimageBundleFiles)||Object.keys(result.preimageBundleFiles).length!==16||
  !independentCasFiles.every(p=>/^[a-f0-9]{64}$/.test(result.preimageBundleFiles[p]??'')))
  fail('REFRESH_PREFLIGHT_RESULT_INVALID');
 return result;
}
async function main(){
 if(!process.env.GITHUB_TOKEN||!process.env.GITHUB_EVENT_PATH||!process.env.RUNNER_TEMP)
  fail('REFRESH_PREFLIGHT_DELIVERY_ENV_DENIED');
 const event=read(process.env.GITHUB_EVENT_PATH),request=validateEvent(event,process.env);
 const file=process.env.RUNNER_TEMP+'\\independent-cas-refresh-preflight.json';
 let result;
 try{result=read(file);}catch{fail('REFRESH_PREFLIGHT_RESULT_MISSING');}
 const checked=validateResult(result,request,event,process.env);
 const repoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:repoRoot,encoding:'utf8',
  windowsHide:true,timeout:15000}).trim();
 if(head!==checked.sourceSha)fail('REFRESH_PREFLIGHT_SOURCE_HEAD_CHANGED');
 const sourceFileHashes={};
 for(const rel of installSourceFiles){
  const bytes=execFileSync('git',['show',checked.sourceSha+':'+rel],{cwd:repoRoot,
   windowsHide:true,timeout:30000,maxBuffer:8*1024*1024});
  sourceFileHashes[rel]=hash(bytes);
 }
 const safe={
  schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
  requestId:request.requestId,issueNumber:event.issue.number,status:'PASS',
  mode:checked.mode,runnerName:checked.expectedRunnerName,sourceSha:checked.sourceSha,
  preimageManifestSha256:checked.preimageManifestSha256,
  preimageSourceSha256:checked.preimageSourceSha256,
  preimageBundleManifestSha256:checked.preimageBundleManifestSha256,
  receiptPathAclSha256:checked.receiptPathAclSha256,
  preimageBundleFiles:checked.preimageBundleFiles,
  sourceFileHashes,
  installedModuleCount:16,expectedNewModules:[],newModulePresent:false,aclWrites:0,
  executionAuthorized:false,installationAuthorized:false
 };
 const marker='<!-- independent-cas-refresh-preflight:'+request.requestId+' -->';
 const prior=JSON.parse(ghRun(['issue','view',String(event.issue.number),'--repo',REPO,'--json','comments']));
 if(prior.comments?.some(c=>typeof c.body==='string'&&c.body.includes(marker))){
  console.log(JSON.stringify({status:'EXISTING',requestId:request.requestId}));return;
 }
 const body=[marker,'Independent operational Runner 16-module refresh preflight — READ ONLY',
  'This receipt grants no install or Writer authorization.',
  '```json',JSON.stringify(safe,null,2),'```'].join(String.fromCharCode(10));
 ghRun(['issue','comment',String(event.issue.number),'--repo',REPO,'--body',body]);
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  '### Read-only 16-module preimage PASS\n\n'+JSON.stringify(safe,null,2)+'\n');
 console.log(JSON.stringify({status:'RECEIPT_POSTED',requestId:request.requestId}));
}
if(process.argv[1]&&new URL(import.meta.url).pathname.toLowerCase().endsWith('independent-cas-refresh-preflight-report.mjs'))
 main().catch(e=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'REFRESH_PREFLIGHT_REPORT_FAILED'}));process.exitCode=1;});
