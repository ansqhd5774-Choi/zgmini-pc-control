// #7716 fixed operating-PC readonly provenance reader.
// Reuses the historical W05's approved source verification and installed OAuth;
// no caller-supplied endpoint, Cloudflare mutation, or raw identifier in results.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {readFixedReadonlyBytes} from './fixed-readonly-bytes.mjs';
import {selectR6GitBinary} from './employment-r6-d1-readback-readonly.mjs';
import {queryCloudflareActive} from './w05-cloudflare-deployment-readonly.mjs';
import {normalizeW05CloudflareChecks} from './w05-build-active-version-parity.mjs';
import {compareW05ActiveBuildSourceCandidate} from './w05-active-build-source-candidate.mjs';
const SHA=/^[a-f0-9]{40}$/;
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const ACCOUNT=/^[a-f0-9]{32}$/;
const sourceFiles=['scripts/pc-writer/d1.mjs','scripts/pc-writer/d1-transient.mjs',
 'scripts/pc-writer/d1-diagnostics.mjs'];
const output=(comparisonOutcome='UNKNOWN',verificationReason='CLOUDFLARE_READ_UNVERIFIED')=>
 Object.freeze({status:'STATE_UNKNOWN',code:'CF_BUILD_ACTIVE_VERSION_UNVERIFIED',
  buildActiveVersionMatch:false,comparisonOutcome,verificationReason,
  sourceShaVerified:false,providerCalls:0,d1Writes:0,operationalWrites:0,sqliteOpened:false});
