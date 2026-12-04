import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SINGLE_PC_WRITER as F,authorizeSinglePcWriterOwner,assertAuthenticatedWriterBIssue,authorizeWriterBIssue,authorizeScopedLocalWriter,readScopedLocalWriterRequest,
 SCOPED_LOCAL_WRITER_REQUEST_SCHEMA,sha256} from './contract.mjs';
import {validateLocalSinglePcContext,validateScopedPreparationIssue,singlePcWriterStopCode} from './single-pc-owner-once.mjs';
test('fixed local Writer diagnostics preserve actionable STOP without exposing file paths or messages',()=>{
 assert.equal(singlePcWriterStopCode({code:'ENOENT',path:'private-path',message:'private-value'}),'WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP');
 assert.equal(singlePcWriterStopCode({code:'EPERM'}),'WRITER_B_SINGLE_PC_REQUIRED_FILE_ACCESS_STOP');
 assert.equal(singlePcWriterStopCode({code:'PREIMAGE_STAGE_MANIFEST_HASH_STOP'}),'WRITER_B_PREIMAGE_STAGE_MANIFEST_HASH_STOP');
 assert.equal(singlePcWriterStopCode({code:'WRITER_B_PREPARATION_TASK_TRACE_STOP'}),'WRITER_B_PREPARATION_TASK_TRACE_STOP');
 assert.equal(singlePcWriterStopCode({code:'private/path',message:'private-value'}),'WRITER_B_SINGLE_PC_UNEXPECTED_STOP');
});
const repo='ansqhd5774-Choi/zgmini-pc-control',owner='ansqhd5774-Choi';
function fixture(){
 return {repository:{id:F.repositoryId,full_name:repo,private:false,owner:{id:F.ownerId}},
  identity:{id:F.ownerId,login:owner},controlSha:'a'.repeat(40),
  manifestBytes:fs.readFileSync(new URL('../'+F.manifestPath,import.meta.url)),
  issue:{number:5001,state:'open',title:F.title,user:{id:F.ownerId,login:owner},labels:[{name:F.label}],
   body:JSON.stringify({schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
    requestId:'1ddf2c65-423d-4e71-8259-d490366ec714',chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',
    operation:'pc-writer-source-install',controlRepository:repo,
    approvalManifestPath:F.manifestPath,approvalManifestSha256:F.manifestSha256})}};
}
test('single-PC local Owner seals only the already-approved exact four-file transaction',()=>{
 const a=authorizeSinglePcWriterOwner(fixture());assert.doesNotThrow(()=>assertAuthenticatedWriterBIssue(a));
 assert.equal(a.manifest.files.length,4);assert.equal(a.manifest.allowProviderCalls,false);
 assert.equal(a.manifest.allowDbChanges,false);assert.ok(Object.isFrozen(a.manifest.files[0]));
 assert.equal(a.issueNumber,5001);
});
for(const [name,edit] of [
 ['wrong repository id',x=>x.repository.id++],['wrong Owner repository',x=>x.repository.owner.id++],
 ['private repository',x=>x.repository.private=true],['wrong authenticated account',x=>x.identity.id++],
 ['wrong author',x=>x.issue.user.id++],['missing opt-in',x=>x.issue.labels=[]],
 ['wrong title',x=>x.issue.title='pc-writer-source-install'],['closed request',x=>x.issue.state='closed'],
 ['PR request',x=>x.issue.pull_request={}],['wrong manifest bytes',x=>x.manifestBytes=Buffer.from('{}')],
 ['retired request',x=>{const b=JSON.parse(x.issue.body);b.requestId='310c8035-7cbb-4158-afde-f759a95c852b';x.issue.body=JSON.stringify(b);}],
 ['extra command',x=>{const b=JSON.parse(x.issue.body);b.command='arbitrary';x.issue.body=JSON.stringify(b);}],
 ['different approval path',x=>{const b=JSON.parse(x.issue.body);b.approvalManifestPath='approvals/writer-updates/other.json';x.issue.body=JSON.stringify(b);}],
])test('single-PC Owner denies '+name,()=>{const x=fixture();edit(x);assert.throws(()=>authorizeSinglePcWriterOwner(x),/^Error: WRITER_B_/);});
test('legacy Private Issue admission is unchanged and rejects a Public Issue',()=>{
 const x=fixture();assert.throws(()=>authorizeWriterBIssue({manifestBytes:x.manifestBytes,
  env:{GITHUB_REPOSITORY:repo,GITHUB_EVENT_NAME:'issues',GITHUB_EVENT_ACTION:'opened',GITHUB_ACTOR:owner,GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:x.controlSha},
  event:{repository:x.repository,sender:x.identity,issue:{...x.issue,title:'pc-writer-source-install',labels:[{name:'pc-writer-b-install'}]}}}),/WRITER_B_ISSUE_AUTH_STOP/);
});
test('local route rejects Runner execution, different host and non-Windows before any work',()=>{
 assert.doesNotThrow(()=>validateLocalSinglePcContext({platform:'win32',hostname:'pc',env:{}}));
 for(const x of [{platform:'linux',hostname:'PC',env:{}},{platform:'win32',hostname:'DESKTOP-N62L0NG',env:{}},
  {platform:'win32',hostname:'PC',env:{RUNNER_NAME:'zgmini-pc-06'}},{platform:'win32',hostname:'PC',env:{GITHUB_ACTIONS:'true'}}]){
  assert.throws(()=>validateLocalSinglePcContext(x),/WRITER_B_SINGLE_PC_LOCAL_OPERATOR_STOP/);
 }
});

