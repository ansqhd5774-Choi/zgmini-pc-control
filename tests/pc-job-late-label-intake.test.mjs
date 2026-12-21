import './public-controller-tree-readonly.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {assertJobQueueMapping,jobFields} from './helpers/workflow-job-fields.mjs';
import {executeJob} from '../controller/engine.mjs';
import {attestOwnerPcJobEvent,publicPcReportProjection,publicJobLogEnvelope} from '../controller/common.mjs';
import {stagePreimageManifest} from '../controller/preimage-manifest-stager.mjs';

// Keep the same source contract on LF/CRLF checkout (Windows Git autocrlf).
const wf=fs.readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const entry=fs.readFileSync(new URL('../controller/entry.mjs',import.meta.url),'utf8');
const publicA=wf.split('  public-approved-a:\n')[1]?.split('\n  # Public issue observation')[0];
const stager=fs.readFileSync(new URL('../controller/preimage-manifest-stager.mjs',import.meta.url),'utf8');
const engine=fs.readFileSync(new URL('../controller/engine.mjs',import.meta.url),'utf8');

const policy={controlRepository:'ansqhd5774-Choi/zgmini-pc-control',sourceRepository:'ansqhd5774-Choi/zgmini',operations:{'core-runtime-source-readonly':{grade:'A'}}};
const request={schema:'ZGMINI_PC_JOB_V1',requestId:'pc-late-label-source-fixture-01',chatId:'pc-label-fixture',
 operation:'core-runtime-source-readonly',sourceRepository:'ansqhd5774-Choi/zgmini',
 sourceBranch:'main',sourceSha:'a'.repeat(40)};
const env={GITHUB_REPOSITORY:'ansqhd5774-Choi/zgmini-pc-control',
 GITHUB_ACTOR:'ansqhd5774-Choi',GITHUB_EVENT_NAME:'issues',
 GITHUB_REF:'refs/heads/main',GITHUB_RUN_ATTEMPT:'1',
 GITHUB_WORKFLOW_REF:'ansqhd5774-Choi/zgmini-pc-control/.github/workflows/pc-job.yml@refs/heads/main'};
const sender={id:327938088,login:'ansqhd5774-Choi'};
const event=(action='labeled',label='pc-job',issueOwner='ansqhd5774-Choi')=>({
 action,label:{name:label},sender,
 repository:{id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',
  private:false,owner:sender},
 issue:{number:4231,title:'pc-job',user:{id:327938088,login:issueOwner},
  labels:[{name:'pc-job'}],body:JSON.stringify(request)}
});

test('workflow accepts exactly owner opened or pc-job labeled and retains pinned Windows entry',()=>{
 assert.match(wf,/types: \[opened, labeled\]/);
 assert.match(wf,/github\.event\.issue\.user\.login == 'ansqhd5774-Choi'/);
 assert.match(wf,/github\.event\.action == 'opened'/);
 assert.match(wf,/github\.event\.action == 'labeled' &&\s*github\.event\.label\.name == 'pc-job' &&\s*vars\.ZGMINI_PC_JOB_LATE_LABEL_ENABLED == 'true'/);
 assert.match(wf,/github\.event\.action == 'opened' \|\|/);
 assert.match(wf,/Late-label entry is opt-in only after matching fixed Controller and/);
 assert.match(publicA,/Exact pc-job label events enter only after pinned installed Controller/);
 assert.match(wf,/contains\(github\.event\.issue\.labels\.\*\.name, 'pc-job'\)/);
 assert.match(wf,/github\.actor == 'ansqhd5774-Choi'/);
 assert.match(wf,/github\.event\.repository\.id == 1442936296/);
 assert.match(wf,/github\.event\.repository\.owner\.id == 327938088/);
 assert.match(wf,/github\.actor_id == 327938088/);
 assert.match(wf,/github\.event\.sender\.id == 327938088/);
 assert.match(wf,/github\.event\.issue\.title == 'pc-job'/);
 assert.match(wf,/github\.event\.issue\.pull_request == null/);
 assert.match(wf,/github\.workflow_ref == 'ansqhd5774-Choi\/zgmini-pc-control\/\.github\/workflows\/pc-job\.yml@refs\/heads\/main'/);
 assert.match(wf,/github\.event\.repository\.private == true/);
 assert.match(publicA,/github\.event\.repository\.private == false/);
 assert.doesNotMatch(wf.split('\njobs:')[0],/pull_request:|pull_request_target:|schedule:/);
 assert.doesNotMatch(publicA,/pull_request:|pull_request_target:|actions\/checkout/);
 assert.match(wf,/cancel-in-progress: false/);
 assert.match(wf,/E:\\ZGmini\\runtime\\node\.exe/);
 assert.match(wf,/controller\\entry\.mjs/);
 assert.match(wf,/controller\\upload\.mjs/);
 assert.doesNotMatch(wf,/workflow_dispatch:|repository_dispatch:|schedule:/);
});

