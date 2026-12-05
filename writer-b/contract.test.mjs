import test from 'node:test';
import assert from 'node:assert/strict';
import {sha256,authorizeWriterBIssue,validateWriterBManifest,
  isScopedWriterPath,REQUEST_SCHEMA,APPROVAL_SCHEMA,OPERATION,SCOPE,
  CONTROL_REPO,SOURCE_REPO,ISSUE_TITLE,ISSUE_LABEL,
  approvedCoreDrainWindowMs,EXTENDED_DRAIN_LABEL,DRAIN_1200_LABEL,
  bindWriterBPreimage,assertWriterBPreimageBase,attestEquivalentWriterBBase,validateWriterBPreimageReceipt,assertCompletedOpenWriterA,validateWriterBPreparedEffect,validateWriterBPreparationEffect,assertAuthenticatedWriterBIssue,
  readIndependentWriterRequest,authorizeIndependentScopedWriter,INDEPENDENT_WRITER_REQUEST_SCHEMA,authorizeIndependentCoreBootstrap,assertAuthenticatedCoreBootstrap} from './contract.mjs';

const H=value=>sha256(Buffer.from(value));
const A='a'.repeat(40),B='b'.repeat(40);
export function manifest(){
 return {
  schema:APPROVAL_SCHEMA,status:'APPROVED_B',scope:SCOPE,
  sourceRepository:SOURCE_REPO,sourceBranch:'fix/economic12-inflation-legacy4-r35-20261021',
  candidateSourceSha:B,baseHead:A,baseConfigSourceSha:A,
  sourceRoot:'E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release',
  configPath:'E:\\ZGmini\\data\\pc-writer\\config.json',
  coreTask:'ZGMINI-PC-Local-Core',
  files:[
   {path:'scripts/pc-writer/run-local.mjs',change:'M',beforeSha256:H('old-local'),afterSha256:H('new-local')},
   {path:'scripts/pc-writer/inflation-causal-public-auto-publication-r1.mjs',
    change:'A',beforeSha256:null,afterSha256:H('new-publication')},
   {path:'scripts/pc-writer/inflation-causal-public-auto-publication-r1.test.mjs',
    change:'A',beforeSha256:null,afterSha256:H('new-test')},
  ],
  protectedFiles:[{path:'scripts/pc-writer/release-calendar.mjs',sha256:H('calendar')}],
  runtimeDependencies:{taskXmlSha256:'2'.repeat(64),consumers:[{
   id:'core-launcher',kind:'LAUNCHER',
   path:'E:\\ZGmini\\data\\pc-writer\\archive-sidecar-r7\\run-original-then-archive.vbs',
   sha256:H('approved-wrapper'),dependsOn:['scripts/pc-writer/run-local.mjs'],
  }]},
  runCount:1,allowProviderCalls:false,allowDbChanges:false,allowD1Writes:false,
  allowTaskDefinitionChanges:false,allowOtherSourceChanges:false,
 };
}
const RID='01234567-89ab-4cde-8fab-0123456789ab';
const CID='11234567-89ab-4cde-8fab-1123456789ab';
const ENV={GITHUB_REPOSITORY:CONTROL_REPO,GITHUB_EVENT_NAME:'issues',
 GITHUB_EVENT_ACTION:'opened',GITHUB_ACTOR:'ansqhd5774-Choi',
 GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:A};
const EVENT={repository:{full_name:CONTROL_REPO,private:true},
 sender:{login:'ansqhd5774-Choi'},issue:{user:{login:'ansqhd5774-Choi'},
 title:ISSUE_TITLE,labels:[{name:ISSUE_LABEL}],number:777}};
function authFixture(overrides={}){
 const m=manifest(),bytes=Buffer.from(JSON.stringify(m));
 const request={schema:REQUEST_SCHEMA,requestId:RID,chatId:CID,
  operation:OPERATION,controlRepository:CONTROL_REPO,
  approvalManifestPath:'approvals/writer-updates/inflation19-20261107.json',
  approvalManifestSha256:sha256(bytes)};
 return {manifest:m,manifestBytes:bytes,env:{...ENV},
  event:{...EVENT,issue:{...EVENT.issue,body:JSON.stringify(request)}},request,...overrides};
}

test('3-file Inflation19 manifest validates without hard-coded filename values',()=>{
 const m=manifest();assert.equal(validateWriterBManifest(m),m);
 const extra={...m,files:[...m.files,{path:'lib/extra-feature.mjs',change:'A',
   beforeSha256:null,afterSha256:H('future')}]};
 assert.equal(validateWriterBManifest(extra),extra);
});

test('reserved maintenance is exact opt-in bound to approved original Task XML',()=>{
 const m={...manifest(),coreMaintenance:'PAUSE_NEW_STARTS_DRAIN_360S_V1'};
 assert.equal(validateWriterBManifest(m),m);
 assert.equal(approvedCoreDrainWindowMs(m.coreMaintenance),360000);
 const long={...m,coreMaintenance:'PAUSE_NEW_STARTS_DRAIN_2400S_V1'};
 assert.equal(validateWriterBManifest(long),long);
 assert.equal(approvedCoreDrainWindowMs(long.coreMaintenance),2400000);
 const bounded={...m,coreMaintenance:'PAUSE_NEW_STARTS_DRAIN_1200S_V1'};
 assert.equal(validateWriterBManifest(bounded),bounded);
 assert.equal(approvedCoreDrainWindowMs(bounded.coreMaintenance),1200000);
 assert.equal(approvedCoreDrainWindowMs(undefined),null);
 for(const coreMaintenance of [true,'DISABLE','PAUSE_NEW_STARTS_DRAIN_999S_V1',
  'PAUSE_NEW_STARTS_DRAIN_2401S_V1',null])
  assert.throws(()=>validateWriterBManifest({...m,coreMaintenance}),
   {code:'WRITER_B_MAINTENANCE_APPROVAL_STOP'});
 assert.throws(()=>validateWriterBManifest({...m,runtimeDependencies:{
  ...m.runtimeDependencies,taskXmlSha256:null}}),
  {code:'WRITER_B_MAINTENANCE_APPROVAL_STOP'});
});