test('read-only preparation accepts only exact closed Owner A request, never a B issue',()=>{
 const x=fixture(),body={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-fixture-preimage-20261203',
  chatId:'chat-fixture',operation:'writer-install-preimage-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',
  sourceBranch:'main',sourceSha:'a'.repeat(40),preimageManifestPath:'approvals/writer-preimage/fixture-writer.json',
  preimageManifestSha256:'b'.repeat(64)};
 const issue={...x.issue,number:5437,title:'pc-job',state:'closed',labels:[{name:'pc-job'}],body:JSON.stringify(body)};
 const a={repository:x.repository,identity:x.identity,issue,number:5437};
 assert.deepEqual(validateScopedPreparationIssue(a),body);
 for(const change of [{title:F.title},{state:'open'},{user:{id:1,login:owner}},
  {body:JSON.stringify({...body,preimageManifestPath:'../../ledger.json'})},
  {body:JSON.stringify({...body,command:'anything'})}])
  assert.throws(()=>validateScopedPreparationIssue({...a,issue:{...issue,...change}}),/^Error: WRITER_B_PREPARATION_/);
});

function scopedBFixture(){
 const x=fixture(),e=JSON.parse(fs.readFileSync(new URL('../approvals/writer-effects/w01-inflation30-1832.json',import.meta.url)));
 const aRequest={sourceRepository:e.sourceRepository,sourceBranch:e.sourceBranch,
  sourceSha:e.candidateSourceSha,requestId:e.preimageRequestId,
  preimageManifestPath:e.preimageManifestPath,preimageManifestSha256:e.preimageManifestSha256};
 const aScope={manifestPath:e.preimageManifestPath,manifestSha256:e.preimageManifestSha256,
  files:e.files.map(({path,change})=>({path,change}))};
 const m=JSON.parse(x.manifestBytes);
 m.sourceBranch=e.sourceBranch;m.candidateSourceSha=e.candidateSourceSha;
 delete m.coreMaintenance;
 m.files=e.files.map(f=>({...f,beforeSha256:f.change==='A'?null:sha256(Buffer.from('before:'+f.path))}));
 m.protectedFiles=[];
 m.runtimeDependencies={taskXmlSha256:'b'.repeat(64),consumers:[{
  id:'core-launcher',kind:'LAUNCHER',path:'E:\\ZGmini\\data\\pc-writer\\archive-sidecar-r7\\run-original-then-archive.vbs',
  sha256:'c'.repeat(64),dependsOn:['scripts/pc-writer/run-local.mjs']}]};
 const effectBytes=Buffer.from(JSON.stringify(e)),manifestBytes=Buffer.from(JSON.stringify(m));
 const body={schema:SCOPED_LOCAL_WRITER_REQUEST_SCHEMA,
  requestId:'2ddf2c65-423d-4e71-8259-d490366ec714',chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',
  operation:'pc-writer-source-install',controlRepository:repo,
  preimageIssueNumber:e.preimageIssueNumber,effectSha256:sha256(effectBytes),
  approvalManifestSha256:sha256(manifestBytes)};
 return {...x,issue:{...x.issue,body:JSON.stringify(body)},effectBytes,manifestBytes,aRequest,aScope};
}
test('scoped local B binds exact W01 effect and complete manifest, retaining the old Owner identity',()=>{
 const x=scopedBFixture(),a=authorizeScopedLocalWriter(x);
 assert.doesNotThrow(()=>assertAuthenticatedWriterBIssue(a));
 assert.equal(a.manifest.files.length,10);
 assert.equal(a.manifestSha256,sha256(x.manifestBytes));
 assert.equal(a.manifestPath,null);
 assert.throws(()=>authorizeSinglePcWriterOwner(x),/^Error: WRITER_B_/);
});
test('existing local scoped B envelope also accepts the identical hash-bound insert metadata',()=>{
 const x=scopedBFixture(),effect=JSON.parse(x.effectBytes),manifest=JSON.parse(x.manifestBytes);
 const patch={candidateSha256:'c'.repeat(64),insertions:[{anchor:'existing anchor',position:'before',text:'// exact insertion\n'}]};
 Object.assign(effect.files[0],patch);Object.assign(manifest.files[0],structuredClone(patch));
 x.effectBytes=Buffer.from(JSON.stringify(effect));x.manifestBytes=Buffer.from(JSON.stringify(manifest));
 x.issue.body=JSON.stringify({...JSON.parse(x.issue.body),effectSha256:sha256(x.effectBytes),approvalManifestSha256:sha256(x.manifestBytes)});
 const auth=authorizeScopedLocalWriter(x);assert.equal(auth.manifest.files[0].candidateSha256,patch.candidateSha256);
 assert.ok(Object.isFrozen(auth.manifest.files[0].insertions));
});
for(const [name,edit] of [
 ['wrong owner',x=>x.identity.id++],
 ['wrong repo',x=>x.repository.id++],
 ['closed B',x=>x.issue.state='closed'],
 ['wrong label',x=>x.issue.labels=[{name:'pc-job'}]],
 ['wrong title',x=>x.issue.title='pc-job'],
 ['wrong A scope',x=>x.aScope.files.pop()],
 ['effect bytes changed',x=>x.effectBytes=Buffer.from('{}')],
 ['prepared manifest changed',x=>x.manifestBytes=Buffer.from('{}')],
 ['old consumed request',x=>{const b=JSON.parse(x.issue.body);b.requestId='310c8035-7cbb-4158-afde-f759a95c852b';x.issue.body=JSON.stringify(b);}],
 ['arbitrary command',x=>{const b=JSON.parse(x.issue.body);b.command='anything';x.issue.body=JSON.stringify(b);}],
 ['unapproved file despite matching prepared digest',x=>{const m=JSON.parse(x.manifestBytes);m.files[0].path='lib/unapproved.mjs';x.manifestBytes=Buffer.from(JSON.stringify(m));const b=JSON.parse(x.issue.body);b.approvalManifestSha256=sha256(x.manifestBytes);x.issue.body=JSON.stringify(b);}],
 ['unapproved extended pause',x=>x.issue.labels.push({name:'pc-writer-b-extended-drain-2400'})],
])test('scoped local B rejects '+name,()=>{
 const x=scopedBFixture();edit(x);
 assert.throws(()=>authorizeScopedLocalWriter(x),/^Error: WRITER_B_/);
});
test('A preparation result alone is never a scoped local B request',()=>{
 const x=scopedBFixture();
 x.issue.body=JSON.stringify({schema:'ZGMINI_SINGLE_PC_WRITER_PREPARATION_RESULT_V1',status:'PREPARED_NOT_AUTHORIZED'});
 assert.throws(()=>readScopedLocalWriterRequest(x),{code:'WRITER_B_SCOPED_REQUEST_STOP'});
});