test('Public maintenance postcheck requires exact original owner requestId/title and A allowlist',()=>{
 const id='pc-update-11111111-1111-4111-8111-111111111111';
 const title='PC Update '+id+' postcheck';
 const p={...request,requestId:id+'-postcheck',operation:'core-status'};
 const origin=event('opened');origin.issue.title=title;origin.issue.body=JSON.stringify(p);
 assert.equal(attestOwnerPcJobEvent(origin,env,policy).visibility,'PUBLIC');
 const shortId='pc-11111111-1111-4111-8111-111111111111';
 const short=structuredClone(origin);
 short.issue.title='PC Update '+shortId+' postcheck';
 short.issue.body=JSON.stringify({...p,requestId:shortId+'-postcheck'});
 assert.equal(attestOwnerPcJobEvent(short,env,policy).visibility,'PUBLIC');
 const common=fs.readFileSync(new URL('../controller/common.mjs',import.meta.url),'utf8');
 assert.match(common,/exactPublicUpdatePostcheckTitle\(event\.issue\.title,event\.issue\.body\)/);
 assert.match(publicA,/startsWith\(github\.event\.issue\.title, 'PC Update pc-'\)/);
 assert.match(publicA,/endsWith\(github\.event\.issue\.title, ' postcheck'\)/);
 assert.match(publicA,/github\.event\.issue\.title == 'pc-job'/);
 for(const mutate of [
  e=>{e.issue.title='PC Update pc-update-22222222-1111-4111-8111-111111111111 postcheck';},
  e=>{const body=JSON.parse(e.issue.body);body.requestId='pc-update-22222222-1111-4111-8111-111111111111-postcheck';e.issue.body=JSON.stringify(body);},
  e=>{const body=JSON.parse(e.issue.body);body.operation='controller-update';e.issue.body=JSON.stringify(body);},
  e=>{e.issue.title='PC Update '+id+' postcheck extra';},
  e=>{e.issue.body='not json';},
  e=>{e.repository.private=true;},
 ]){
  const copy=structuredClone(origin);mutate(copy);
  assert.throws(()=>attestOwnerPcJobEvent(copy,env,policy),/CONTROL_ISSUE_SCOPE_UNTRUSTED/);
 }
});

test('Public A admits exact late-label event only behind the pinned installed Controller preflight',()=>{
 const jobExpression=publicA.split('    if: >-\n')[1]?.split('\n    # Public visibility')[0];
 assert.ok(jobExpression,'expected fixed self-hosted job admission');
 assert.match(jobExpression,/github\.event\.action == 'opened' \|\|/);
 assert.match(jobExpression,/github\.event\.action == 'labeled'/);
 assert.doesNotMatch(jobExpression,/vars\.ZGMINI_PC_JOB_LATE_LABEL_ENABLED/);
 assert.match(jobExpression,/github\.event\.label\.name == 'pc-job'/);
 assert.match(publicA,/Verify pinned installed Public A Controller before all host actions/);
 assert.doesNotMatch(jobExpression,/vars\.ZGMINI_PC_JOB_LATE_LABEL_ENABLED == 'false'/);
 assert.match(jobExpression,/github\.event\.issue\.user\.login == 'ansqhd5774-Choi'/);
 assert.match(jobExpression,/github\.actor == 'ansqhd5774-Choi'/);
});