test('extended drain requires matching GitHub job label and exact signed manifest',()=>{
 const a=authFixture();
 const long={...a.manifest,coreMaintenance:'PAUSE_NEW_STARTS_DRAIN_2400S_V1'};
 const raw=Buffer.from(JSON.stringify(long));
 const request={...a.request,approvalManifestSha256:sha256(raw)};
 const withLabel={...a.event,issue:{...a.event.issue,
  labels:[{name:ISSUE_LABEL},{name:EXTENDED_DRAIN_LABEL}],
  body:JSON.stringify(request)}};
 const valid=authorizeWriterBIssue({...a,event:withLabel,manifestBytes:raw});
 assert.equal(valid.manifest.coreMaintenance,'PAUSE_NEW_STARTS_DRAIN_2400S_V1');
 assert.throws(()=>authorizeWriterBIssue({...a,manifestBytes:raw,event:{
  ...withLabel,issue:{...withLabel.issue,labels:[{name:ISSUE_LABEL}]}}}),
  {code:'WRITER_B_EXTENDED_DRAIN_LABEL_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,event:{
  ...a.event,issue:{...a.event.issue,
   labels:[{name:ISSUE_LABEL},{name:EXTENDED_DRAIN_LABEL}]}}}),
  {code:'WRITER_B_EXTENDED_DRAIN_LABEL_STOP'});
});
test('1200s label and hash-bound manifest must match exactly, independently of 2400s',()=>{
 const a=authFixture();
 const selected={...a.manifest,coreMaintenance:'PAUSE_NEW_STARTS_DRAIN_1200S_V1'};
 const raw=Buffer.from(JSON.stringify(selected));
 const request={...a.request,approvalManifestSha256:sha256(raw)};
 const withLabel={...a.event,issue:{...a.event.issue,
  labels:[{name:ISSUE_LABEL},{name:DRAIN_1200_LABEL}],
  body:JSON.stringify(request)}};
 const approved=authorizeWriterBIssue({...a,event:withLabel,manifestBytes:raw});
 assert.equal(approved.manifest.coreMaintenance,'PAUSE_NEW_STARTS_DRAIN_1200S_V1');
 assert.throws(()=>authorizeWriterBIssue({...a,event:{
  ...withLabel,issue:{...withLabel.issue,labels:[{name:ISSUE_LABEL}]}
 },manifestBytes:raw}),{code:'WRITER_B_1200_DRAIN_LABEL_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,event:{
  ...withLabel,issue:{...withLabel.issue,
   labels:[{name:ISSUE_LABEL},{name:DRAIN_1200_LABEL},{name:EXTENDED_DRAIN_LABEL}]}
 },manifestBytes:raw}),{code:'WRITER_B_EXTENDED_DRAIN_LABEL_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,event:{
  ...a.event,issue:{...a.event.issue,
   labels:[{name:ISSUE_LABEL},{name:DRAIN_1200_LABEL}]}
 }}),{code:'WRITER_B_1200_DRAIN_LABEL_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,event:withLabel,
  manifestBytes:Buffer.from(JSON.stringify(a.manifest))}),
  {code:'WRITER_B_MANIFEST_HASH_STOP'});
});

test('strict path scope and duplicate names prevent traversal and accidental targets',()=>{
 for(const candidate of ['../.env','scripts/pc-writer/../../secrets.mjs',
  'scripts/pc-writer/evil.cmd','E:\\ZGmini\\secrets.mjs','scripts/pc-writer/.hidden.mjs',
  'scripts/pc-writer/no.mjs/'] )assert.equal(isScopedWriterPath(candidate),false,candidate);
 assert.equal(isScopedWriterPath('scripts/pc-writer/feature-x.mjs'),true);
 assert.throws(()=>validateWriterBManifest({...manifest(),files:[
  ...manifest().files,{...manifest().files[0],path:'SCRIPTS/PC-WRITER/RUN-LOCAL.MJS'}]}),
  {code:'WRITER_B_FILE_DUPLICATE_STOP'});
});

test('scope refuses task/DB/D1 side effects, delete, overlaps and no-op targets',()=>{
 const m=manifest();
 assert.throws(()=>validateWriterBManifest({...m,allowProviderCalls:true}),
  {code:'WRITER_B_SIDE_EFFECT_SCOPE_STOP'});
 assert.throws(()=>validateWriterBManifest({...m,files:[
  {...m.files[0],change:'D'},...m.files.slice(1)]}),
  {code:'WRITER_B_FILE_CONTRACT_STOP'});
 assert.throws(()=>validateWriterBManifest({...m,files:[
  {...m.files[0],afterSha256:m.files[0].beforeSha256},...m.files.slice(1)]}),
  {code:'WRITER_B_NOOP_FILE_STOP'});
 assert.throws(()=>validateWriterBManifest({...m,protectedFiles:[
  {...m.protectedFiles[0],path:m.files[0].path}]}),
  {code:'WRITER_B_PROTECTED_OVERLAP_STOP'});
});

test('shared entrypoint requires only declared and hash-anchored runtime consumers',()=>{
 const m=manifest();
 assert.throws(()=>validateWriterBManifest({...m,
  runtimeDependencies:{taskXmlSha256:null,consumers:[]}}),
  {code:'WRITER_B_ENTRYPOINT_CONSUMER_MISSING_STOP'});
 assert.throws(()=>validateWriterBManifest({...m,
  runtimeDependencies:{taskXmlSha256:'2'.repeat(64),consumers:[
   {...m.runtimeDependencies.consumers[0],path:'E:\\outside\\not-allowed.vbs'}]}}),
  {code:'WRITER_B_RUNTIME_CONSUMER_STOP'});
 const unrelatedFeature={...m,files:[m.files[1]],
  runtimeDependencies:{taskXmlSha256:null,consumers:[]}};
 assert.equal(validateWriterBManifest(unrelatedFeature),unrelatedFeature);
});