import {collectScopedPreparationDiagnostics,safePreparationDiagnostics} from './windows-adapter.mjs';
import {applyApprovedInsertions} from './insert-only-patch.mjs';
test('scoped insert preparation checks composed operational AFTER, excluding unrelated Main imports',()=>{
 const file='scripts/pc-writer/local-cycle.mjs',dependency='scripts/pc-writer/approved-feature.mjs';
 const original=Buffer.from('const operatingOnly=1;\nconst anchor=1;\n');
 const candidate=Buffer.from("import './unrelated-missing-main.mjs';\nconst anchor=1;\n");
 const insertions=[{anchor:'const anchor=1;',position:'after',text:"await import('./approved-feature.mjs');\n"}];
 const composed=applyApprovedInsertions(original,insertions);
 const files=[{path:file,change:'M',afterSha256:sha256(composed),candidateSha256:sha256(candidate),insertions}];
 const ports={files,protectedPaths:[],previous:new Map([[file,{exists:true,state:'PRESENT',trackedDirty:false,sha256:sha256(original)}]]),
  readOriginal:()=>original,probeAddition:()=>null,readProtected:()=>original,readTask:()=>({}),
  readCandidate:()=>({inputs:new Map([[file,candidate]])}),existing:p=>{assert.equal(p,dependency);return true;}};
 assert.ok(collectScopedPreparationDiagnostics(ports).preparedReferences);
 files[0].afterSha256=null;
 assert.equal(collectScopedPreparationDiagnostics(ports).afterSha256[file],sha256(composed));
 files[0].afterSha256=sha256(composed);
 assert.equal(composed.toString().includes('operatingOnly'),true);
 assert.equal(composed.toString().includes('unrelated-missing-main'),false);
 let error;try{collectScopedPreparationDiagnostics({...ports,existing:()=>({available:false,reason:'NOT_FOUND'})});}catch(e){error=e;}
 assert.equal(error.code,'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP');assert.equal(error.diagnostic.dependencyPath,dependency);
 assert.throws(()=>collectScopedPreparationDiagnostics({...ports,readOriginal:()=>Buffer.from('changed original')}),{code:'WRITER_B_PREIMAGE_FILE_DRIFT_STOP'});
 files[0].insertions=[{...insertions[0],anchor:'missing anchor'}];
 assert.throws(()=>collectScopedPreparationDiagnostics(ports),{code:'WRITER_B_INSERT_ANCHOR_MATCH_STOP'});
});
import {verifyWriterBImportAvailability} from './import-availability.mjs';
test('#5513 independent diagnostic groups preserve primary stop and skip unverifiable M imports',()=>{
 const old=Buffer.from('export const old=1;'),good=Buffer.from("import './missing.mjs';"),missing=Buffer.from("import './not-proven.mjs';");
 const files=[{path:'lib/absent.mjs',change:'M',afterSha256:sha256(missing)},{path:'lib/new.mjs',change:'A',afterSha256:sha256(good)}];
 let probed=[];
 const ports={files,protectedPaths:[],previous:new Map([[files[0].path,{exists:true,state:'PRESENT',trackedDirty:false,sha256:sha256(old)}],[files[1].path,{exists:false,state:'ABSENT',sha256:null}]]),
 readOriginal:()=>{throw Object.assign(Error('private'),{code:'ENOENT'});},probeAddition:()=>null,readProtected:()=>old,
 readTask:()=>{throw Object.assign(Error('private task'),{code:'WRITER_B_PREPARATION_TASK_TRACE_STOP'});},
 readCandidate:()=>({inputs:new Map([[files[0].path,missing],[files[1].path,good]])}),
 existing:p=>{probed.push(p);return false;}};
 let error;try{collectScopedPreparationDiagnostics(ports);}catch(e){error=e;}
 assert.equal(error.code,'WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP');
 const d=safePreparationDiagnostics(error);
 assert.deepEqual(d.map(x=>x.state),['BLOCKED','BLOCKED','PASS','BLOCKED']);
 assert.equal(d[3].unverified,1);assert.deepEqual(probed,['lib/missing.mjs']);
 assert.doesNotMatch(JSON.stringify(d),/private|not-proven|missing\.mjs/);
});
test('#5513 diagnostic candidate drift cannot be used as verified import evidence',()=>{
 const bytes=Buffer.from('export const x=1;');
 const files=[{path:'lib/new.mjs',change:'A',afterSha256:'f'.repeat(64)}];
 let probes=0,error;
 try{collectScopedPreparationDiagnostics({files,protectedPaths:[],previous:new Map([[files[0].path,{exists:false,state:'ABSENT',sha256:null}]]),readOriginal:()=>bytes,probeAddition:()=>null,readProtected:()=>bytes,readTask:()=>({}),readCandidate:()=>({inputs:new Map([[files[0].path,bytes]])}),existing:()=>{probes++;return true;}});}catch(e){error=e;}
 assert.equal(error.code,'WRITER_B_OVERLAY_CANDIDATE_DRIFT_STOP');assert.equal(probes,0);
 assert.equal(safePreparationDiagnostics(error)[3].state,'UNVERIFIED');
});

