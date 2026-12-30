import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {collectFixed8917Evidence} from './native-8917-evidence-readonly.mjs';
const REPO='ansqhd5774-Choi/zgmini-private-results';
const REQUEST='7c3d9a21-6f84-4b52-9e17-a8d0c45f263b';
const BASE='repos/'+REPO;
const PREFIX=BASE+'/contents/native-evidence/'+REQUEST+'/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const stop=()=>{throw Error('NATIVE_8917_PRIVATE_DELIVERY_STOP');};
export function create8917DeliveryApi(run=execFileSync){
 return async(endpoint,options={})=>{
  const method=options.method??'GET';
  const leaf=endpoint.startsWith(PREFIX)&&/^[a-f0-9]{64}\.json$/.test(endpoint.slice(PREFIX.length));
  if((endpoint!==BASE&&!leaf)||!['GET','PUT'].includes(method)||(method==='PUT'&&(!leaf||Object.hasOwn(options.body??{},'sha'))))stop();
  try{return JSON.parse(run('C:/Program Files/GitHub CLI/gh.exe',['api',endpoint,...(method==='PUT'?['--method','PUT','--input','-']:['-H','Accept: application/vnd.github.object+json'])],{encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe'],timeout:20000,maxBuffer:2*1024*1024,...(method==='PUT'?{input:JSON.stringify(options.body)}:{})}));}
  catch(e){if(/\(HTTP 404\)/.test(String(e.stderr??'')))throw Object.assign(Error('NOT_FOUND'),{status:404});stop();}
 };
}
export async function deliverFixed8917Evidence({api=create8917DeliveryApi()}={}){
 return deliver8917EvidenceInternal({api,collect:collectFixed8917Evidence});
}
// Dependency injection for isolated tests; runtime dispatch uses only the fixed wrapper.
export async function deliver8917EvidenceInternal({api,collect}){
 try{
  const evidence=collect();
  const bytes=Buffer.from(JSON.stringify(evidence)),digest=sha(bytes);
  if(bytes.length>512*1024)stop();
  const destination=await api(BASE);
  if(destination?.id!==1483026037||destination.owner?.id!==327938088||destination.full_name!==REPO||destination.private!==true||destination.visibility!=='private'||destination.permissions?.push!==true)stop();
  const endpoint=PREFIX+digest+'.json';
  const blobSha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  const matches=x=>x?.type==='file'&&x.sha===blobSha&&x.size===bytes.length;
  let prior;try{prior=await api(endpoint);}catch(e){if(e.status!==404)stop();}
  if(prior&&!matches(prior))stop();
  if(!prior)await api(endpoint,{method:'PUT',body:{message:'chore: return fixed Native evidence privately',content:bytes.toString('base64')}});
  if(!matches(await api(endpoint)))stop();
  return {status:'PASS',code:'NATIVE_8917_PRIVATE_EVIDENCE_DELIVERED',repository:REPO,path:'native-evidence/'+REQUEST+'/'+digest+'.json',sha256:digest,blobSha,bytes:bytes.length,fileCount:6,releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};
 }catch{return {status:'STATE_UNKNOWN',code:'NATIVE_8917_PRIVATE_DELIVERY_STOP',releaseAuthorized:false,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};}
}