test('GitHub B Issue authenticates private owner, exact id and raw manifest hash',()=>{
 const a=authFixture();const ok=authorizeWriterBIssue(a);
 assert.equal(ok.manifest.files.length,3);
 assert.equal(ok.requestId,RID);
 assert.equal(Object.isFrozen(ok.manifest),true);
 assert.equal(Object.isFrozen(ok.manifest.files[0]),true);
 assert.throws(()=>authorizeWriterBIssue({...a,manifestBytes:Buffer.from('{}')}),
  {code:'WRITER_B_MANIFEST_HASH_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,env:{...a.env,GITHUB_RUN_ATTEMPT:'2'}}),
  {code:'WRITER_B_ISSUE_AUTH_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,event:{...a.event,
  issue:{...a.event.issue,labels:[]}}}),{code:'WRITER_B_ISSUE_AUTH_STOP'});
 assert.throws(()=>authorizeWriterBIssue({...a,event:{...a.event,
  issue:{...a.event.issue,body:JSON.stringify({...a.request,
    approvalManifestPath:'../../unapproved.json'})}}}),
  {code:'WRITER_B_REQUEST_CONTRACT_STOP'});
});

function scopedPreparation(count=10){
 const m=manifest();
 m.files=Array.from({length:count},(_,i)=>({
  path:i===0?'scripts/pc-writer/run-local.mjs':`lib/fixture-writer-${i}.mjs`,
  change:i%3===1?'A':'M',beforeSha256:i%3===1?null:H('before-'+i),
  afterSha256:H('after-'+i)
 }));
 const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-fixture-preimage-20261203',
  chatId:'chat-fixture-writer',operation:'writer-install-preimage-readonly',
  sourceRepository:SOURCE_REPO,sourceBranch:m.sourceBranch,sourceSha:m.candidateSourceSha,
  preimageManifestPath:'approvals/writer-preimage/fixture-writer.json',
  preimageManifestSha256:H('scope')};
 const effect={preimageRequestId:request.requestId,candidateSourceSha:m.candidateSourceSha,
  sourceBranch:m.sourceBranch,files:m.files.map(({path,change,afterSha256})=>({path,change,afterSha256}))};
 const result={status:'PASS',code:'WRITER_APPROVED_PREIMAGE_READONLY',
  operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,
  sourceRoot:'projects/zgmini-earnings-history-pc-release',sourceRootAbsolute:m.sourceRoot,
  sourceHead:m.baseHead,approvedConfigSource:m.baseConfigSourceSha,
  r6Config:{status:'PASS',configSha256:H('config')},
  scopedPreimage:{manifestPath:request.preimageManifestPath,
   manifestSha256:request.preimageManifestSha256,files:m.files.map(f=>({
    path:f.path,expectedEffect:f.change,exists:f.change==='M',sha256:f.beforeSha256,
    state:f.change==='M'?'PRESENT':'ABSENT',trackedDirty:f.change==='M'?false:null,
    existingAdditionCollision:false
   }))}};
 const ledger={payloadSha:H(JSON.stringify(request)),report:{
  schema:'ZGMINI_PC_RESULT_V1',requestId:request.requestId,chatId:request.chatId,
  controlRepository:CONTROL_REPO,sourceRepository:SOURCE_REPO,
  requestedSourceSha:request.sourceSha,sourceBranch:request.sourceBranch,
  operation:request.operation,actualExecutionSha:A,status:'PASS',
  code:result.code,protectedStateUnchanged:true,operationalWrites:0,providerCalls:0,d1Writes:0,result}};
 const observed={sourceRoot:m.sourceRoot,head:m.baseHead,configSource:m.baseConfigSourceSha,
  originalConfigSha256:H('config'),targetPathsClean:true,
  beforeSha256:Object.fromEntries(m.files.map(f=>[f.path,f.beforeSha256]))};
 return {request,ledger,effect,observed,m};
}
test('scoped local preparation supports 1, 4, 10 and 32 exact files without granting execution',()=>{
 for(const count of [1,4,10,32]){
  const x=scopedPreparation(count),bound=bindWriterBPreimage(x);
  assert.deepEqual(bound.files,x.m.files);
  assert.equal(validateWriterBPreparedEffect(x.m,x.effect,bound),x.m);
  assert.throws(()=>assertAuthenticatedWriterBIssue(x.m),{code:'WRITER_B_UNVERIFIED_ISSUE_STOP'});
 }
});
for(const [name,edit,code] of [
 ['payload drift',x=>x.ledger.payloadSha=H('wrong'),'RECEIPT'],
 ['redacted public summary',x=>delete x.ledger.report.result,'RECEIPT'],
 ['wrong execution operation',x=>x.ledger.report.operation='core-status','RECEIPT'],
 ['unknown protection',x=>x.ledger.report.protectedStateUnchanged=null,'RECEIPT'],
 ['wrong scope hash',x=>x.ledger.report.result.scopedPreimage.manifestSha256=H('wrong'),'RECEIPT'],
 ['wrong source',x=>x.effect.candidateSourceSha=A,'EFFECT'],
 ['wrong request',x=>x.effect.preimageRequestId='pc-other-request','EFFECT'],
 ['wrong config',x=>x.observed.originalConfigSha256=H('changed'),'BASE'],
 ['head drift',x=>x.observed.head=B,'BASE'],
 ['dirty target',x=>x.observed.targetPathsClean=false,'BASE'],
 ['missing file',x=>x.ledger.report.result.scopedPreimage.files.pop(),'EFFECT'],
 ['duplicate file',x=>x.effect.files[2]=x.effect.files[0],'FILESET'],
 ['dirty original',x=>x.ledger.report.result.scopedPreimage.files[0].trackedDirty=true,'FILE_STATE'],
 ['addition already present',x=>x.ledger.report.result.scopedPreimage.files[1].exists=true,'FILE_STATE'],
 ['changed current bytes',x=>x.observed.beforeSha256[x.effect.files[0].path]=H('different'),'FILE_DRIFT'],
 ['noop replacement',x=>x.effect.files[0].afterSha256=x.m.files[0].beforeSha256,'FILE_DRIFT'],
])test('scoped local preparation rejects '+name,()=>{
 const x=scopedPreparation();edit(x);
 assert.throws(()=>bindWriterBPreimage(x),{code:'WRITER_B_PREIMAGE_'+code+'_STOP'});
});

