import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {normalizedResult} from '../maintenance-agent.mjs';
import {createMaintenanceDeliveryReader,loadVerifiedControllerNormalizer} from '../shared-ops-maintenance-delivery.mjs';
import {createMaintenanceOriginReader} from '../shared-ops-maintenance-origin.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const repo='ansqhd5774-Choi/zgmini-pc-control',main='a'.repeat(40),revision='b'.repeat(40),target='c'.repeat(40);
const requestId='12345678-1234-4123-8123-123456789abc',bodyDigest='d'.repeat(64);
const files=Object.fromEntries(['maintenance-contract.mjs','maintenance-apply.mjs','maintenance-agent.mjs','maintenance-lock.mjs','update.mjs','maintenance-ancestry.vbs','source-bundle-register.mjs'].map(p=>['tools/'+p,readFileSync(new URL('../'+p,import.meta.url))]));
const q={requestId,targetControllerSha:target,operation:'controller-update'};
const result={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,targetControllerSha:target,actualControllerSha:target,status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',protectedStateUnchanged:true};
const encode=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
function fixture(){
 const ledger={schema:'ZGMINI_PC_MAINTENANCE_LEDGER_V1',actor:'ansqhd5774-Choi',requestId,issueNumber:8072,bodyDigest,fingerprint:'e'.repeat(64),status:'SUCCEEDED',reportUploadStatus:'VERIFIED',reportUploadCode:'REPORT_UPLOAD_VERIFIED',targetControllerSha:target,result,completedAt:'2026-12-19T00:00:00.000Z'};
 const g={authenticated:true,approvalVerified:true,aclSha256:'f'.repeat(64),files:{...files},manifestBytes:encode({schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:main,files:Object.fromEntries(Object.entries(files).map(([p,v])=>[p,digest(v)]))}),ledgerBytes:encode(ledger)};
 const candidate={requestId,issueNumber:8072,bodyDigest,installedSha:target,requestLedgerSha256:digest(g.ledgerBytes)};
 return {g,candidate};
}
for(const [name,extra] of Object.entries({base:{},idle:{supervisorIdleWait:{retryCount:2,elapsedMs:40,observedBusy:true}},successor:{effectSuccessorOf:requestId,effectSuccessorIssueNumber:2,effectSuccessorEvidenceSha256:bodyDigest},failure:{originalFailureCode:'BAD',rollbackFailureCode:'INVALID CODE'},redaction:{code:'invalid code',lastPass:'bad',unknown:'secret'}})){
 test('normalizer byte parity '+name,()=>{
  const f={...result,...extra},normalize=loadVerifiedControllerNormalizer({files});
  assert.equal(typeof normalize,'function');
  assert.deepEqual(encode(normalize(q,f,f.code)),encode(normalizedResult(q,f,f.code)));
 });
}
test('unreviewed source rejected',()=>assert.equal(loadVerifiedControllerNormalizer({files:{...files,'tools/maintenance-agent.mjs':Buffer.from('tampered')}}),null));
function pipeline(mode){
 const {g,candidate}=fixture();let reads=0,pins=0;
 const delivery=createMaintenanceDeliveryReader({loadVerifiedNormalizer:loadVerifiedControllerNormalizer,readProtectedGeneration:async()=>{
  reads++;
  if(mode==='approval')return {...g,approvalVerified:false};
  if(mode==='ledger')return {...g,ledgerBytes:Buffer.concat([g.ledgerBytes,Buffer.from(' ')])};
  if(mode==='acl-drift'&&reads>1)return {...g,aclSha256:bodyDigest};
  if(mode==='file')return {...g,files:{...g.files,'tools/update.mjs':Buffer.from('tampered')}};
  return g;
 }});
 const bytes=encode(normalizedResult(q,result,result.code)),path='results/maintenance-'+requestId+'.json';
 const fetchImpl=async(url,opts)=>{
  assert.equal(opts.method,'GET');const u=new URL(url),p=u.pathname.split('/').slice(4).join('/');let data;
  if(!p)data={id:1442936296,owner:{id:327938088},full_name:repo,default_branch:'main',private:false};
  else if(p==='git/ref/heads/main')data={ref:'refs/heads/main',object:{type:'commit',sha:mode==='main-drift'&&++pins>1?target:main}};
  else if(p==='commits')data=mode==='history'?[{sha:revision},{sha:target}]:[{sha:revision}];
  else if(p==='commits/'+revision)data={sha:revision,parents:[{sha:target}],files:[{filename:path,status:mode==='modified'?'modified':'added',sha:blob(bytes)}]};
  else if(p==='compare/'+revision+'...'+main)data={status:'ahead',merge_base_commit:{sha:mode==='ancestry'?target:revision}};
  else if(p==='contents/'+path){const v=mode==='commit-bytes'&&u.searchParams.get('ref')===revision?Buffer.from('tampered'):bytes;data={type:'file',path,encoding:'base64',content:v.toString('base64'),size:v.length,sha:blob(v)};}
  else throw Error('unexpected route '+p);
  return new Response(JSON.stringify(data),{status:200});
 };
 return {candidate,reader:createMaintenanceOriginReader({token:'fixture',repositories:[{name:repo,private:false,id:1442936296}],fetchImpl,readAuthenticatedDelivery:delivery})};
}
test('authenticated delivery to original commit',async()=>{const {candidate,reader}=pipeline();const v=await reader.read(candidate);assert.equal(v?.revision,revision);assert.equal(v?.ledgerSha256,candidate.requestLedgerSha256);});
for(const mode of ['approval','ledger','acl-drift','file','history','modified','ancestry','commit-bytes','main-drift'])test('reject '+mode,async()=>{const {candidate,reader}=pipeline(mode);assert.equal(await reader.read(candidate),null);});