function sourceContext(dataRoot,fileSystem){
 const raw=readFixedReadonlyBytes(path.join(dataRoot,'pc-writer','config.json'),
  {fileSystem,verifiedRoot:dataRoot,minBytes:2,maxBytes:131072});
 if(!raw.ok)return null;
 let c;try{c=JSON.parse(raw.bytes.toString('utf8'));}catch{return null;}
 if(!ACCOUNT.test(c?.account??'')||!SHA.test(c?.source??'')||!UUID.test(c?.core??''))return null;
 const fixed=path.resolve(dataRoot,'..','projects','zgmini-earnings-history-pc-release');
 try{
  const realpath=fileSystem.realpathSync.native??fileSystem.realpathSync;
  const root=realpath(fixed);
  if(!fileSystem.statSync(root).isDirectory())return null;
  const git=selectR6GitBinary({exists:fileSystem.existsSync});
  if(!git)return null;
  const run=args=>execFileSync(git,['--no-optional-locks','-c','core.fsmonitor=false',
   '-c','core.untrackedCache=false','-C',root,...args],
   {encoding:'utf8',timeout:10000,maxBuffer:65536,windowsHide:true,
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'},
    stdio:['ignore','pipe','ignore']}).trim();
  if(run(['rev-parse','HEAD'])!==c.source)return null;
  for(const file of sourceFiles){
   run(['ls-files','--error-unmatch','--',file]);
   run(['diff','--quiet','HEAD','--',file]);
   const location=path.join(root,...file.split('/'));
   const stat=fileSystem.lstatSync(location);
   if(!stat.isFile()||stat.isSymbolicLink())return null;
   if(!realpath(location).startsWith(root+path.sep))return null;
  }
  return {account:c.account,root};
 }catch{return null;}
}
function sameActive(a,b){
 return a?.status==='PASS'&&b?.status==='PASS'&&
 a.code==='CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED'&&
 b.code===a.code&&a.deploymentIdentityVerified===true&&
 b.deploymentIdentityVerified===true&&a.domainVerified===true&&b.domainVerified===true&&
 typeof a.activeDeploymentId==='string'&&a.activeDeploymentId===b.activeDeploymentId&&
 Array.isArray(a.activeVersions)&&a.activeVersions.length===1&&
 JSON.stringify(a.activeVersions)===JSON.stringify(b.activeVersions);
}
export async function evaluateW05LiveBuildSource({
 account,token,expectedSha,fetchImpl=fetch,githubFetch=fetch
}={}){
 if(!SHA.test(expectedSha??'')||!ACCOUNT.test(account??'')||
  typeof token!=='string'||token.length<10)
  return output('UNKNOWN','SOURCE_SHA_INVALID');
 const active=await queryCloudflareActive({account,token,fetchImpl});
 if(active.status!=='PASS'||active.activeVersions.length!==1||
  active.activeVersions[0]?.percentage!==100)
  return output('UNKNOWN','ACTIVE_DEPLOYMENT_UNVERIFIED');
 const version=active.activeVersions[0].versionId;
 if(!UUID.test(version??''))return output('UNKNOWN','ACTIVE_VERSION_OR_TRAFFIC_UNVERIFIED');
 let body,r;
 try{
  r=await fetchImpl('https://api.cloudflare.com/client/v4/accounts/'+account+
   '/builds/builds?version_ids='+version,{
    method:'GET',redirect:'error',cache:'no-store',
    headers:{Authorization:'Bearer '+token,Accept:'application/json'},
    signal:AbortSignal.timeout(12000)});
 }catch{return output('UNKNOWN','BUILDS_TRANSPORT_UNVERIFIED');}
 if(r?.status!==200)return output('UNKNOWN',
  [401,403].includes(r?.status)?
   'BUILDS_OAUTH_PERMISSION_UNVERIFIED':'BUILDS_HTTP_UNVERIFIED');
 try{body=await r.json();}
 catch{return output('UNKNOWN','BUILDS_JSON_UNVERIFIED');}
 const entry=body?.success===true?body.result?.builds?.[version]:null;
 const commit=entry?.build_trigger_metadata?.commit_hash;
 if(!SHA.test(commit??'')||entry?.build_trigger_metadata?.provider_account_name!=='ansqhd5774-Choi'||
  entry?.build_trigger_metadata?.repo_name!=='zgmini'||
  entry?.build_trigger_metadata?.provider_type!=='github'||
  entry?.build_trigger_metadata?.branch!=='main')
  return output('UNKNOWN','CHECK_VERSION_UNVERIFIED');
 let checks;
 try{
  const r=await githubFetch('https://api.github.com/repos/ansqhd5774-Choi/zgmini/commits/'+
   commit+'/check-runs?per_page=100',{method:'GET',redirect:'error',cache:'no-store',
    headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},
    signal:AbortSignal.timeout(12000)});
  if(r?.status!==200)return output('UNKNOWN','CHECK_HTTP_UNVERIFIED');
  checks=normalizeW05CloudflareChecks({expectedSha:commit,checkResponse:await r.json()});
 }catch{return output('UNKNOWN','CHECK_TRANSPORT_UNVERIFIED');}
 if(checks.length!==1)return output('UNKNOWN','CHECK_VERSION_UNVERIFIED');
 const after=await queryCloudflareActive({account,token,fetchImpl});
 if(!sameActive(active,after))return output('UNKNOWN','ACTIVE_DEPLOYMENT_UNVERIFIED');
 const candidate=compareW05ActiveBuildSourceCandidate({expectedSha,
  activeReport:after,cloudflareBuildResponse:body,normalizedGithubChecks:checks});
 if(candidate.reason!=='STRUCTURAL_CANDIDATE_ONLY')
  return output('UNKNOWN','CHECK_VERSION_UNVERIFIED');
 if(candidate.status==='MATCH')return output('MATCH','STRUCTURAL_CANDIDATE_ONLY');
 if(candidate.status==='ACTIVE_DIFFERENT_COMMIT')return output('MISMATCH','STRUCTURAL_CANDIDATE_ONLY');
 return output('UNKNOWN','CHECK_VERSION_UNVERIFIED');
}
export async function inspectW05LiveBuildSource(dataRoot,expectedSha,{
 fileSystem=fs,fetchImpl=fetch,githubFetch=fetch,credentialLoader=null
}={}){
 if(typeof dataRoot!=='string'||!path.isAbsolute(dataRoot))
  return output('UNKNOWN','ACTIVE_DEPLOYMENT_UNVERIFIED');
 const context=sourceContext(dataRoot,fileSystem);
 if(!context)return output('UNKNOWN','CF_SOURCE_CONTEXT_UNVERIFIED');
 let token;
 try{
  if(credentialLoader)token=await credentialLoader(context.root);
  else{
   const {credential}=await import(pathToFileURL(path.join(context.root,
    'scripts','pc-writer','d1.mjs')).href);
   token=credential(context.root,{apiToken:null});
  }
 }catch{return output('UNKNOWN','CF_EXISTING_OAUTH_UNVERIFIED');}
 return evaluateW05LiveBuildSource({account:context.account,token:String(token),
  expectedSha,fetchImpl,githubFetch});
}