test('Base-only observation cannot replace authoritative file binding',()=>{
 const x=scopedPreparation();
 const {result}=validateWriterBPreimageReceipt(x);
 const {beforeSha256,...early}=x.observed;
 assert.equal(assertWriterBPreimageBase(result,early),undefined);
 assert.throws(()=>bindWriterBPreimage({...x,observed:early}),
  {code:'WRITER_B_PREIMAGE_BASE_STOP'});
 assert.deepEqual(bindWriterBPreimage(x).files,x.m.files);
});
for(const [name,mutate] of [
 ['source root',(_r,o)=>o.sourceRoot='wrong'],
 ['original root',r=>r.sourceRoot='wrong'],
 ['original absolute root',r=>r.sourceRootAbsolute='wrong'],
 ['head',(_r,o)=>o.head=B],
 ['config source',(_r,o)=>o.configSource=B],
 ['original head identity',r=>r.sourceHead=B],
 ['config digest',(_r,o)=>o.originalConfigSha256=H('changed')],
 ['config status',r=>r.r6Config.status='UNKNOWN'],
 ['invalid config digest',r=>r.r6Config.configSha256='wrong'],
])test('early and authoritative Base guards reject '+name,()=>{
 const x=scopedPreparation();
 const {result}=validateWriterBPreimageReceipt(x);
 mutate(result,x.observed);
 assert.throws(()=>assertWriterBPreimageBase(result,x.observed),
  {code:'WRITER_B_PREIMAGE_BASE_STOP'});
 assert.throws(()=>bindWriterBPreimage(x),{code:'WRITER_B_PREIMAGE_BASE_STOP'});
});
test('fresh full binding catches a Base change after early success',()=>{
 const x=scopedPreparation();
 assertWriterBPreimageBase(validateWriterBPreimageReceipt(x).result,x.observed);
 x.observed.head=B;
 assert.throws(()=>bindWriterBPreimage(x),{code:'WRITER_B_PREIMAGE_BASE_STOP'});
});

test('prepared manifest rejects unrelated effect or replaced original hash',()=>{
 const x=scopedPreparation(),bound=bindWriterBPreimage(x);
 const changed=structuredClone(x.m);changed.files[0].beforeSha256=H('unapproved');
 assert.throws(()=>validateWriterBPreparedEffect(changed,x.effect,bound),
  {code:'WRITER_B_PREPARED_EFFECT_STOP'});
 const wrongBase={...x.m,baseHead:B,baseConfigSourceSha:B};
 assert.throws(()=>validateWriterBPreparedEffect(wrongBase,x.effect,bound),
  {code:'WRITER_B_PREPARED_BASE_STOP'});
 const altered=structuredClone(x.m);altered.files[0].afterSha256=H('unapproved');
 assert.throws(()=>validateWriterBPreparedEffect(altered,x.effect,bound),
  {code:'WRITER_B_PREPARED_EFFECT_STOP'});
});

test('real W01 preparation effect binds the immutable 10-file A scope without granting B',async()=>{
 const fs=await import('node:fs');
 const e=JSON.parse(fs.readFileSync(new URL('../approvals/writer-effects/w01-inflation30-1832.json',import.meta.url)));
 const {validatePreimageApproval}=await import('../controller/preimage-manifest-contract.mjs');
 const scope=validatePreimageApproval(fs.readFileSync(new URL('../'+e.preimageManifestPath,import.meta.url)),{
  expectedSha256:e.preimageManifestSha256,manifestPath:e.preimageManifestPath});
 const request={sourceRepository:e.sourceRepository,sourceBranch:e.sourceBranch,sourceSha:e.candidateSourceSha,
  requestId:e.preimageRequestId,preimageManifestPath:e.preimageManifestPath,preimageManifestSha256:e.preimageManifestSha256};
 assert.equal(e.files.length,10);assert.equal(e.files.filter(f=>f.change==='A').length,3);
 assert.equal(validateWriterBPreparationEffect(e,{request,issueNumber:5437,scope}),e);
 assert.throws(()=>assertAuthenticatedWriterBIssue(e),{code:'WRITER_B_UNVERIFIED_ISSUE_STOP'});
 const extra=structuredClone(e);extra.files[0].path='lib/unapproved.mjs';
 assert.throws(()=>validateWriterBPreparationEffect(extra,{request,issueNumber:5437,scope}),{code:'WRITER_B_PREPARATION_SCOPE_STOP'});
 assert.throws(()=>validateWriterBPreparationEffect(e,{request,issueNumber:5438,scope}),{code:'WRITER_B_PREPARATION_EFFECT_STOP'});
});
test('preparation rejects a different actual Controller execution identity',()=>{
 const x=scopedPreparation();
 x.effect.preimageExecutionSha='c'.repeat(40);
 assert.throws(()=>bindWriterBPreimage(x),{code:'WRITER_B_PREIMAGE_RECEIPT_STOP'});
});