test('installed Controller and preimage stager share exact immutable owner Issue origin',()=>{
 const common=fs.readFileSync(new URL('../controller/common.mjs',import.meta.url),'utf8');
 assert.match(entry,/attestOwnerPcJobEvent\(event,process\.env,policy\)/);
 assert.match(entry,/PUBLIC_A_ONLY_POLICY_UNVERIFIED/);
 assert.match(stager,/attestOwnerPcJobEvent\(event,env,policy\)/);
 assert.match(common,/event\.action==='opened'/);
 assert.match(common,/event\.action==='labeled'&&event\.label\?\.name==='pc-job'/);
 assert.match(common,/event\.issue\.user\.id===ownerId/);
 assert.match(common,/!event\.issue\.pull_request/);
 // Existing requestId ledger means repeated original labels cannot execute
 // the fixed A operation twice; concurrency remains serialized per Issue.
 assert.match(engine,/DUPLICATE_REUSED_NO_EXECUTION/);
 assert.match(engine,/request-['"]\+request\.requestId/);
});

test('repeated labeled delivery reuses existing requestId ledger without another worker execution',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'pc-late-label-repeat-'));
 try{
  const approvedPolicy={controlRepository:'ansqhd5774-Choi/zgmini-pc-control',
   sourceRepository:'ansqhd5774-Choi/zgmini',seats:6,
   operations:{'core-runtime-source-readonly':{grade:'A',resource:'light',timeoutSeconds:60}}};
  const host={controllerSourceSha:'b'.repeat(40),dataRoot:path.join(root,'data')};
  const ledger=path.join(root,'ledger',request.requestId+'.json');
  fs.mkdirSync(path.dirname(ledger),{recursive:true});
  const digest=createHash('sha256').update(JSON.stringify(request)).digest('hex');
  const prior={status:'PASS',code:'CORE_READONLY_DIAGNOSIS',
   lastPass:'ALLOWLISTED_OPERATION_COMPLETED',firstFail:null};
  fs.writeFileSync(ledger,JSON.stringify({payloadSha:digest,report:prior}),{flag:'wx'});
  for(const runId of ['999901','999902']){
   const outcome=await executeJob(request,{root,policy:approvedPolicy,host,seat:1,runId});
   assert.equal(outcome.report.reused,true);
   assert.equal(outcome.report.reuseCode,'DUPLICATE_REUSED_NO_EXECUTION');
   assert.equal(outcome.report.code,prior.code);
   assert.equal(outcome.report.status,'PASS');
   assert.equal(outcome.report.operationalWrites,0);
   assert.equal(fs.existsSync(path.join(outcome.workspace,'worker-result.json')),false);
   assert.equal(fs.existsSync(outcome.file),true);
  }
  const changed={...request,sourceSha:'c'.repeat(40)};
  const refused=await executeJob(changed,{root,policy:approvedPolicy,host,seat:1,runId:'999903'});
  assert.equal(refused.report.status,'BLOCKED');
  assert.equal(refused.report.code,'DUPLICATE_REQUEST_PAYLOAD_CHANGED');
  assert.equal(fs.existsSync(path.join(refused.workspace,'worker-result.json')),false);
  assert.deepEqual(JSON.parse(fs.readFileSync(ledger,'utf8')),{payloadSha:digest,report:prior});
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('preimage intake accepts labeled pc-job A without inventing scope or issuing network fetch',async()=>{
 let calls=0;
 const fetchImpl=async()=>{calls++;throw Error('should not fetch')};
 assert.equal(await stagePreimageManifest({env,event:event(),policy,fetchImpl}),null);
 assert.equal(await stagePreimageManifest({env,event:event('opened'),policy,fetchImpl}),null);
 assert.equal(calls,0);
});

test('labeled scoped preimage stages only approved hash-bound bytes without token forwarding',async()=>{
 const {createHash}=await import('node:crypto');
 const approval={schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',
  scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',
  files:[{path:'scripts/pc-writer/run-local.mjs',change:'M'}],allowOtherPaths:false};
 const bytes=Buffer.from(JSON.stringify(approval));
 const hash=createHash('sha256').update(bytes).digest('hex');
 const scoped={...request,operation:'writer-install-preimage-readonly',
  preimageManifestPath:'approvals/writer-preimage/inflation-candidates-7-r1.json',
  preimageManifestSha256:hash};
 const labeled=event();labeled.issue.body=JSON.stringify(scoped);
 const token='test-only-scoped-preimage-credential-00001';
 let calls=0,observedUrl='';
 const staged=await stagePreimageManifest({env:{...env,GITHUB_SHA:'b'.repeat(40),GITHUB_TOKEN:token},
  event:labeled,policy:{...policy,operations:{...policy.operations,'writer-install-preimage-readonly':{grade:'A'}}},
  fetchImpl:async(url,options)=>{
   calls++;observedUrl=url;
   assert.equal(options.method,'GET');
   assert.equal(options.headers.Authorization,'Bearer '+token);
   return {ok:true,text:async()=>JSON.stringify({type:'file',encoding:'base64',content:bytes.toString('base64')})};
  }});
 assert.equal(calls,1);
 assert.equal(new URL(observedUrl).searchParams.get('ref'),'b'.repeat(40));
 assert.equal(staged.manifestSha256,hash);
 assert.equal(JSON.stringify(staged).includes(token),false);
});

test('late-label intake rejects unrelated labels, foreign owner, foreign actor, missing label and edits',async()=>{
 const invalid=[
  {env,event:event('labeled','other')},
  {env,event:event('labeled','pc-job','another-user')},
  {env:{...env,GITHUB_ACTOR:'another-user'},event:event()},
  {env,event:{...event(),issue:{...event().issue,labels:[]}}},
  {env,event:event('edited')},
  {env,event:{...event(),repository:{...event().repository,id:9999}}},
 ];
 for(const testCase of invalid)
  await assert.rejects(stagePreimageManifest({...testCase,policy}),{code:'PREIMAGE_STAGE_EVENT_STOP'});
});

test('public pc-job accepts only fixed owner Issue origin and rejects untrusted variants',()=>{
 const good=event('opened');
 const admission=attestOwnerPcJobEvent(good,env,policy);
 assert.equal(admission.visibility,'PUBLIC');
 assert.equal(admission.ownerVerified,true);
 assert.equal(admission.prCodeAllowed,false);
 assert.equal(attestOwnerPcJobEvent({...good,repository:{...good.repository,private:true}},env,policy).visibility,'PRIVATE');
 const invalid=[
  [{...good,repository:{...good.repository,id:123}},env],
  [{...good,repository:{...good.repository,full_name:'other/repo'}},env],
  [{...good,repository:{...good.repository,owner:{...sender,id:99}}},env],
  [{...good,repository:{...good.repository,private:'false'}},env],
  [{...good,sender:{...sender,id:99}},env],
  [{...good,sender:{...sender,login:'attacker'}},env],
  [{...good,issue:{...good.issue,user:{...sender,id:99}}},env],
  [{...good,issue:{...good.issue,user:{...sender,login:'attacker'}}},env],
  [{...good,issue:{...good.issue,pull_request:{url:'pr'}}},env],
  [{...good,issue:{...good.issue,title:'fake-job'}},env],
  [{...good,issue:{...good.issue,labels:[]}},env],
  [{...good,issue:{...good.issue,number:-1}},env],
  [{...good,action:'edited'},env],
  [{...good,action:'labeled',label:{name:'other'}},env],
  [good,{...env,GITHUB_EVENT_NAME:'pull_request'}],
  [good,{...env,GITHUB_EVENT_NAME:'pull_request_target'}],
  [good,{...env,GITHUB_WORKFLOW_REF:env.GITHUB_WORKFLOW_REF.replace('main','attacker')}],
  [good,{...env,GITHUB_REF:'refs/pull/1/merge'}],
  [good,{...env,GITHUB_RUN_ATTEMPT:'2'}],
  [good,{...env,GITHUB_ACTOR:'attacker'}],
  [good,{...env,GITHUB_REPOSITORY:'attacker/control'}],
 ];
 for(const [candidate,environment] of invalid)
  assert.throws(()=>attestOwnerPcJobEvent(candidate,environment,policy),
    /CONTROL_(REPOSITORY|WORKFLOW|OWNER|ISSUE|EVENT)/);
});
test('public pc-job preserves fixed A-grade source+report boundary',()=>{
 assert.match(entry,/policy\.operations\[raw\.operation\]\?\.grade==='A'/);
 assert.match(entry,/policy\.mutationsEnabled===false/);
 assert.match(entry,/policy\.maxAutomaticRetries===0/);
 assert.match(entry,/assertSupervisorOwner\(root,host\)/);
 assert.match(entry,/digest\(fs\.readFileSync\(path\.join\(root,rel\)\)\)===sha/);
 assert.doesNotMatch(wf,/pull_request:\s*\n|pull_request_target:/);
 assert.match(wf,/controller\\entry\.mjs/);
 assert.match(wf,/controller\\upload\.mjs/);
});

test('public JSON/TXT export never contains local private result payload or token',()=>{
 const original={schema:'ZGMINI_PC_RESULT_V1',
  jobId:'run-46021321376-1-seat-3',
  requestId:'pc-supervisor-smoke-12345678',
  operation:'runner-smoke',seat:3,status:'PASS',
  code:'RUNNER_COMMAND_EXECUTED',actualExecutionSha:'a'.repeat(40),
  result:{secret:'DO_NOT_PUBLISH_TEST_SECRET',privateConfig:'e:/ZGmini/data/private',
    source:'internal raw source',token:'ghp_fake_not_real'},
  protectedBefore:{rawSensitive:'DO_NOT_PUBLISH_TEST_SECRET'},
  prior:{unredacted:'DO_NOT_PUBLISH_TEST_SECRET'},
  collector:{environment:'DO_NOT_PUBLISH_TEST_SECRET'}};
 const sourceBefore=JSON.stringify(original);
 const publicReceipt=publicPcReportProjection(original);
 assert.deepEqual(Object.keys(publicReceipt).sort(),[
  'actualExecutionSha','code','jobId','operation','reportTransfer','requestId',
  'schema','seat','status','result','returnContract'
 ].sort());
 assert.equal(publicReceipt.reportTransfer.status,'INCOMPLETE');
 assert.equal(publicReceipt.reportTransfer.code,'STRUCTURED_TECHNICAL_RETURN');
 assert.equal(publicReceipt.code,'RUNNER_COMMAND_EXECUTED');
 assert.equal(publicReceipt.status,'PASS');
 assert.doesNotMatch(JSON.stringify(publicReceipt),
  /DO_NOT_PUBLISH_TEST_SECRET|ghp_fake_not_real|private|ZGmini|internal raw source/);
 assert.equal(JSON.stringify(original),sourceBefore,'input result remains untouched');
 assert.throws(()=>publicPcReportProjection({...original,jobId:'../escape'}),
  /PUBLIC_REPORT_SCOPE_UNVERIFIED/);
});

test('public report uploader verifies repo API identity before selecting sanitized receipt',()=>{
 const upload=fs.readFileSync(new URL('../controller/upload.mjs',import.meta.url),'utf8');
 assert.match(upload,/repository=await api\(''\)/);
 assert.match(upload,/repository\.data\?\.id===1442936296/);
 assert.match(upload,/repository\.data\.owner\?\.id===327938088/);
 assert.match(upload,/typeof repository\.data\.private==='boolean'/);
 assert.match(upload,/repository\.data\.private\?report:\s*publicPcReportProjection\(report\)/);
 assert.match(upload,/REPORT_REPOSITORY_UNVERIFIED/);
 const before=upload.indexOf('const {json,txt,parts}=renderCompleteReport');
 const after=upload.indexOf('uploadVerifiedReportPairAtomic(');
 assert.ok(before>upload.indexOf('repository=await api')&&after>before);
});

test('public A logs redact raw Worker payload while private path stays unchanged',()=>{
 const report={schema:'ZGMINI_PC_RESULT_V1',status:'PASS',
  code:'RUNNER_COMMAND_EXECUTED',result:{token:'DO_NOT_PUBLISH_TEST_SECRET'},
  privateHistory:'DO_NOT_PUBLISH_TEST_SECRET'};
 const publicLog=publicJobLogEnvelope(report,false);
 assert.deepEqual(publicLog,{status:'PASS',code:'PUBLIC_LOCAL_RESULT_REDACTED'});
 assert.doesNotMatch(JSON.stringify(publicLog),/DO_NOT_PUBLISH_TEST_SECRET/);
 assert.equal(publicJobLogEnvelope(report,true),report);
 assert.deepEqual(publicJobLogEnvelope(null,false),{
  status:'BLOCKED',code:'PUBLIC_LOCAL_RESULT_REDACTED'
 });
 assert.match(entry,/publicJobLogEnvelope\(result\.report,event\?\.repository\?\.private\)/);
});


test('public A Issue comment heading uses the same projected bytes as JSON/TXT',()=>{
 const uploader=fs.readFileSync(new URL('../controller/upload.mjs',import.meta.url),'utf8');
 assert.match(uploader,/const publishedReport=JSON\.parse\(json\)/);
 assert.match(uploader,/const transfer=publishedReport\.reportTransfer/);
 assert.match(uploader,/\*\*\$\{publishedReport\.status\} — \$\{publishedReport\.code\}\*\*/);
 assert.doesNotMatch(uploader,/\*\*\$\{report\.status\} — \$\{report\.code\}\*\*/);
 // A locally held raw code must never influence the public title.
 const secret='DO_NOT_PUBLISH_TEST_SECRET';
 const raw={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-150-1-seat-2',
   status:'PASS',code:secret,private:{token:secret}};
 const safe=publicPcReportProjection(raw);
 const transmittedJson=JSON.stringify(safe);
 const publishedReport=JSON.parse(transmittedJson);
 const headline=`**${publishedReport.status} — ${publishedReport.code}**`;
 assert.equal(headline,'**PASS — PUBLIC_RESULT_CODE_REDACTED**');
 assert.doesNotMatch(headline,/DO_NOT_PUBLISH_TEST_SECRET/);
});


test('installed Public A Controller must pass immutable host gate before old PC entry and upload',()=>{
 const target='555f95708984580cd7d5a0fd05a80b718e867710';
 // Exact blob from e11ba38...; the fixture also works in a shallow checkout.
 const baselineBlob='3f4aa57e789a163b03324b537a01fed56623a99a';
 const root=fileURLToPath(new URL('../',import.meta.url));
 assert.ok(publicA,'fixed Public A job candidate must exist on this Draft branch');
 const gate=publicA.match(/- name: Verify pinned installed Public A Controller before all host actions\n\s+id: installed_controller\n\s+run: >-\n\s+"E:\\ZGmini\\runtime\\node\.exe" -e "([^"\n]+)"/);
 assert.ok(gate,'one fixed installed-file preflight must precede every host action');
 const script=gate[1];
 assert.doesNotMatch(script,/spawn|execFile|writeFile|unlink|rename/);
 assert.match(script,/method:'GET',redirect:'error'/);
 assert.match(script,/https:\/\/api\.github\.com\/repos\/ansqhd5774-Choi\/zgmini-pc-control\//);
 assert.match(script,/git\/blobs\/[a-f0-9]{40}/);
 assert.match(script,/PUBLIC_TREE_VERIFIER_INVALID/);
 assert.ok(script.indexOf('PUBLIC_TREE_VERIFIER_INVALID')<script.indexOf("await import('data:"),'downloaded verifier is hash checked before import');
 assert.ok(script.length<7800,'fixed command fits Windows cmd limit');
 assert.doesNotMatch(script,/Object\.(?:entries|values)\(process\.env|console\.log\(token/);
 assert.match(script,/h\.controllerSourceSha!==/);
 assert.match(script,/lstatSync/);
 assert.match(script,/createHash\('sha256'\)/);
 assert.match(script,/process\.exit\(2\)/);
 assert.match(script,/catch\{process\.exitCode=2\}/);
 const noticeStart=wf.indexOf('\n  # Report a malformed Owner request');
 const noticeEnd=wf.indexOf('  approved-pc-job:',noticeStart);
 assert.ok(noticeStart>0&&noticeEnd>noticeStart,'isolated hosted notice must precede unchanged private job');
 const withoutNotice=wf.slice(0,noticeStart)+wf.slice(noticeEnd);
 const privateHead=withoutNotice.slice(0,withoutNotice.indexOf('  public-approved-a:'));
 const original=fs.readFileSync(new URL('./fixtures/pc-job-before-public-gate.txt',import.meta.url),'utf8').replace(/\r\n/g,'\n');
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(original)+'\0').update(original).digest('hex'),baselineBlob,'frozen workflow baseline must retain its independently verified Git blob identity');
 const readbackPrivate="if: contains(github.event.issue.body, 'preimageManifestPath') || contains(github.event.issue.body, 'readbackSpecPath')";
 const readbackPublic="if: steps.installed_controller.outcome == 'success' && (contains(github.event.issue.body, 'preimageManifestPath') || contains(github.event.issue.body, 'developmentManifestPath') || contains(github.event.issue.body, 'readbackSpecPath'))";
 const readbackCount=wf.split("contains(github.event.issue.body, 'readbackSpecPath')").length-1;
 assert.ok(readbackCount===0||readbackCount===2,'readback routing is absent or present in both authenticated stagers');
 if(readbackCount){assert.ok(privateHead.includes(readbackPrivate));assert.ok(publicA.includes(readbackPublic));}
 const correlationLine="run-name: 'ZGMINI PC Job issue #${{ github.event.issue.number }}'\n";
 assert.equal(privateHead.split(correlationLine).length,2,'exactly one fixed numeric issue correlation line');
 const queueGroup='pc-request-${{ github.event.issue.number }}';
 const privateQueue='    concurrency:\n      group: '+queueGroup+'\n      cancel-in-progress: false\n      queue: max\n';
 assert.equal(privateHead.split(privateQueue).length,2,'exactly one private execution queue');
 const oldRootQueue='concurrency:\n  group: '+queueGroup+'\n  cancel-in-progress: false\n';
 const normalizedPrivateHead=privateHead.replace(readbackPrivate,"if: contains(github.event.issue.body, 'preimageManifestPath')").replace(correlationLine,'').replace(privateQueue,'')
  .replace('jobs:\n',oldRootQueue+'jobs:\n');
 assert.equal(normalizedPrivateHead,original.slice(0,original.indexOf('  public-approved-a:')),
  'legacy Private job and owner admission must remain byte-identical except the verified queue relocation and exact authenticated readback routing');
 const publicTail=wf.slice(wf.indexOf('  # Public issue observation'));
 const originalPublicTail=original.slice(original.indexOf('  # Public issue observation'));
 const expectedPublicTail=originalPublicTail
  .replace('actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
   'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1')
  .replace('actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
   'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444')
  .replace("          node-version: '22'\n      - name: Verify public Issue",
   "          node-version: '22'\n          package-manager-cache: false\n      - name: Verify public Issue");
 assert.notEqual(expectedPublicTail,originalPublicTail,'Node 24 replacement must not be a no-op');
 assert.equal(publicTail,expectedPublicTail,
  'Public source observation must differ only by reviewed Node 24 Action pins and no-cache setting');
 const exactPaths=[
  'controller/common.mjs','controller/entry.mjs',
  'controller/preimage-manifest-stager.mjs','controller/upload.mjs'];
 const files=Object.fromEntries(exactPaths.map(rel=>[
  rel,execFileSync('git',['show',target+':'+rel],{cwd:root,maxBuffer:1_000_000})]));
 const digests=Object.fromEntries(Object.entries(files).map(([rel,bytes])=>[
  rel,createHash('sha256').update(bytes).digest('hex')]));
 for(const [rel,expected] of Object.entries(digests)){
  assert.ok(script.includes("'"+rel+"':'"+expected+"'"),'literal exact target SHA256 '+rel);
 }
 assert.ok(script.includes("h.controllerSourceSha!=='"+target+"'"));
 const baseHost={controllerSourceSha:target,controllerFiles:digests};
 const guard=({host=baseHost,fileMap=files,symlink=null,missing=null,hostSymlink=false}={})=>{
  const proc={exitCode:0,exit(code){this.exitCode=code;throw Error('EXPECTED_EXIT');}};
  const fakeFs={
   readFileSync(path){
    if(path==='E:/ZGmini/automation/pc-control/host.json')
     return JSON.stringify(host);
    const prefix='E:/ZGmini/automation/pc-control/';
    if(!path.startsWith(prefix))throw Error('WRONG_PATH');
    const rel=path.slice(prefix.length);
    if(rel===missing||!(rel in fileMap))throw Error('MISSING_FILE');
    return fileMap[rel];
   },
   lstatSync(path){
    if(path==='E:/ZGmini/automation/pc-control/host.json')
     return {isFile:()=>true,isSymbolicLink:()=>hostSymlink};
    const prefix='E:/ZGmini/automation/pc-control/';
    const rel=path.slice(prefix.length);
    if(rel===missing)throw Error('MISSING_FILE');
    return {isFile:()=>true,isSymbolicLink:()=>rel===symlink};
   }
  };
  runInNewContext(script,{require(name){
   if(name==='node:fs')return fakeFs;
   if(name==='node:crypto')return {createHash};
   throw Error('UNPINNED_IMPORT');
  },process:proc},{timeout:2000});
  return proc.exitCode;
 };
 assert.equal(guard(),0,'exact approved installed target may proceed');
 assert.equal(guard({host:{...baseHost,controllerSourceSha:'3c7d4cfefacf072fd35cb19706b352c64c5e4fd2'}}),2,
  'old installed Controller must not execute');
 for(const rel of exactPaths){
  assert.equal(guard({host:{...baseHost,controllerFiles:{...digests,[rel]:'0'.repeat(64)}}}),2,
   'forged host manifest hash fails: '+rel);
  assert.equal(guard({fileMap:{...files,[rel]:Buffer.from('changed')}}),2,
   'changed installed bytes fail: '+rel);
  assert.equal(guard({symlink:rel}),2,'symlink install file fails: '+rel);
  assert.equal(guard({missing:rel}),2,'missing file fails: '+rel);
 }
 assert.equal(guard({host:{controllerSourceSha:target}}),2,'truncated host fails');
 assert.equal(guard({host:null}),2,'missing host fails');
 assert.equal(guard({hostSymlink:true}),2,'symlink host manifest fails');
 const scope=publicA.slice(publicA.indexOf('    steps:\n'));
 const stage=scope.slice(scope.indexOf('      - name: Stage approved'),scope.indexOf('      - name: Execute fixed'));
 const execute=scope.slice(scope.indexOf('      - name: Execute fixed'),scope.indexOf('      - name: Upload sanitized'));
 const upload=scope.slice(scope.indexOf('      - name: Upload sanitized'));
 const legacyStage="if: steps.installed_controller.outcome == 'success' && (contains(github.event.issue.body, 'preimageManifestPath') || contains(github.event.issue.body, 'developmentManifestPath'))";
 const readbackStage=legacyStage.slice(0,-1)+" || contains(github.event.issue.body, 'readbackSpecPath'))";
 assert.ok(stage.includes(wf.includes("contains(github.event.issue.body, 'readbackSpecPath')")?readbackStage:legacyStage));
 assert.match(execute,/if: steps\.installed_controller\.outcome == 'success'/);
 assert.match(upload,/if: always\(\) && steps\.installed_controller\.outcome == 'success'/);
 assert.ok(scope.indexOf('id: installed_controller')<scope.indexOf('Stage approved'));
 assert.ok(scope.indexOf('Stage approved')<scope.indexOf('Execute fixed'));
 assert.ok(scope.indexOf('Execute fixed')<scope.indexOf('Upload sanitized'));
});


test('Windows CMD interprets immutable Public A gate with fail-closed missing-host result and no output',{
 skip:process.platform!=='win32'
},()=>{
 const gate=publicA.match(/id: installed_controller\n\s+run: >-\n\s+"E:\\ZGmini\\runtime\\node\.exe" -e "([^"\n]+)"/);
 assert.ok(gate);
 // GitHub Actions cmd shell writes the run block to a temporary .cmd file;
 // running cmd /s /c on a nested quoted command is not equivalent.
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-public-a-shell-'));
 try{
  const cmdFile=path.join(temp,'gate.cmd');
  const fixtureGate=gate[1].replace("r='E:/ZGmini/automation/pc-control'","r='"+temp.replaceAll('\\','/')+"/missing-host'");
  assert.notEqual(fixtureGate,gate[1]);
  fs.writeFileSync(cmdFile,'@echo off\r\n"'+process.execPath+
   '" -e "'+fixtureGate+'"\r\nexit /b %ERRORLEVEL%\r\n');
  const result=spawnSync('cmd.exe',['/d','/c',cmdFile],{
   encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:16384});
  assert.equal(result.error,undefined);
  assert.equal(result.status,2,'missing on-host manifest never permits Public action');
  assert.equal(result.stdout,'','Windows CMD guard must not reveal private data');
  assert.equal(result.stderr,'','Windows CMD guard failure must not echo local file paths');
 }finally{fs.rmSync(temp,{force:true,recursive:true});}
});

// #5137: Public read-only intake must not reintroduce Node 20 Actions or implicit cache.
test('Public read-only intake pins Node 24 Actions without changing the PC execution boundary',()=>{
 const intake=wf.split('  public-readonly-intake:\n')[1];
 assert.ok(intake,'existing Public intake job must remain present');
 assert.match(intake,/runs-on: ubuntu-latest/);
 assert.match(intake,/permissions:\n\s+contents: read/);
 assert.match(intake,/uses: actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1/);
 assert.match(intake,/ref: \$\{\{ github\.sha \}\}/);
 assert.match(intake,/persist-credentials: false/);
 assert.match(intake,/uses: actions\/setup-node@a0853c24544627f65ddf259abe73b1d18a591444/);
 assert.match(intake,/node-version: '22'/);
 assert.match(intake,/package-manager-cache: false/);
 assert.doesNotMatch(intake,/11d5960a326750d5838078e36cf38b85af677262|49933ea5288caeca8642d1e84afbd3f7d6820020/);
 assert.doesNotMatch(intake,/self-hosted|controller\\entry\.mjs|maintenance-agent\.mjs/);
});

// #5480: skipped label events must not reserve the PC queue. Public and
// Private operating effects retain the same per-Issue lane; the read-only
// Hosted observer has no dependency on that lane.
test('PC concurrency is admitted-job scoped and preserves valid pending requests',()=>{
 const group='pc-request-${{ github.event.issue.number }}';
 for(const name of ['approved-pc-job','public-approved-a']){
  const fields=assertJobQueueMapping(wf,name,group);
  assert.ok(fields.get('if').includes("github.event.action == 'opened' ||"));
  assert.ok(fields.get('if').includes("github.event.label.name == 'pc-job'"));
  assert.equal(fields.has('needs'),false);
 }
 const observer=jobFields(wf,'public-readonly-intake');
 assert.equal(observer.get('runs-on'),'ubuntu-latest');
 assert.equal(observer.has('concurrency'),false);
 assert.equal(observer.has('needs'),false);
});

test('missing-label Owner notice is hosted, event-specific, and does not enter PC lanes',()=>{
 const fields=jobFields(wf,'owner-missing-label-notice');
 assert.equal(fields.get('runs-on'),'ubuntu-latest');
 assert.equal(fields.has('needs'),false);
 assert.equal(fields.has('concurrency'),false);
 const notice=wf.split('  owner-missing-label-notice:\n')[1].split('  approved-pc-job:\n')[0];
 for(const predicate of [
  "github.event.repository.id == 1442936296",
  "github.event.repository.owner.id == 327938088",
  "github.actor_id == 327938088",
  "github.event.sender.id == 327938088",
  "github.event.issue.user.id == 327938088",
  "github.event.action == 'opened'",
  "github.event.issue.title == 'pc-job'",
  "github.event.issue.pull_request == null",
  "!contains(github.event.issue.labels.*.name, 'pc-job')"
 ]) assert.ok(notice.includes(predicate),predicate);
 assert.match(notice,/permissions:\n\s+issues: write/);
 assert.doesNotMatch(notice,/self-hosted|controller\\entry|actions\/checkout|issues\/.*\/labels/);
 for(const field of ['REQUEST_LABEL_MISSING','LAST_PASS:','FIRST_FAIL:','EXPECTED:','ACTUAL:','REASON:','EXECUTION: NOT_ADMITTED_BY_THIS_EVENT','RECOVERY:','RESULT_COMMENT_LOOKUP_FAILED','RESULT_COMMENT_DELIVERY_FAILED'])assert.ok(notice.includes(field),field);
 assert.ok(notice.indexOf('tee -a "$GITHUB_STEP_SUMMARY"')<notice.indexOf('gh api --method POST'));
 assert.match(notice,/pc-job-missing-label-run:/);
 assert.match(notice,/grep -Fq/);
 for(const name of ['approved-pc-job','public-approved-a','public-readonly-intake']){
  assert.ok(jobFields(wf,name).get('if').includes("contains(github.event.issue.labels.*.name, 'pc-job')"));
 }
});
