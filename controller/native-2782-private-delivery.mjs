import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {collectFixed2782Evidence} from './native-2782-evidence-readonly.mjs';
const REPO='ansqhd5774-Choi/zgmini-private-results';
const REQUEST='pc-2782-native-form4-r2-20261230-01';
const BASE='repos/'+REPO;
const PREFIX=BASE+'/contents/native-evidence/'+REQUEST+'/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const stop=()=>{throw Error('NATIVE_2782_PRIVATE_DELIVERY_STOP');};
export function create2782DeliveryApi(run=execFileSync){
 return async(endpoint,options={})=>{
  const method=options.method??'GET';
  const leaf=endpoint.startsWith(PREFIX)&&/^[a-f0-9]{64}\.json$/.test(endpoint.slice(PREFIX.length));
  if((endpoint!==BASE&&!leaf)||!['GET','PUT'].includes(method)||(method==='PUT'&&(!leaf||Object.hasOwn(options.body??{},'sha'))))stop();
  let raw;
  try{raw=run('C:/Program Files/GitHub CLI/gh.exe',['api',endpoint,...(method==='PUT'?['--method','PUT','--input','-']:['-H','Accept: application/vnd.github.object+json'])],{encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:20000,maxBuffer:2*1024*1024,...(method==='PUT'?{input:JSON.stringify(options.body)}:{})});}
  catch(e){if(/\(HTTP 404\)/.test(String(e.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});
   if(endpoint===BASE){const stage=e.code==='ETIMEDOUT'?'PRIVATE_REPO_TIMEOUT':e.code==='ENOENT'?'PRIVATE_REPO_CLI_UNAVAILABLE':/\(HTTP (401|403)\)/.test(String(e.stderr??''))?'PRIVATE_REPO_ACCESS_DENIED':'PRIVATE_REPO_API_FAILED';throw Object.assign(Error('STOP'),{repoStage:stage});}stop();}
  try{return JSON.parse(raw);}catch{if(endpoint===BASE)throw Object.assign(Error('STOP'),{repoStage:'PRIVATE_REPO_JSON_INVALID'});stop();}
 };
}
export async function deliverFixed2782Evidence({api=create2782DeliveryApi()}={}){
 return deliver2782EvidenceInternal({api,collect:collectFixed2782Evidence});
}
// Dependency injection for isolated tests; runtime dispatch uses only the fixed wrapper.
export async function deliver2782EvidenceInternal({api,collect}){
 let failedStage='COLLECT_NATIVE_EVIDENCE';
 try{
  const evidence=collect();
  const bytes=Buffer.from(JSON.stringify(evidence)),digest=sha(bytes);
  if(bytes.length>512*1024)stop();
  failedStage='PRIVATE_REPO_API_FAILED';
  const destination=await api(BASE);
  failedStage='PRIVATE_REPO_ID_MISMATCH';
  if(destination?.id!==1483026037)stop();
  failedStage='PRIVATE_REPO_OWNER_MISMATCH';
  if(destination.owner?.id!==327938088)stop();
  failedStage='PRIVATE_REPO_NAME_MISMATCH';
  if(destination.full_name!==REPO)stop();
  failedStage='PRIVATE_REPO_VISIBILITY_MISMATCH';
  if(destination.private!==true||destination.visibility!=='private')stop();
  failedStage='PRIVATE_REPO_PUSH_DENIED';
  if(destination.permissions?.push!==true)stop();
  const endpoint=PREFIX+digest+'.json';
  const blobSha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  const matches=x=>x?.type==='file'&&x.sha===blobSha&&x.size===bytes.length;
  failedStage='READ_PRIVATE_TARGET';
  let prior;try{prior=await api(endpoint);}catch(e){if(e.status!==404)stop();}
  if(prior&&!matches(prior))stop();
  if(!prior){
   failedStage='CREATE_PRIVATE_TARGET';
   await api(endpoint,{method:'PUT',body:{message:'chore: return fixed Native evidence privately',content:bytes.toString('base64')}});
  }
  failedStage='VERIFY_PRIVATE_READBACK';
  if(!matches(await api(endpoint)))stop();
  return {status:'PASS',code:'NATIVE_2782_PRIVATE_EVIDENCE_DELIVERED',repository:REPO,path:'native-evidence/'+REQUEST+'/'+digest+'.json',sha256:digest,blobSha,bytes:bytes.length,fileCount:4,releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 }catch(error){
  const allowed=new Set(['NATIVE_SNAPSHOT_UNVERIFIED','NATIVE_PATH_UNVERIFIED','NATIVE_FILE_READ_UNVERIFIED','NATIVE_INVENTORY_SHA256_UNVERIFIED','NATIVE_DOUBLE_READ_UNVERIFIED']);
  const repoStages=new Set(['PRIVATE_REPO_TIMEOUT','PRIVATE_REPO_CLI_UNAVAILABLE','PRIVATE_REPO_ACCESS_DENIED','PRIVATE_REPO_JSON_INVALID']);
  const stage=failedStage==='PRIVATE_REPO_API_FAILED'&&repoStages.has(error?.repoStage)?error.repoStage:failedStage==='COLLECT_NATIVE_EVIDENCE'&&allowed.has(error?.evidenceStage)?error.evidenceStage:failedStage;
  return {status:'STATE_UNKNOWN',code:'NATIVE_2782_PRIVATE_DELIVERY_STOP',failedStage:stage,releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 }
}