function independentFixture(){
 const x=scopedPreparation();
 const aRequest=x.request,aScope={manifestPath:aRequest.preimageManifestPath,
  manifestSha256:aRequest.preimageManifestSha256,files:x.effect.files.map(({path,change})=>({path,change}))};
 const e={schema:'ZGMINI_WRITER_B_PREPARATION_EFFECT_V1',status:'PREPARATION_ONLY',
  sourceRepository:SOURCE_REPO,sourceBranch:aRequest.sourceBranch,candidateSourceSha:aRequest.sourceSha,
  preimageIssueNumber:5437,preimageRequestId:aRequest.requestId,
  preimageManifestPath:aRequest.preimageManifestPath,preimageManifestSha256:aRequest.preimageManifestSha256,
  preimageExecutionSha:A,files:x.effect.files,protectedPaths:x.m.protectedFiles.map(f=>f.path)};
 const effectBytes=Buffer.from(JSON.stringify(e));
 const body={schema:INDEPENDENT_WRITER_REQUEST_SCHEMA,requestId:RID,chatId:CID,
  operation:OPERATION,controlRepository:CONTROL_REPO,preimageIssueNumber:5437,effectSha256:sha256(effectBytes)};
 const owner={id:327938088,login:'ansqhd5774-Choi'};
 return {repository:{id:1442936296,full_name:CONTROL_REPO,private:false,owner},identity:owner,
  controlSha:A,issue:{number:9999,user:owner,title:ISSUE_TITLE,state:'open',
   labels:[{name:'pc-maintenance'},{name:'pc-independent'},{name:ISSUE_LABEL}],body:JSON.stringify(body)},
  aRequest,aScope,effectBytes,ledger:x.ledger,observed:x.observed,manifest:x.m};
}
test('independent B authenticates the exact Owner effect and derives the complete local manifest from the saved A receipt',()=>{
 const x=independentFixture(),a=authorizeIndependentScopedWriter(x);
 assert.equal(a.manifest.files.length,10);
 assert.equal(a.effectSha256,sha256(x.effectBytes));
 assert.equal(a.manifestSha256,sha256(Buffer.from(JSON.stringify(x.manifest))));
 assert.doesNotThrow(()=>assertAuthenticatedWriterBIssue(a));
});
for(const [name,edit] of [
 ['wrong viewer',x=>x.identity={...x.identity,id:1}],
 ['wrong repository',x=>x.repository.id++],
 ['wrong author',x=>x.issue.user={...x.issue.user,id:1}],
 ['closed issue',x=>x.issue.state='closed'],
 ['missing independent label',x=>x.issue.labels.pop()&&x.issue.labels.pop()],
 ['unapproved drain',x=>x.issue.labels.push({name:EXTENDED_DRAIN_LABEL})],
 ['arbitrary source command',x=>x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),command:'any'})],
 ['effect drift',x=>x.effectBytes=Buffer.from('{}')],
 ['wrong original A',x=>x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),preimageIssueNumber:5438})],
 ['unverified A',x=>delete x.ledger.report.result],
 ['original config drift',x=>x.observed.originalConfigSha256=H('drift')],
 ['original byte drift',x=>x.manifest.files[0].beforeSha256=H('drift')],
 ['additional protected file',x=>x.manifest.protectedFiles.push({path:'lib/other.mjs',sha256:H('x')})],
 ['extra effect file',x=>x.manifest.files.push({...x.manifest.files[0],path:'lib/other.mjs'})],
 ['unauthorized source',x=>x.manifest.candidateSourceSha=A],
 ['provider write',x=>x.manifest.allowProviderCalls=true],
])test('independent B rejects '+name,()=>{
 const x=independentFixture();edit(x);assert.throws(()=>authorizeIndependentScopedWriter(x),/^Error: WRITER_B_/);
});
test('independent envelope alone grants no install authority',()=>{
 const x=independentFixture();
 assert.throws(()=>assertAuthenticatedWriterBIssue(readIndependentWriterRequest(x)),{code:'WRITER_B_UNVERIFIED_ISSUE_STOP'});
});

function independentInsertFixture(){
 const x=independentFixture(),effect=JSON.parse(x.effectBytes),patch={candidateSha256:H('candidate-main'),
  insertions:[{anchor:'const stable=1;',position:'after',text:'// approved feature only\n'}]};
 Object.assign(effect.files[0],patch);Object.assign(x.manifest.files[0],structuredClone(patch));
 x.effectBytes=Buffer.from(JSON.stringify(effect));
 x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes)});
 return x;
}
test('insert-only effects may derive AFTER privately from protected A without caller-known operational hashes',()=>{
 const x=independentInsertFixture(),effect=JSON.parse(x.effectBytes),file=effect.files[0];
 file.afterSha256=null;x.observed.afterSha256={[file.path]:x.manifest.files[0].afterSha256};
 x.effectBytes=Buffer.from(JSON.stringify(effect));x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes)});
 const authorization=authorizeIndependentScopedWriter(x);
 assert.match(authorization.manifest.files[0].afterSha256,/^[a-f0-9]{64}$/);
 assert.ok(Object.isFrozen(authorization.manifest.files[0].insertions));
});
test('derived AFTER cannot be missing, malformed or used for whole replacement',()=>{
 for(const after of [undefined,{}, {'scripts/pc-writer/run-local.mjs':'not-a-sha'}]){
  const x=independentInsertFixture(),e=JSON.parse(x.effectBytes);e.files[0].afterSha256=null;x.observed.afterSha256=after;
  x.effectBytes=Buffer.from(JSON.stringify(e));x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes)});
  assert.throws(()=>authorizeIndependentScopedWriter(x),/^Error: WRITER_B_/);
 }
 const x=independentFixture(),e=JSON.parse(x.effectBytes);e.files[0].afterSha256=null;
 x.effectBytes=Buffer.from(JSON.stringify(e));x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes)});
 assert.throws(()=>authorizeIndependentScopedWriter(x),/^Error: WRITER_B_/);
});
test('independent scoped B accepts mixed historical replacement/addition and insert-only without changing the envelope',()=>{
 const x=independentInsertFixture(),a=authorizeIndependentScopedWriter(x);
 assert.equal(a.manifest.files.length,10);assert.equal(a.manifest.files[0].insertions.length,1);
 assert.ok(Object.isFrozen(a.manifest.files[0].insertions[0]));
 assert.equal(Object.hasOwn(a.manifest.files[1],'insertions'),false);
 assert.equal(a.manifest.files[0].beforeSha256,x.observed.beforeSha256[a.manifest.files[0].path]);
});
for(const [name,change] of [
 ['removed insertion metadata',x=>{delete x.manifest.files[0].insertions;delete x.manifest.files[0].candidateSha256;}],
 ['changed candidate',x=>x.manifest.files[0].candidateSha256=H('different candidate')],
 ['changed insertion text',x=>x.manifest.files[0].insertions[0].text='// unapproved\n'],
 ['changed original',x=>x.manifest.files[0].beforeSha256=H('different before')],
])test('insert-only scoped B rejects '+name,()=>{
 const x=independentInsertFixture();change(x);assert.throws(()=>authorizeIndependentScopedWriter(x),/^Error: WRITER_B_/);
});
test('insert-only effects reject additions, unknown executable fields and ambiguous contracts',()=>{
 for(const mutate of [e=>e.files[1].insertions=[{anchor:'x',position:'after',text:'x\n'}],
  e=>e.files[0].command='execute',e=>delete e.files[0].candidateSha256,
  e=>e.files[0].insertions[0].position='replace']){
  const x=independentInsertFixture(),e=JSON.parse(x.effectBytes);mutate(e);x.effectBytes=Buffer.from(JSON.stringify(e));
  x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes)});
  assert.throws(()=>authorizeIndependentScopedWriter(x),/^Error: WRITER_B_/);
 }
});