test('#5513 incomplete approved overlay does not invent an external missing dependency',()=>{
 const a=Buffer.from("import './old.mjs';"),m=Buffer.from('export const x=1;');
 const files=[{path:'lib/old.mjs',change:'M',afterSha256:sha256(m)},{path:'lib/new.mjs',change:'A',afterSha256:sha256(a)}];
 let calls=0,error;
 try{collectScopedPreparationDiagnostics({files,protectedPaths:[],previous:new Map([[files[0].path,{exists:true,state:'PRESENT',trackedDirty:false,sha256:'a'.repeat(64)}],[files[1].path,{exists:false,state:'ABSENT',sha256:null}]]),readOriginal:()=>{throw Object.assign(Error(),{code:'ENOENT'});},probeAddition:()=>null,readProtected:()=>m,readTask:()=>({}),readCandidate:()=>({inputs:new Map([[files[0].path,m],[files[1].path,a]])}),existing:()=>{calls++;return false;}});}catch(e){error=e;}
 assert.equal(error.code,'WRITER_B_SINGLE_PC_REQUIRED_FILE_ABSENT_STOP');assert.equal(calls,0);
 assert.equal(safePreparationDiagnostics(error)[3].state,'UNVERIFIED');
});

test('#5551 preparation reuses only approved AFTER parsing and probes current dependencies again',()=>{
 const file='lib/new.mjs',bytes=Buffer.from("import './dep.mjs';");
 const files=[{path:file,change:'A',afterSha256:sha256(bytes)}];
 let probes=0;
 const d=collectScopedPreparationDiagnostics({files,protectedPaths:[],
  previous:new Map([[file,{exists:false,state:'ABSENT',sha256:null}]]),
  readOriginal:()=>bytes,probeAddition:()=>null,readProtected:()=>bytes,
  readTask:()=>({}),readCandidate:()=>({inputs:new Map([[file,bytes]])}),
  existing:ref=>{assert.equal(ref,'lib/dep.mjs');probes++;return true;}});
 assert.equal(probes,1);
 assert.ok(d.preparedReferences);
 const args={afterFiles:new Map([[file,bytes]]),preparedReferences:d.preparedReferences};
 assert.equal(verifyWriterBImportAvailability({...args,existing:()=>{probes++;return true;}}).status,'PASS');
 assert.equal(probes,2);
 assert.throws(()=>verifyWriterBImportAvailability({...args,existing:()=>{probes++;return false;}}),
  {code:'WRITER_B_IMPORT_MISSING_DEPENDENCY_STOP'});
 assert.equal(probes,3);
 // Even with the opaque token, changed bytes must be parsed again.
 const changed=Buffer.from("import './different.mjs';");
 assert.equal(verifyWriterBImportAvailability({...args,afterFiles:new Map([[file,changed]]),
  existing:ref=>{assert.equal(ref,'lib/different.mjs');probes++;return true;}}).status,'PASS');
 assert.equal(probes,4);
});

