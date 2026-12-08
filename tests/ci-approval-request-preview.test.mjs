import {legacySourceWorkflowBytes} from './helpers/legacy-source-workflow.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {prepareScopedRequestPreview as prepare,prepareExistingApprovalRequest as prepareExisting} from '../ci-approval/request-preview.mjs';
import {manifestFingerprint,CONTROLLER_POST_OPERATIONS} from '../tools/maintenance-contract.mjs';
import {verifyMaintenanceIssue} from '../tools/maintenance-request.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control';
const hash=(algorithm,bytes)=>createHash(algorithm).update(bytes).digest('hex');
function fixture(effect='B_WRITER_SOURCE',mode){
 const writer=effect==='B_WRITER_SOURCE',path=writer?'approvals/writer-updates/w05-r304-maintenance-window-20261119.json':'approvals/controller-updates/synthetic.json';
 const cp={installedSha:'b'.repeat(40),targetSha:'a'.repeat(40),allowFiles:[{path:'controller/example.mjs',sha256:'c'.repeat(64)}],purpose:'pc-controller-maintenance',postOperation:CONTROLLER_POST_OPERATIONS[0],postSourceBranch:'main',postSourceSha:'d'.repeat(40)};
 const cm={schema:'ZGMINI_PC_UPDATE_V1',...cp,approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref:'https://github.com/'+repo+'/pull/1'},checks:{targetSha:cp.targetSha,status:'PASS',manifestSha256:manifestFingerprint(cp.allowFiles).sha256},backup:{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:cp.installedSha}}};
 const m=writer?JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8')):cm;
 if(writer&&mode!==undefined){if(mode===null)delete m.coreMaintenance;else m.coreMaintenance=mode;}
 const bytes=Buffer.from(JSON.stringify(m)),targetSha=writer?m.candidateSourceSha:m.targetSha;
 const pin={repository:repo,revision:'a'.repeat(40),path,blobSha:hash('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),sha256:hash('sha256',bytes)};
 const observation={repository:repo,revision:pin.revision,path,blobSha:pin.blobSha,bytes};
 const request=writer?{schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',requestId:'12345678-1234-4234-8234-123456789abc',chatId:'12345678-1234-4234-8234-123456789abd',operation:'pc-writer-source-install',controlRepository:repo,approvalManifestPath:path,approvalManifestSha256:pin.sha256}:{schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:'pc-update-12345678-1234-4234-8234-123456789abc',chatId:'chat-test',operation:'controller-update',controlRepository:repo,targetControllerSha:targetSha,approvalManifestSha256:pin.sha256};
 return {effect,pin,observation,request,targetSha,requestState:'NEW',context:writer?{observedHead:m.baseHead,observedConfigSha:m.baseConfigSourceSha}:{actor:'ansqhd5774-Choi',installedSha:m.installedSha}};
}
function check(r,state='REQUEST_PREVIEW_ONLY'){assert.equal(r.state,state);assert.equal(r.canPublish,false);assert.equal(r.canExecute,false);}
test('Controller existing readback envelope contract',()=>{const v=fixture('B_CONTROLLER_INSTALL'),r=prepare(v);check(r);assert.equal(r.preview.title,'pc-controller-update');assert.equal(verifyMaintenanceIssue(r.preview,{number:1,title:r.preview.title,body:r.preview.body,user:{login:'ansqhd5774-Choi'},state:'open',labels:[{name:'pc-maintenance'}]}).requestId,v.request.requestId);});
test('Writer preserves original request and deterministic body',()=>{const v=fixture(),a=prepare(v),b=prepare(v);check(a);assert.deepEqual(a,b);assert.deepEqual(JSON.parse(a.preview.body),v.request);assert.equal(a.bodySha256,hash('sha256',a.preview.body));});
for(const [mode,labels] of [[null,['pc-writer-b-install']],['PAUSE_NEW_STARTS_DRAIN_360S_V1',['pc-writer-b-install']],['PAUSE_NEW_STARTS_DRAIN_1200S_V1',['pc-writer-b-install','pc-writer-b-extended-drain-1200']],['PAUSE_NEW_STARTS_DRAIN_2400S_V1',['pc-writer-b-install','pc-writer-b-extended-drain-2400']]])test('exact Writer labels '+mode,()=>{const r=prepare(fixture(undefined,mode));check(r);assert.deepEqual(r.preview.labels,labels);});
for(const [name,edit,state] of [['consumed',v=>{v.requestState='CONSUMED'},'WAIT_RESOURCE'],['unknown',v=>{v.requestState='UNKNOWN'},'WAIT_RESOURCE'],['wrong hash',v=>{v.request.approvalManifestSha256='0'.repeat(64)},'REJECTED'],['wrong target',v=>{v.targetSha='e'.repeat(40)},'REJECTED'],['extra command',v=>{v.request.command='x'},'REJECTED'],['C excluded',v=>{v.effect='C_ADMIN'},'OUT_OF_SCOPE']])test(name,()=>{const v=fixture();edit(v);const r=prepare(v);check(r,state);assert.equal(Object.hasOwn(r,'preview'),false);});

function selectiveFixture(){
 const v=fixture('B_CONTROLLER_INSTALL'),m=JSON.parse(v.observation.bytes);
 m.controllerOnlyInstall=true;
 m.selectiveSource={schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',branch:'codex/selective-test',mainSha:'f'.repeat(40),customPaths:[]};
 const source=(path,obj)=>{
  const bytes=Buffer.from(JSON.stringify(obj)),pin={repository:repo,revision:v.pin.revision,path,blobSha:hash('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),sha256:hash('sha256',bytes)};
  return [pin,{repository:repo,revision:pin.revision,path,blobSha:pin.blobSha,bytes}];
 };
 [v.pin,v.observation]=source('approvals/controller-updates/'+m.targetSha+'.json',m);
 v.request.approvalManifestSha256=v.pin.sha256;
 [v.selectivePin,v.selectiveObservation]=source('approvals/controller-selective-targets/'+m.targetSha+'.json',{schema:'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',installedSha:m.installedSha,targetSha:m.targetSha,sourceMainSha:m.selectiveSource.mainSha,targetBranch:m.selectiveSource.branch,customPaths:[],allowFiles:m.allowFiles,approvalRef:m.approval.ref});
 return v;
}
test('selective preview remains distinct and preserves existing envelope',()=>{
 const v=selectiveFixture(),r=prepare(v);check(r,'SELECTIVE_REQUEST_PREVIEW_ONLY');
 assert.equal(r.mode,'SHADOW_ONLY');assert.equal(r.selectivePinSha256,v.selectivePin.sha256);assert.equal(r.approvalRevision,v.pin.revision);
 assert.equal(r.requestId,v.request.requestId);assert.deepEqual(JSON.parse(r.preview.body),v.request);assert.equal(r.bodySha256,hash('sha256',r.preview.body));assert.deepEqual(r,prepare(v));
 assert.equal(verifyMaintenanceIssue(r.preview,{number:1,title:r.preview.title,body:r.preview.body,user:{login:'ansqhd5774-Choi'},state:'open',labels:[{name:'pc-maintenance'}]}).requestId,v.request.requestId);
});
for(const [name,edit,state] of [
 ['missing pin',v=>{delete v.selectivePin},'EVIDENCE_MISSING'],
 ['tampered pin',v=>{v.selectiveObservation.bytes=Buffer.from('{}')},'REJECTED'],
 ['non-buffer pin',v=>{v.selectiveObservation.bytes=new Uint8Array([1])},'INVALID'],
 ['consumed',v=>{v.requestState='CONSUMED'},'WAIT_RESOURCE'],
 ['unknown',v=>{v.requestState='UNKNOWN'},'WAIT_RESOURCE'],
 ['wrong revision',v=>{v.selectivePin.revision='e'.repeat(40)},'REJECTED']
])test('selective preview '+name,()=>{const v=selectiveFixture();edit(v);const r=prepare(v);check(r,state);assert.equal(Object.hasOwn(r,'preview'),false);});
test('Writer does not accept unrelated selective pin',()=>{const v=fixture();v.selectivePin=selectiveFixture().selectivePin;const r=prepare(v);check(r,'REJECTED');assert.equal(Object.hasOwn(r,'preview'),false);});

function existingInput(v){
 const {request,...scope}=v;
 return {...scope,requestIdentity:{requestId:request.requestId,chatId:request.chatId}};
}
for(const [name,make] of [
 ['Controller',()=>fixture('B_CONTROLLER_INSTALL')],
 ['Writer',()=>fixture()],
 ['selective Controller',selectiveFixture]
])test(name+' existing approval reuses exact request identity across CI reruns',()=>{
 const v=make(),input=existingInput(v),r=prepareExisting(input);
 assert.deepEqual(r,prepare(v));
 assert.deepEqual(prepareExisting(input),r);
 assert.equal(r.requestId,v.request.requestId);
 assert.equal(r.canPublish,false);assert.equal(r.canExecute,false);
});
for(const [name,edit,state] of [
 ['missing identity',v=>{delete v.requestIdentity},'EVIDENCE_MISSING'],
 ['two identity sources',v=>{v.request=fixture().request},'INVALID'],
 ['consumed',v=>{v.requestState='CONSUMED'},'WAIT_RESOURCE'],
 ['unknown',v=>{v.requestState='UNKNOWN'},'WAIT_RESOURCE'],
 ['invalid identity',v=>{v.requestIdentity.requestId='invalid'},'REJECTED'],
 ['changed bytes',v=>{v.observation.bytes=Buffer.from('{}')},'REJECTED']
])test('existing approval '+name,()=>{
 const v=existingInput(fixture());edit(v);const r=prepareExisting(v);
 check(r,state);assert.equal(Object.hasOwn(r,'preview'),false);
});


import {preparePublicWriter4135PolicyPreview,preparePublicWriter4135LocalBundleCandidate,PUBLIC_WRITER_4135} from '../ci-approval/request-preview.mjs';
function public4135Fixture(){
 const fixed=PUBLIC_WRITER_4135;
 const bytes=readFileSync(new URL('../'+fixed.manifestPath,import.meta.url));
 const m=JSON.parse(bytes);
 const pin={repository:repo,revision:'a'.repeat(40),path:fixed.manifestPath,
  blobSha:hash('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])),
  sha256:hash('sha256',bytes)};
 const sourceHeadSha='b'.repeat(40),controlHead='c'.repeat(40);
 const file=(revision,path)=>{
  const bytes=Buffer.from('source-only fixture '+path);
  return {repository:repo,revision,path,bytes,
   blobSha:hash('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]))};
 };
 return {requestInput:{effect:'B_WRITER_SOURCE',pin,observation:{repository:repo,
  revision:pin.revision,path:pin.path,blobSha:pin.blobSha,bytes},
  requestIdentity:{requestId:'12345678-1234-4234-8234-123456789abc',
   chatId:'12345678-1234-4234-8234-123456789abd'},requestState:'NEW',
  targetSha:m.candidateSourceSha,context:{observedHead:m.baseHead,observedConfigSha:m.baseConfigSourceSha}},
  sourceHeadSha,controlHead,installedControllerSha:'d'.repeat(40),
  sourceWorkflow:file(sourceHeadSha,fixed.sourceWorkflowPath),
  receiverWorkflow:file(controlHead,fixed.receiverWorkflowPath),
  adapter:file(controlHead,fixed.adapterPath)};
}
test('#6390 exact #4135 approval checkout retains pinned LF bytes and rejects CRLF bytes',()=>{
 const x=public4135Fixture(),fixed=PUBLIC_WRITER_4135;
 const bytes=x.requestInput.observation.bytes;
 assert.equal(hash('sha256',bytes),fixed.manifestSha256);
 const crlf=Buffer.from(bytes.toString('utf8').replace(/\n/g,'\r\n'));
 assert.deepEqual(JSON.parse(crlf),JSON.parse(bytes));
 assert.notEqual(hash('sha256',crlf),fixed.manifestSha256);
 const blobSha=hash('sha1',Buffer.concat([Buffer.from('blob '+crlf.length+'\0'),crlf]));
 x.requestInput.pin={...x.requestInput.pin,blobSha,sha256:hash('sha256',crlf)};
 x.requestInput.observation={...x.requestInput.observation,blobSha,bytes:crlf};
 const r=preparePublicWriter4135PolicyPreview(x);
 check(r,'REJECTED');assert.equal(r.canInstall??false,false);
 assert.equal(Object.hasOwn(r,'proposedPolicy'),false);
});
test('exact #4135 native preview binds future first attempt and separate final main pin without an installed grant',()=>{
 const x=public4135Fixture(),r=preparePublicWriter4135PolicyPreview(x);
 check(r,'PUBLIC_WRITER_POLICY_PREVIEW_ONLY');assert.equal(r.canInstall,false);
 assert.equal(r.operationalWrites,0);assert.equal(r.proposedPolicy.effect,'B_WRITER_SOURCE');
 assert.equal(r.proposedPolicy.sourceRunMode,'EVENT_COMPLETION_V1');
 assert.equal(Object.hasOwn(r.proposedPolicy,'sourceRunId'),false);
 assert.equal(r.proposedPolicy.sourceAttempt,1);
 assert.equal(r.proposedPolicy.nativeWriterBControlSha,x.controlHead);
 assert.equal(r.proposedPolicy.nativeWriterBAdapterSha256,hash('sha256',x.adapter.bytes));
 assert.equal(r.proposedPolicy.approvedRequestSha256,hash('sha256',r.body));
 assert.equal(r.proposedPolicySha256,hash('sha256',JSON.stringify(r.proposedPolicy)));
 assert.deepEqual(r,preparePublicWriter4135PolicyPreview(x));
 assert.equal(Object.hasOwn(r,'installedProof'),false);
});
for(const [name,edit,state] of [
 ['original request',x=>{x.requestInput.requestIdentity.requestId=PUBLIC_WRITER_4135.originalRequestId},'REJECTED'],
 ['different approval',x=>{x.requestInput.pin.sha256='0'.repeat(64)},'REJECTED'],
 ['consumed',x=>{x.requestInput.requestState='CONSUMED'},'WAIT_RESOURCE'],
 ['missing main',x=>{delete x.controlHead},'EVIDENCE_MISSING'],
 ['same source and main',x=>{x.sourceHeadSha=x.controlHead},'EVIDENCE_MISSING'],
 ['receiver revision drift',x=>{x.receiverWorkflow.revision=x.sourceHeadSha},'EVIDENCE_MISSING'],
 ['adapter changed bytes',x=>{x.adapter.bytes=Buffer.from('other')},'EVIDENCE_MISSING']
])test('exact #4135 policy preview refuses '+name,()=>{
 const x=public4135Fixture();edit(x);const r=preparePublicWriter4135PolicyPreview(x);
 check(r,state);assert.equal(Object.hasOwn(r,'proposedPolicy'),false);
});


// The fake maintenance receipt below is strictly a unit-test fixture. Production
// bundle composition must read a real signed Owner B receipt from GitHub Contents
// via the independently authenticated getJson port. The helper cannot install.
function nativeBundleFixture(){
 const x=public4135Fixture(),preview=preparePublicWriter4135PolicyPreview(x);
 assert.equal(preview.state,'PUBLIC_WRITER_POLICY_PREVIEW_ONLY');
 const installationRequestId='pc-update-12345678-1234-4234-8234-123456789abc';
 const receiptPath='results/maintenance-'+installationRequestId+'.json';
 const receipt={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',
  requestId:installationRequestId,status:'SUCCEEDED',protectedStateUnchanged:true,
  actualControllerSha:x.installedControllerSha,targetControllerSha:x.installedControllerSha,
  ciNativeEffect:'B_WRITER_SOURCE',
  ciNativePolicySha256:preview.proposedPolicySha256};
 const raw=Buffer.from(JSON.stringify(receipt));
 const contents={type:'file',path:receiptPath,encoding:'base64',
  content:raw.toString('base64')};
 const calls=[];
 const getJson=async route=>{calls.push(route);return contents;};
 return {preview,approvedManifestBytes:x.requestInput.observation.bytes,
  installationRequestId,getJson,receipt,contents,calls,receiptPath};
}
test('#4135 native B creates exact local policy/proof bytes only after a verified independent B receipt',async()=>{
 const input=nativeBundleFixture();
 const v=await preparePublicWriter4135LocalBundleCandidate(input);
 assert.equal(v.state,'PUBLIC_WRITER_LOCAL_BUNDLE_CANDIDATE_ONLY');
 assert.equal(v.canPublish,false);assert.equal(v.canExecute,false);
 assert.equal(v.canInstall,false);assert.equal(v.operationalWrites,0);
 assert.deepEqual(input.calls,['contents/'+input.receiptPath+'?ref=main']);
 assert.equal(v.scopeFile.name,'ci-native-writer-b-approved.json');
 assert.equal(v.proofFile.name,'ci-native-writer-b-installed-proof.json');
 assert.equal(hash('sha256',v.scopeFile.bytes),v.scopeFile.sha256);
 assert.equal(hash('sha256',v.proofFile.bytes),v.proofFile.sha256);
 const scope=JSON.parse(v.scopeFile.bytes.toString('utf8'));
 const proof=JSON.parse(v.proofFile.bytes.toString('utf8'));
 assert.equal(scope.schema,'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1');
 assert.deepEqual(scope.policy,input.preview.proposedPolicy);
 assert.deepEqual(proof.policy,scope.policy);
 assert.equal(proof.schema,'ZGMINI_CI_NATIVE_B_INSTALLED_PROOF_V1');
 assert.equal(proof.effect,'B_WRITER_SOURCE');
 assert.equal(proof.nativePolicySha256,v.nativePolicySha256);
 assert.equal(proof.nativePolicySha256,input.preview.proposedPolicySha256);
 assert.equal(proof.installationReceiptSha256,hash('sha256',Buffer.from(input.contents.content,'base64')));
 assert.equal(proof.installationReceiptSha256,v.installationReceiptSha256);
 assert.equal(proof.installationRequestId,input.installationRequestId);
 assert.equal(proof.actualControllerSha,scope.policy.installedControllerSha);
 assert.equal(scope.approvalBytesBase64,Buffer.from(input.approvedManifestBytes).toString('base64'));
 assert.equal(scope.requestBytesBase64,Buffer.from(input.preview.body).toString('base64'));
 assert.equal(JSON.parse(Buffer.from(scope.requestBytesBase64,'base64')).requestId,
  input.preview.requestId);
 assert.ok(Buffer.isBuffer(v.scopeFile.bytes));assert.ok(Buffer.isBuffer(v.proofFile.bytes));
 assert.equal(Object.hasOwn(v,'installedProof'),false);
});
for(const [name,alter,expected] of [
 ['unscoped preview',x=>{x.preview={state:'WRONG'}},'PUBLIC_WRITER_LOCAL_PREVIEW_SCOPE_DENIED'],
 ['changed proposed policy',x=>{x.preview={...x.preview,proposedPolicy:{
  ...x.preview.proposedPolicy,sourceAttempt:2}}},'PUBLIC_WRITER_LOCAL_PREVIEW_SCOPE_DENIED'],
 ['changed installed Controller pin',x=>{x.preview={...x.preview,proposedPolicy:{
  ...x.preview.proposedPolicy,installedControllerSha:'f'.repeat(40)}}},
  'PUBLIC_WRITER_LOCAL_PREVIEW_SCOPE_DENIED'],
 ['unbound request',x=>{x.preview={...x.preview,body:'{}'}},'PUBLIC_WRITER_LOCAL_REQUEST_MISMATCH'],
 ['unapproved manifest bytes',x=>{x.approvedManifestBytes=Buffer.from('{}')},
  'PUBLIC_WRITER_LOCAL_APPROVAL_BYTES_MISMATCH'],
 ['old consumed original request',x=>{const req=JSON.parse(x.preview.body);
  req.requestId=PUBLIC_WRITER_4135.originalRequestId;
  const body=JSON.stringify(req),policy={...x.preview.proposedPolicy,
   approvedRequestSha256:hash('sha256',Buffer.from(body))};
  x.preview={...x.preview,requestId:req.requestId,body,proposedPolicy:policy,
   proposedPolicySha256:hash('sha256',Buffer.from(JSON.stringify(policy)))}},
  'PUBLIC_WRITER_LOCAL_REQUEST_MISMATCH'],
 ['missing receipt port',x=>{delete x.getJson},
  'PUBLIC_WRITER_LOCAL_INSTALL_RECEIPT_PORT_REQUIRED'],
 ['receipt unavailable',x=>{x.getJson=async()=>{throw Error('missing')}},
  'PUBLIC_WRITER_LOCAL_INSTALLED_RECEIPT_UNVERIFIED'],
 ['noncanonical Contents bytes',x=>{x.contents.content='!!!'},
  'PUBLIC_WRITER_LOCAL_INSTALLED_RECEIPT_UNVERIFIED'],
 ['forged Contents path',x=>{x.contents.path='results/another.json'},
  'PUBLIC_WRITER_LOCAL_INSTALLED_RECEIPT_UNVERIFIED'],
 ['ordinary #4356 B success without native effect',x=>{delete x.receipt.ciNativeEffect;
  x.contents.content=Buffer.from(JSON.stringify(x.receipt)).toString('base64')},
  'PUBLIC_WRITER_LOCAL_INSTALL_EFFECT_UNVERIFIED'],
 ['wrong native effect',x=>{x.receipt.ciNativeEffect='A_READONLY';
  x.contents.content=Buffer.from(JSON.stringify(x.receipt)).toString('base64')},
  'PUBLIC_WRITER_LOCAL_INSTALL_EFFECT_UNVERIFIED'],
 ['wrong native digest',x=>{x.receipt.ciNativePolicySha256='0'.repeat(64);
  x.contents.content=Buffer.from(JSON.stringify(x.receipt)).toString('base64')},
  'PUBLIC_WRITER_LOCAL_INSTALL_EFFECT_UNVERIFIED'],
 ['B claim failed',x=>{x.receipt.status='BLOCKED';
  x.contents.content=Buffer.from(JSON.stringify(x.receipt)).toString('base64')},
  'PUBLIC_WRITER_LOCAL_INSTALL_EFFECT_UNVERIFIED'],
 ['B rollback state unknown',x=>{x.receipt.protectedStateUnchanged=false;
  x.contents.content=Buffer.from(JSON.stringify(x.receipt)).toString('base64')},
  'PUBLIC_WRITER_LOCAL_INSTALL_EFFECT_UNVERIFIED'],
 ['live installed SHA drift',x=>{x.receipt.actualControllerSha='a'.repeat(40);
  x.contents.content=Buffer.from(JSON.stringify(x.receipt)).toString('base64')},
  'PUBLIC_WRITER_LOCAL_INSTALL_EFFECT_UNVERIFIED']
])test('#4135 local bundle refuses '+name,async()=>{
 const input=nativeBundleFixture();alter(input);
 const v=await preparePublicWriter4135LocalBundleCandidate(input);
 assert.equal(v.state,expected==='PUBLIC_WRITER_LOCAL_INSTALL_RECEIPT_PORT_REQUIRED'||
  expected==='PUBLIC_WRITER_LOCAL_INSTALLED_RECEIPT_UNVERIFIED'?
  'EVIDENCE_MISSING':'REJECTED');
 assert.equal(v.reason,expected);
 assert.equal(v.canInstall,false);assert.equal(v.operationalWrites,0);
 assert.equal(Object.hasOwn(v,'scopeFile'),false);
 assert.equal(Object.hasOwn(v,'proofFile'),false);
});


import {preparePublicNativeAPolicyPreview} from '../ci-approval/request-preview.mjs';
function publicAPreviewFixture(){
 const sourceHeadSha='a'.repeat(40),controlHead='b'.repeat(40),installedControllerSha='c'.repeat(40);
 const file=(revision,path,bytes)=>({repository:repo,revision,path,bytes,
  blobSha:hash('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]))});
 const config={controlRepository:repo,sourceRepository:'ansqhd5774-Choi/zgmini',
  mutationsEnabled:false,allowedActors:['ansqhd5774-Choi'],seats:6,
  operations:{'runner-smoke':{grade:'A',resource:'light'},'core-status':{grade:'A',resource:'light'},
   'other-readonly':{grade:'A',resource:'light'}}};
 const controllerPolicy=file(installedControllerSha,'config/operations.json',Buffer.from(JSON.stringify(config)));
 const requestBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_JOB_V1',
  requestId:'pc-test-native-preview',chatId:'chat-test-native-preview',operation:'core-status',
  sourceRepository:config.sourceRepository,sourceBranch:'main',sourceSha:'d'.repeat(40)})+'\n');
 const sourcePath='.github/workflows/controller-maintenance-source-tests.yml';
 const receiverPath='.github/workflows/ci-approved-a-once.yml',adapterPath='ci-approval/native-a-execute.mjs';
 return {requestBytes,requestState:'NEW',sourceHeadSha,controlHead,installedControllerSha,
  installedPolicySha256:hash('sha256',controllerPolicy.bytes),controllerPolicy,
  sourceWorkflow:file(sourceHeadSha,sourcePath,legacySourceWorkflowBytes),
  receiverWorkflow:file(controlHead,receiverPath,readFileSync(new URL('../'+receiverPath,import.meta.url))),
  adapter:file(controlHead,adapterPath,readFileSync(new URL('../'+adapterPath,import.meta.url)))};
}
function noAPreviewAuthority(r){
 assert.equal(r.mode,'SHADOW_ONLY');assert.equal(r.canPublish,false);
 assert.equal(r.canExecute,false);assert.equal(r.canInstall,false);assert.equal(r.operationalWrites,0);
}
test('Public Native A policy preview retains exact preallocated raw request and remains nonauthorizing',()=>{
 const x=publicAPreviewFixture(),r=preparePublicNativeAPolicyPreview(x);
 noAPreviewAuthority(r);assert.equal(r.state,'PUBLIC_NATIVE_A_POLICY_PREVIEW_ONLY');
 assert.deepEqual(r,preparePublicNativeAPolicyPreview(x));
 assert.equal(r.proposedPolicy.approvedRequestSha256,hash('sha256',x.requestBytes));
 assert.equal(r.proposedPolicy.businessApprovalSha256,x.installedPolicySha256);
 assert.equal(r.proposedPolicy.nativeAAdapterSha256,hash('sha256',x.adapter.bytes));
 assert.equal(r.proposedPolicy.nativeAOperation,'core-status');
 assert.equal(r.proposedPolicy.sourceAttempt,1);
 assert.equal(Object.hasOwn(r.proposedPolicy,'sourceRunId'),false);
 assert.equal(Object.hasOwn(r,'proofFile'),false);
 assert.equal(r.proposedPolicySha256,hash('sha256',JSON.stringify(r.proposedPolicy)));
});
for(const [name,edit,state] of [
 ['consumed',x=>{x.requestState='CONSUMED'},'WAIT_RESOURCE'],
 ['unknown',x=>{x.requestState='UNKNOWN'},'WAIT_RESOURCE'],
 ['missing identity state',x=>{delete x.requestState},'EVIDENCE_MISSING'],
 ['moving main',x=>{x.controlHead='main'},'EVIDENCE_MISSING'],
 ['same source and control',x=>{x.sourceHeadSha=x.controlHead},'EVIDENCE_MISSING'],
 ['installed bytes mismatch',x=>{x.installedPolicySha256='0'.repeat(64)},'EVIDENCE_MISSING'],
 ['wrong installed revision',x=>{x.controllerPolicy.revision=x.controlHead},'EVIDENCE_MISSING'],
 ['changed receiver',x=>{x.receiverWorkflow.bytes=Buffer.from('different')},'EVIDENCE_MISSING'],
 ['changed adapter',x=>{x.adapter.bytes=Buffer.from('different')},'EVIDENCE_MISSING'],
 ['unreviewed CI blob',x=>{const b=Buffer.from('changed');x.sourceWorkflow.bytes=b;
  x.sourceWorkflow.blobSha=hash('sha1',Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]))},'EVIDENCE_MISSING'],
 ['arbitrary operation',x=>{const q=JSON.parse(x.requestBytes);q.operation='other-readonly';
  x.requestBytes=Buffer.from(JSON.stringify(q))},'REJECTED'],
 ['extra command',x=>{const q=JSON.parse(x.requestBytes);q.command='not-allowed';
  x.requestBytes=Buffer.from(JSON.stringify(q))},'REJECTED'],
 ['zero seats despite rehashed config',x=>{const p=JSON.parse(x.controllerPolicy.bytes);p.seats=0;
  const b=Buffer.from(JSON.stringify(p));x.controllerPolicy.bytes=b;
  x.controllerPolicy.blobSha=hash('sha1',Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]));
  x.installedPolicySha256=hash('sha256',b)},'REJECTED']
])test('Public Native A policy preview refuses '+name,()=>{
 const x=publicAPreviewFixture();edit(x);const r=preparePublicNativeAPolicyPreview(x);
 noAPreviewAuthority(r);assert.equal(r.state,state);
 assert.equal(Object.hasOwn(r,'proposedPolicy'),false);
});