test('explicit restored replan is sealed only for the exact original effect and freshly derived manifest',()=>{
 const x=independentFixture(),original='33333333-3333-4333-8333-333333333333';
 const body={...JSON.parse(x.issue.body),schema:'ZGMINI_PC_WRITER_INDEPENDENT_B_REPLAN_V1',
  replanFromIssueNumber:5716,replanFromRequestId:original};
 x.issue.body=JSON.stringify(body);
 const proof={requestId:original,issueNumber:5716,effectSha256:body.effectSha256,
  manifestSha256:sha256(Buffer.from(JSON.stringify(x.manifest)))};
 assert.throws(()=>authorizeIndependentScopedWriter(x),{code:'WRITER_B_REPLAN_ORIGINAL_EVIDENCE_STOP'});
 for(const patch of [{requestId:body.requestId},{issueNumber:5717},{effectSha256:H('wrong')},{manifestSha256:H('drift')}]){
  assert.throws(()=>authorizeIndependentScopedWriter({...x,restoredWriterReplan:{...proof,...patch}}),{code:'WRITER_B_REPLAN_ORIGINAL_EVIDENCE_STOP'});
 }
 const a=authorizeIndependentScopedWriter({...x,restoredWriterReplan:proof});
 assert.equal(a.restoredRequestId,original);
 assert.doesNotThrow(()=>assertAuthenticatedWriterBIssue(a));
});

test('#5871 preparation Base exact guard diagnostics retain original STOP',()=>{
 for(const [edit,guardCheck] of [[x=>x.observed.head=B,'BASE_HEAD_DRIFT'],[x=>x.observed.configSource=B,'BASE_CONFIG_SOURCE_DRIFT'],[x=>x.observed.originalConfigSha256=H('different'),'BASE_CONFIG_HASH_DRIFT'],[x=>delete x.observed.beforeSha256,'BASE_FILE_MAP'],[x=>x.observed.beforeSha256={},'BASE_FILE_COUNT'],[x=>x.observed.targetPathsClean=false,'BASE_TARGET_CLEAN']]){
  const x=scopedPreparation();edit(x);assert.throws(()=>bindWriterBPreimage(x),{code:'WRITER_B_PREIMAGE_BASE_STOP',guardCheck});
 }
});

test('#5871 open A requires exact original terminal protected receipt',()=>{
 const x=scopedPreparation();Object.assign(x.ledger.report,{lastPass:'ALLOWLISTED_OPERATION_COMPLETED',firstFail:null,exitCode:0,finishedAt:'2026-12-04T00:00:00Z',protectedBeforeSha256:H('protected'),protectedAfterSha256:H('protected')});
 assert.doesNotThrow(()=>assertCompletedOpenWriterA(x));
 for(const edit of [y=>delete y.ledger.report.finishedAt,y=>y.ledger.report.status='STATE_UNKNOWN',y=>y.ledger.report.firstFail='FAILED',y=>y.ledger.report.exitCode=1,y=>y.ledger.report.protectedAfterSha256=H('changed'),y=>y.ledger.report.reused=true,y=>delete y.ledger.report.result,y=>y.ledger.payloadSha=H('other')]){
  const y=structuredClone(x);edit(y);assert.throws(()=>assertCompletedOpenWriterA(y),/^Error: WRITER_B_PREIMAGE_RECEIPT_STOP|^Error: WRITER_B_PREPARATION_A_COMPLETION_UNVERIFIED_STOP/);
 }
});

test('#5871 equivalent tree and exact reversible config source permit a fresh base, never a changed file',()=>{
 const x=scopedPreparation(),{result}=validateWriterBPreimageReceipt(x);
 const oldConfig=Buffer.from(JSON.stringify({source:A,feature:true}));
 const currentConfigBytes=Buffer.from(JSON.stringify({source:B,feature:true}));
 result.coreTaskSourceLinked=true;result.sourceIdentityConsistent=true;
 result.r6Config.configSha256=sha256(oldConfig);
 Object.assign(x.observed,{head:B,configSource:B,originalConfigSha256:sha256(currentConfigBytes)});
 const opts={currentConfigBytes,readTree:()=> 'd'.repeat(40)};
 assert.throws(()=>bindWriterBPreimage(x),{guardCheck:'BASE_HEAD_DRIFT'});
 assert.equal(attestEquivalentWriterBBase(result,x.observed,opts),true);
 const bound=bindWriterBPreimage(x);assert.equal(bound.baseHead,B);assert.equal(bound.baseConfigSourceSha,B);
 assert.throws(()=>bindWriterBPreimage({...x,observed:{...x.observed}}),{guardCheck:'BASE_HEAD_DRIFT'});
 const original=x.observed.beforeSha256[x.effect.files[0].path];
 x.observed.beforeSha256[x.effect.files[0].path]=H('changed target');
 assert.throws(()=>bindWriterBPreimage(x),{code:'WRITER_B_PREIMAGE_FILE_DRIFT_STOP'});
 x.observed.beforeSha256[x.effect.files[0].path]=original;
 assert.equal(attestEquivalentWriterBBase(result,x.observed,{...opts,readTree:h=>h}),false);
 assert.throws(()=>bindWriterBPreimage(x),{guardCheck:'BASE_HEAD_DRIFT'});
 const changed=Buffer.from(JSON.stringify({source:B,feature:false}));
 x.observed.originalConfigSha256=sha256(changed);
 assert.equal(attestEquivalentWriterBBase(result,x.observed,{...opts,currentConfigBytes:changed}),false);
 assert.throws(()=>bindWriterBPreimage(x),{guardCheck:'BASE_HEAD_DRIFT'});
});

