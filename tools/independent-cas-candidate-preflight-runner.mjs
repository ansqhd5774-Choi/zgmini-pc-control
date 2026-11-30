// Runs only the existing read-only 16-module preimage on the operating PC.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {resolveCandidatePreflight} from './independent-cas-candidate-preflight-gate.mjs';
import {main as preparePreflight,installSourceFiles} from './independent-cas-install.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const OWNER_ID=327938088;
const hash=b=>createHash('sha256').update(b).digest('hex');
const fail=c=>{throw Object.assign(Error(c),{code:c});};
async function issueComments(){
 const token=process.env.GITHUB_TOKEN;if(!token)fail('PREFLIGHT_RUNNER_TOKEN_MISSING');
 const headers={accept:'application/vnd.github+json',authorization:'Bearer '+token,'x-github-api-version':'2022-11-28'};
 const out=[];let page=1;
 for(;page<=10;page++){
  const r=await fetch('https://api.github.com/repos/'+REPO+'/issues/4751/comments?per_page=100&page='+page,{headers});
  if(!r.ok)fail('PREFLIGHT_RUNNER_COMMENT_READ_FAILED');
  const batch=await r.json();out.push(...batch);if(batch.length<100)break;
 }
 if(page>10)fail('PREFLIGHT_RUNNER_COMMENT_PAGE_LIMIT');
 return out;
}
async function main(){
 if(process.platform!=='win32'||process.env.GITHUB_ACTIONS!=='true'||
  process.env.GITHUB_EVENT_NAME!=='workflow_run'||process.env.GITHUB_REPOSITORY!==REPO||
  process.env.RUNNER_OS!=='Windows'||process.env.RUNNER_ARCH!=='X64'||
  !/^zgmini-pc-0[1-6]$/.test(process.env.RUNNER_NAME??''))fail('PREFLIGHT_RUNNER_CONTEXT_DENIED');
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 const comments=await issueComments();
 const decision=resolveCandidatePreflight({event,comments});
 if(!decision.eligible)fail('PREFLIGHT_RUNNER_GATE_'+decision.status);
 const prepared=await preparePreflight(['--prepare-writer-refresh'],{
  candidate:decision.candidate,approvalComment:decision.approvalComment
 });
 if(prepared?.status!=='UPGRADE_PREPARED'||prepared.mode!=='UPGRADE_16_TO_16_WRITER_A'||
  prepared.sourceSha!==decision.mainCommitSha||prepared.preflightRequestId!==decision.requestId||
  prepared.preflightIssueNumber!==4751||prepared.expectedRunnerName!==process.env.RUNNER_NAME||
  prepared.installedModuleCount!==16||prepared.expectedNewModules.length!==0||
  prepared.newModulePresent!==false||prepared.aclWrites!==0)fail('PREFLIGHT_RUNNER_RESULT_MISMATCH');
 const observedAtUtc=new Date().toISOString();
 const sourceFileHashes={};
 for(const rel of installSourceFiles){
  const bytes=execFileSync('git',['show',prepared.sourceSha+':'+rel],{windowsHide:true,timeout:30000,maxBuffer:8*1024*1024});
  sourceFileHashes[rel]=hash(bytes);
 }
 const receipt={
  schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V1',
  requestId:prepared.preflightRequestId,issueNumber:4751,status:'PASS',
  mode:prepared.mode,runnerName:prepared.expectedRunnerName,sourceSha:prepared.sourceSha,
  preimageManifestSha256:prepared.preimageManifestSha256,
  preimageSourceSha256:prepared.preimageSourceSha256,
  preimageBundleManifestSha256:prepared.preimageBundleManifestSha256,
  receiptPathAclSha256:prepared.receiptPathAclSha256,
  preimageBundleFiles:prepared.preimageBundleFiles,sourceFileHashes,
  installedModuleCount:16,expectedNewModules:[],newModulePresent:false,aclWrites:0,
  executionAuthorized:false,installationAuthorized:false
 };
 if(Object.keys(receipt.preimageBundleFiles).length!==16||
  Object.keys(sourceFileHashes).length!==installSourceFiles.length)fail('PREFLIGHT_RUNNER_INVENTORY_MISMATCH');
 const json=JSON.stringify(receipt),b64=Buffer.from(json,'utf8').toString('base64');
 if(Buffer.byteLength(json)>65536||b64.length>90000)fail('PREFLIGHT_RUNNER_OUTPUT_LIMIT');
 if(!process.env.GITHUB_OUTPUT)fail('PREFLIGHT_RUNNER_OUTPUT_MISSING');
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'candidate_id='+decision.candidateId+String.fromCharCode(10)+
  'preflight_json='+b64+String.fromCharCode(10));
 console.log(JSON.stringify({status:'PREIMAGE_VERIFIED',candidateId:decision.candidateId,
  sourceSha:prepared.sourceSha,runnerName:prepared.expectedRunnerName,aclWrites:0}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))
 main().catch(error=>{console.log(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]+$/.test(error.code??'')?error.code:'PREFLIGHT_RUNNER_FAILED'}));process.exitCode=1;});