test('#5871 open A and invalid Owner remain distinct blocked guards',()=>{
 const x=fixture(),a={repository:x.repository,identity:x.identity,number:5437,issue:{...x.issue,number:5437,title:'pc-job',state:'open',labels:[{name:'pc-job'}]}};
 assert.throws(()=>validateScopedPreparationIssue(a),{code:'WRITER_B_PREPARATION_OWNER_STOP',guardCheck:'OWNER_ISSUE_NOT_CLOSED'});
 assert.throws(()=>validateScopedPreparationIssue({...a,identity:{...a.identity,id:-1}}),{code:'WRITER_B_PREPARATION_OWNER_STOP',guardCheck:'OWNER_IDENTITY_ID'});
});

test('#5871 open A parsing is exceptional and never accepts cancellation or reopening',()=>{
 const x=fixture(),body={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-fixture-preimage-20261203',chatId:'chat-fixture',operation:'writer-install-preimage-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40),preimageManifestPath:'approvals/writer-preimage/fixture-writer.json',preimageManifestSha256:'b'.repeat(64)};
 const issue={...x.issue,number:5437,title:'pc-job',state:'open',state_reason:null,labels:[{name:'pc-job'}],body:JSON.stringify(body)};
 const a={repository:x.repository,identity:x.identity,number:5437,issue};
 assert.throws(()=>validateScopedPreparationIssue(a),{guardCheck:'OWNER_ISSUE_NOT_CLOSED'});
 assert.deepEqual(validateScopedPreparationIssue({...a,allowOpenForReceipt:true}),body);
 for(const patch of [{state_reason:'reopened'},{state:'closed',state_reason:'not_planned'},{state:'closed',state_reason:'duplicate'},{labels:[]},{user:{id:1,login:owner}}])assert.throws(()=>validateScopedPreparationIssue({...a,allowOpenForReceipt:true,issue:{...issue,...patch}}),{code:'WRITER_B_PREPARATION_OWNER_STOP'});
 assert.deepEqual(validateScopedPreparationIssue({...a,issue:{...issue,state:'closed',state_reason:'completed'}}),body);
});