function bootstrapApprovalFixture(){
 const x=independentFixture(),paths=['scripts/pc-writer/local-cycle.mjs','scripts/pc-writer/run-local.mjs','scripts/pc-writer/core-release-launcher.mjs','scripts/pc-writer/core-release-approval.mjs'];
 const result=x.ledger.report.result;
 x.aScope.files=paths.map(path=>({path,change:'M'}));
 result.scopedPreimage.files=paths.map(path=>({path,expectedEffect:'M',exists:true,state:'PRESENT',trackedDirty:false,sha256:H(path)}));
 x.observed.beforeSha256=Object.fromEntries(paths.map(path=>[path,H(path)]));
 Object.assign(x.observed,{treeOid:'d'.repeat(40),originalTaskDefinitionSha256:H('task'),launcherProofSha256:H('launcher-proof'),closureSha256:H('closure'),executionConfigSha256:H('execution-config')});
 x.aIssue={number:5437,state:'closed',title:'pc-job',user:x.identity,labels:[{name:'pc-job'}],body:JSON.stringify(x.aRequest)};
 const scope='PC_WRITER_INITIAL_RELEASE_REGISTRATION_ONLY';
 x.manifest={schema:'ZGMINI_WRITER_CORE_BOOTSTRAP_MANIFEST_V1',scope,sourceRoot:result.sourceRootAbsolute,initialSourceSha:result.sourceHead,initialTreeOid:x.observed.treeOid,configBeforeSha256:x.observed.originalConfigSha256,taskXmlSha256:x.observed.originalTaskDefinitionSha256,launcherProofSha256:x.observed.launcherProofSha256,closureSha256:x.observed.closureSha256,executionConfigSha256:x.observed.executionConfigSha256,sourceFiles:paths.map(path=>({path,sha256:H(path)})),allowTaskDefinitionChanges:false,allowProviderCalls:false,allowDbChanges:false,allowD1Writes:false,allowOtherSourceChanges:false};
 x.effect={schema:'ZGMINI_WRITER_CORE_BOOTSTRAP_EFFECT_V1',status:'PREPARATION_ONLY',scope,sourceRepository:SOURCE_REPO,sourceBranch:x.aRequest.sourceBranch,candidateSourceSha:x.aRequest.sourceSha,preimageIssueNumber:5437,preimageRequestId:x.aRequest.requestId,preimageManifestPath:x.aRequest.preimageManifestPath,preimageManifestSha256:x.aRequest.preimageManifestSha256,preimageExecutionSha:A,preparedManifestSha256:null};
 x.bind=()=>{x.manifestBytes=Buffer.from(JSON.stringify(x.manifest));x.effect.preparedManifestSha256=sha256(x.manifestBytes);x.effectBytes=Buffer.from(JSON.stringify(x.effect));x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes)});};
 x.bind();return x;
}
test('initial registration uses exact independent owner envelope and protected A with separate immutable grant',()=>{
 const x=bootstrapApprovalFixture(),a=authorizeIndependentCoreBootstrap(x);
 assert.equal(a.manifest.initialSourceSha,x.observed.head);
 assert.equal(a.manifestSha256,sha256(x.manifestBytes));
 assert.equal(assertAuthenticatedCoreBootstrap(a),a);
 assert.ok(Object.isFrozen(a.manifest.sourceFiles[0]));
 assert.throws(()=>assertAuthenticatedWriterBIssue(a),{code:'WRITER_B_UNVERIFIED_ISSUE_STOP'});
 assert.throws(()=>assertAuthenticatedCoreBootstrap({...a}),{code:'WRITER_BOOTSTRAP_UNVERIFIED_ISSUE_STOP'});
 assert.throws(()=>authorizeIndependentScopedWriter(x),{code:'WRITER_B_PREPARATION_EFFECT_STOP'});
});
test('legacy four-file overlay cannot grant bootstrap',()=>{
 const x=independentFixture();
 const a=authorizeIndependentScopedWriter(x);
 assert.throws(()=>assertAuthenticatedCoreBootstrap(a),{code:'WRITER_BOOTSTRAP_UNVERIFIED_ISSUE_STOP'});
});
for(const [name,edit] of [
 ['wrong owner',x=>x.identity={...x.identity,id:1}],
 ['redacted A',x=>delete x.ledger.report.result],
 ['wrong A issue',x=>x.aIssue.number++],
 ['open uncompleted A',x=>x.aIssue.state='open'],
 ['unbound private manifest',x=>x.manifestBytes=Buffer.from('{}')],
 ['changed source',x=>{x.manifest.initialSourceSha='f'.repeat(40);x.bind()}],
 ['changed task',x=>x.observed.originalTaskDefinitionSha256=H('other task')],
 ['changed launcher proof',x=>x.observed.launcherProofSha256=H('other launcher')],
 ['changed closure',x=>x.observed.closureSha256=H('other closure')],
 ['changed execution config',x=>x.observed.executionConfigSha256=H('other config')],
 ['changed file bytes',x=>x.observed.beforeSha256[x.manifest.sourceFiles[0].path]=H('wrong')],
 ['duplicate source file',x=>{x.manifest.sourceFiles[1]={...x.manifest.sourceFiles[0]};x.bind()}],
 ['Task mutation',x=>{x.manifest.allowTaskDefinitionChanges=true;x.bind()}],
 ['provider mutation',x=>{x.manifest.allowProviderCalls=true;x.bind()}],
 ['other source mutation',x=>{x.manifest.allowOtherSourceChanges=true;x.bind()}],
 ['unapproved manifest field',x=>{x.manifest.command='anything';x.bind()}],
])test('bootstrap rejects '+name,()=>{
 const x=bootstrapApprovalFixture();edit(x);
 assert.throws(()=>authorizeIndependentCoreBootstrap(x),/^Error: WRITER_/);
});

async function authenticatedBootstrapTransaction(t){
 const fs=await import('node:fs'),os=await import('node:os'),path=await import('node:path');
 const {applyAuthenticatedReleaseBootstrap}=await import('./release-activation-journal.mjs');
 const x=bootstrapApprovalFixture(),raw=Buffer.from(JSON.stringify({source:x.manifest.initialSourceSha,enabled:true,collectionTarget:'pc'})+'\n');
 const h=sha256(raw);
 x.ledger.report.result.r6Config.configSha256=h;
 x.observed.originalConfigSha256=h;x.manifest.configBeforeSha256=h;x.bind();
 const auth=authorizeIndependentCoreBootstrap(x),m=auth.manifest;
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'zgmini-auth-bootstrap-')));
 const journalRoot=path.join(root,'writer-b-install-once'),dir=path.join(journalRoot,auth.requestId),journal=path.join(dir,'journal.jsonl'),sharedLock=path.join(root,'writer-source-install.lock'),configPath=path.join(root,'config.json');
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(configPath,raw);
 const fd=fs.openSync(sharedLock,'wx');fs.writeSync(fd,auth.requestId);fs.fsyncSync(fd);
 t.after(()=>{fs.closeSync(fd);fs.rmSync(root,{recursive:true,force:true})});
 const phases=['CLAIMED','CLAIMED','BACKED_UP','RELEASE_BOOTSTRAP_STAGE_INTENT','RELEASE_SOURCE_STAGED'];
 fs.writeFileSync(journal,phases.map((v,i)=>JSON.stringify({[i?'phase':'status']:v})).join('\n')+'\n');
 const proof={requestId:auth.requestId,manifestSha256:auth.manifestSha256,source:m.initialSourceSha,treeOid:m.initialTreeOid,configBeforeSha256:m.configBeforeSha256,taskXmlSha256:m.taskXmlSha256,launcherProofSha256:m.launcherProofSha256,closureSha256:m.closureSha256,executionConfigSha256:m.executionConfigSha256,authorizedNow:true,scopeVerified:true,launcherInstalledVerified:true,releaseClosureVerified:true,taskBindingVerified:true};
 const args={auth,journalRoot,sharedLock,fd,configPath,expected:raw,readNativeProof:()=>({...proof})};
 const apply=(over={})=>applyAuthenticatedReleaseBootstrap({...args,...over});
 return {fs,raw,auth,proof,args,journal,configPath,sharedLock,apply};
}
test('authenticated bootstrap grant composes actual journal and configuration replacement',async t=>{
 const f=await authenticatedBootstrapTransaction(t);
 const r=f.apply();assert.equal(r.observation,'AFTER_CONFIG_OBSERVED');
 assert.deepEqual(JSON.parse(f.fs.readFileSync(f.configPath)),{...JSON.parse(f.raw),sourceActivation:r.receiptSha256});
 assert.equal(JSON.parse(f.fs.readFileSync(f.journal,'utf8').trimEnd().split('\n').at(-1)).intent.manifestSha256,f.auth.manifestSha256);
 assert.throws(()=>f.apply(),{code:'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP'});
});
test('authenticated transaction rejects copied or legacy grant without touching files',async t=>{
 const f=await authenticatedBootstrapTransaction(t),before=f.fs.readFileSync(f.journal);
 for(const auth of [{...f.auth},authorizeIndependentScopedWriter(independentFixture())]){
  assert.throws(()=>f.apply({auth}),{code:'WRITER_BOOTSTRAP_UNVERIFIED_ISSUE_STOP'});
 }
 assert.deepEqual(f.fs.readFileSync(f.configPath),f.raw);assert.deepEqual(f.fs.readFileSync(f.journal),before);
});
test('native launcher, closure, task binding and digest mismatch refuse before durable intent',async t=>{
 const f=await authenticatedBootstrapTransaction(t),before=f.fs.readFileSync(f.journal);
 for(const changes of [{launcherInstalledVerified:false},{releaseClosureVerified:false},{taskBindingVerified:false},{treeOid:'f'.repeat(40)},{launcherProofSha256:H('wrong')},{requestId:'other-request'},{authorizedNow:false}]){
  assert.throws(()=>f.apply({readNativeProof:()=>({...f.proof,...changes})}),{code:'WRITER_BOOTSTRAP_NATIVE_PROOF_UNVERIFIED'});
 }
 assert.deepEqual(f.fs.readFileSync(f.journal),before);assert.deepEqual(f.fs.readFileSync(f.configPath),f.raw);
});
test('native proof revocation after journal intent does not replace config',async t=>{
 const f=await authenticatedBootstrapTransaction(t);let n=0;
 assert.throws(()=>f.apply({readNativeProof:()=>({...f.proof,authorizedNow:++n===1})}),{code:'WRITER_BOOTSTRAP_NATIVE_PROOF_UNVERIFIED'});
 assert.deepEqual(f.fs.readFileSync(f.configPath),f.raw);
 assert.equal(JSON.parse(f.fs.readFileSync(f.journal,'utf8').trimEnd().split('\n').at(-1)).phase,'RELEASE_BOOTSTRAP_INTENT');
 assert.throws(()=>f.apply(),{code:'WRITER_ACTIVATION_ALREADY_RECORDED_STOP'});
});
test('authenticated bootstrap rejects wrong lock descriptor before recording intent',async t=>{
 const f=await authenticatedBootstrapTransaction(t),before=f.fs.readFileSync(f.journal),other=f.fs.openSync(f.configPath,'r');
 try{assert.throws(()=>f.apply({fd:other}),{code:'WRITER_ACTIVATION_LOCK_OWNER_STOP'})}finally{f.fs.closeSync(other)}
 assert.deepEqual(f.fs.readFileSync(f.journal),before);assert.deepEqual(f.fs.readFileSync(f.configPath),f.raw);
});
