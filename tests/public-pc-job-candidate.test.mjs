import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {assessPublicPcJobCandidate,runPublicPcJobCandidate} from '../tools/public-pc-job-candidate.mjs';
import {exactPublicUpdatePostcheckTitle} from '../controller/common.mjs';

const repo='ansqhd5774-Choi/zgmini-pc-control',owner='ansqhd5774-Choi';
const request=()=>({schema:'ZGMINI_PC_JOB_V1',requestId:'pc-public-readonly-candidate-20261128-01',
  chatId:'chat-public-intake-20261128',operation:'runner-smoke',
  sourceRepository:'ansqhd5774-Choi/zgmini',sourceBranch:'main',sourceSha:'a'.repeat(40)});
const good=()=>({env:{GITHUB_EVENT_NAME:'issues',GITHUB_REPOSITORY:repo,
  GITHUB_SHA:'b'.repeat(40),GITHUB_ACTOR:owner,RUNNER_ENVIRONMENT:'github-hosted',
  ZGMINI_PC_JOB_LATE_LABEL_ENABLED:'false'},
  event:{action:'opened',number:4230,
    sender:{login:owner,id:327938088},
    repository:{full_name:repo,id:1442936296,private:false,visibility:'public',
      owner:{login:owner,id:327938088}},
    issue:{number:4230,title:'pc-job',state:'open',
      user:{login:owner,id:327938088},labels:[{name:'pc-job'}],
      body:JSON.stringify(request())}}});
const deny=(sample,code)=>{
  const out=assessPublicPcJobCandidate(sample);
  assert.equal(out.status,'BLOCKED');
  assert.equal(out.code,code);
  assert.equal(out.executionAuthorized,false);
  assert.equal(out.selfHostedAuthorized,false);
  assert.equal(out.controllerBAuthorized,false);
  assert.equal(out.approvalVerified,false);
  assert.equal(out.operationalWrites,0);
};

test('owner public issue becomes a read-only candidate and never a PC authorization',()=>{
  const s=good(),r=assessPublicPcJobCandidate(s);
  assert.equal(r.status,'CANDIDATE_ONLY');
  assert.equal(r.code,'PUBLIC_PC_JOB_READONLY_CANDIDATE');
  assert.equal(r.issueNumber,4230);
  assert.equal(r.requestDigest,createHash('sha256').update(s.event.issue.body).digest('hex'));
  assert.equal(r.executionAuthorized,false);
  assert.equal(r.selfHostedAuthorized,false);
  assert.equal(r.controllerBAuthorized,false);
  assert.equal(r.approvalVerified,false);
  assert.deepEqual(r.approvalAdvisory,{decision:'DENY',reason:'A_SCOPE_OR_EVIDENCE_MISMATCH',executionCount:0,missingEvidence:['installedHostRegistration','installedPolicyHashMatch']});
  assert.equal(r.operationalWrites,0);
  assert.equal(JSON.stringify(r).includes(s.event.issue.body),false);
});

test('hosted observer accepts fixed no-write grade-A CNN and core-status without granting authority',()=>{
 for(const operation of ['cnn-public-d1-api-readback-readonly','core-status']){
  const s=good(),request=JSON.parse(s.event.issue.body);
  request.operation=operation;
  s.event.issue.body=JSON.stringify(request);
  const out=assessPublicPcJobCandidate(s);
  assert.equal(out.status,'CANDIDATE_ONLY');
  assert.equal(out.code,'PUBLIC_PC_JOB_READONLY_CANDIDATE');
  assert.equal(out.executionAuthorized,false);
  assert.equal(out.selfHostedAuthorized,false);
  assert.equal(out.controllerBAuthorized,false);
  assert.equal(out.approvalVerified,false);
  assert.equal(out.operationalWrites,0);
  assert.equal(out.sourceOnly,true);
  assert.equal(out.requestDigest,
   createHash('sha256').update(s.event.issue.body).digest('hex'));
 }
 for(const operation of ['controller-update','writer-source-install',
  'unknown-grade-a-operation','runner-smoke;cmd']){
  const s=good(),request=JSON.parse(s.event.issue.body);
  request.operation=operation;
  s.event.issue.body=JSON.stringify(request);
  deny(s,'PUBLIC_PC_JOB_CONTRACT_DENIED');
 }
});

test('official issues opened webhook may omit redundant top-level number without weakening Issue identity',()=>{
 const sample=good();
 delete sample.event.number;
 const result=assessPublicPcJobCandidate(sample);
 assert.equal(result.status,'CANDIDATE_ONLY');
 assert.equal(result.issueNumber,4230);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.selfHostedAuthorized,false);
 const mismatch=good();mismatch.event.number=4231;
 deny(mismatch,'PUBLIC_PC_JOB_ISSUE_IDENTITY_DENIED');
 const missing=good();delete missing.event.issue.number;
 deny(missing,'PUBLIC_PC_JOB_ISSUE_IDENTITY_DENIED');
 const invalid=good();delete invalid.event.number;invalid.event.issue.number=-1;
 deny(invalid,'PUBLIC_PC_JOB_ISSUE_IDENTITY_DENIED');
});

test('exact original Public Controller postcheck is a no-effect hosted candidate, never B approval',()=>{
 const id='pc-update-11111111-1111-4111-8111-111111111111';
 const x=good();delete x.event.number;
 const post={...request(),requestId:id+'-postcheck',operation:'core-status'};
 x.event.issue.title='PC Update '+id+' postcheck';
 x.event.issue.body=JSON.stringify(post);
 const yes=assessPublicPcJobCandidate(x);
 assert.equal(yes.status,'CANDIDATE_ONLY');
 assert.equal(yes.executionAuthorized,false);
 assert.equal(yes.selfHostedAuthorized,false);
 assert.equal(yes.controllerBAuthorized,false);
 assert.equal(yes.operationalWrites,0);

 // Historical/manual owner postchecks may use the already-valid pc-[a-z0-9-]
 // request contract. Controller and hosted observer must accept the exact pair.
 const legacyId='pc-p4-core-status-20261130';
 const legacyPost={...request(),requestId:legacyId,operation:'core-status'};
 const legacy=good();delete legacy.event.number;
 legacy.event.issue.title='PC Update '+legacyId+' postcheck';
 legacy.event.issue.body=JSON.stringify(legacyPost);
 assert.equal(exactPublicUpdatePostcheckTitle(legacy.event.issue.title,legacy.event.issue.body),true);
 const legacyCandidate=assessPublicPcJobCandidate(legacy);
 assert.equal(legacyCandidate.status,'CANDIDATE_ONLY');
 assert.equal(legacyCandidate.executionAuthorized,false);
 assert.equal(legacyCandidate.selfHostedAuthorized,false);
 assert.equal(legacyCandidate.controllerBAuthorized,false);
 assert.equal(legacyCandidate.operationalWrites,0);

 // The updater-generated variant with an explicit suffix remains supported.
 const generated=structuredClone(legacy);
 const generatedBody={...legacyPost,requestId:legacyId+'-postcheck'};
 generated.event.issue.body=JSON.stringify(generatedBody);
 assert.equal(exactPublicUpdatePostcheckTitle(generated.event.issue.title,generated.event.issue.body),true);
 assert.equal(assessPublicPcJobCandidate(generated).status,'CANDIDATE_ONLY');
 assert.equal(assessPublicPcJobCandidate(generated).executionAuthorized,false);
 assert.equal(exactPublicUpdatePostcheckTitle(
   'PC Update '+legacyId+'-other postcheck',legacy.event.issue.body),false);
 assert.equal(exactPublicUpdatePostcheckTitle(
   'PC Update '+legacyId+' postcheck',JSON.stringify({...legacyPost,requestId:'pc-other-core-status-20261130-postcheck'})),false);
 assert.equal(exactPublicUpdatePostcheckTitle(
   'PC Update '+legacyId+' postcheck',JSON.stringify({...legacyPost,operation:'controller-update'})),false);

 for(const bad of [
  s=>{s.event.issue.title='PC Update pc-update-22222222-1111-4111-8111-111111111111 postcheck';},
  s=>{const p=JSON.parse(s.event.issue.body);p.requestId='pc-update-22222222-1111-4111-8111-111111111111-postcheck';s.event.issue.body=JSON.stringify(p);},
  s=>{const p=JSON.parse(s.event.issue.body);p.operation='controller-update';s.event.issue.body=JSON.stringify(p);},
  s=>{const p=JSON.parse(s.event.issue.body);p.operation='runner-smoke';s.event.issue.body=JSON.stringify(p);},
  s=>{s.event.issue.title='pc-job';},
  s=>{s.event.issue.title='PC Update '+id+' postcheck';const p=JSON.parse(s.event.issue.body);p.requestId='normal-owner-a';s.event.issue.body=JSON.stringify(p);},
 ]){
  const candidate=structuredClone(x);bad(candidate);
  deny(candidate,'PUBLIC_PC_JOB_CONTRACT_DENIED');
 }
});

test('repository visibility, owner id, name or issuer cannot bypass gate',()=>{
  for(const p of [
    s=>{s.event.repository.private=true;},
    s=>{s.event.repository.visibility='private';},
    s=>{s.event.repository.id=9;},
    s=>{s.event.repository.full_name='someone/other';},
    s=>{s.event.repository.owner.id=9;},
    s=>{s.event.repository.owner.login='someone';},
    s=>{delete s.event.repository;},
  ]){const s=good();p(s);deny(s,'PUBLIC_PC_JOB_REPOSITORY_DENIED');}
});

test('foreign actor or self-hosted execution environment is rejected',()=>{
  for(const p of [
    s=>{s.env.GITHUB_ACTOR='attacker';},
    s=>{s.env.GITHUB_EVENT_NAME='workflow_dispatch';},
    s=>{s.env.RUNNER_ENVIRONMENT='self-hosted';},
    s=>{s.env.GITHUB_REPOSITORY='another/repo';},
    s=>{s.env.GITHUB_SHA='invalid';},
  ]){const s=good();p(s);deny(s,'PUBLIC_PC_JOB_EVENT_OR_HOST_DENIED');}
});

test('issue creator, sender, labels, number, title, state and PR spoofing rejected',()=>{
  for(const p of [
    s=>{s.event.sender.id=8;},
    s=>{s.event.sender.login='bad';},
    s=>{s.event.issue.user.id=8;},
    s=>{s.event.issue.user.login='bad';},
    s=>{s.event.issue.labels=[];},
    s=>{s.event.issue.title='not-pc-job';},
    s=>{s.event.issue.state='closed';},
    s=>{s.event.issue.number=4244;},
    s=>{s.event.issue.pull_request={url:'untrusted'};},
  ]){const s=good();p(s);deny(s,'PUBLIC_PC_JOB_ISSUE_IDENTITY_DENIED');}
});

test('labeled is opt-in, owner only and requires exact pc-job label',()=>{
  let s=good();s.event.action='labeled';s.event.label={name:'pc-job'};
  deny(s,'PUBLIC_PC_JOB_ACTION_DENIED');
  s.env.ZGMINI_PC_JOB_LATE_LABEL_ENABLED='true';
  assert.equal(assessPublicPcJobCandidate(s).status,'CANDIDATE_ONLY');
  s.event.label.name='other';
  deny(s,'PUBLIC_PC_JOB_ACTION_DENIED');
  s=good();s.event.action='edited';
  deny(s,'PUBLIC_PC_JOB_ACTION_DENIED');
});

test('malformed, duplicated, extraneous, B operation and untrusted source denied',()=>{
  for(const value of [
    '{}',
    '{ bad json',
    JSON.stringify({...request(),operation:'controller-update'}),
    JSON.stringify({...request(),operation:'writer-source-install'}),
    JSON.stringify({...request(),sourceRepository:'attacker/repo'}),
    JSON.stringify({...request(),sourceBranch:'evil'}),
    JSON.stringify({...request(),sourceSha:'invalid'}),
    JSON.stringify({...request(),approvalManifestSha256:'0'.repeat(64)}),
    JSON.stringify(request()).replace(',"chatId"',',"requestId":"pc-overridden","chatId"'),
    JSON.stringify(request(),null,2),
    'x'.repeat(16385)
  ]){
    const s=good();s.event.issue.body=value;
    const r=assessPublicPcJobCandidate(s);
    assert.equal(r.status,'BLOCKED');
    assert.equal(r.executionAuthorized,false);
    assert.equal(r.operationalWrites,0);
  }
});

test('event file reader is bounded and denies invalid input without network or writes',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-public-pc-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const file=path.join(root,'event.json'),s=good();
  assert.equal(runPublicPcJobCandidate(s.env).code,'PUBLIC_PC_JOB_EVENT_FILE_INVALID');
  fs.writeFileSync(file,'{invalid');
  assert.equal(runPublicPcJobCandidate({...s.env,GITHUB_EVENT_PATH:file}).status,'BLOCKED');
  fs.writeFileSync(file,JSON.stringify(s.event));
  assert.equal(runPublicPcJobCandidate({...s.env,GITHUB_EVENT_PATH:file}).status,'CANDIDATE_ONLY');
  const link=path.join(root,'link.json');
  try{
    fs.symlinkSync(file,link);
    assert.equal(runPublicPcJobCandidate({...s.env,GITHUB_EVENT_PATH:link}).status,'BLOCKED');
  }catch(e){if(e.code!=='EPERM'&&e.code!=='EACCES')throw e;}
});

test('existing private operational job stays gated; public job cannot grant permissions',()=>{
 const yaml=fs.readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8');
 const op=yaml.split('  approved-pc-job:\n')[1]?.split('\n  public-readonly-intake:')[0];
 const pub=yaml.split('  public-readonly-intake:\n')[1];
 assert.ok(op);assert.ok(pub);
 assert.match(op,/github\.event\.repository\.private == true/);
 assert.match(op,/runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/);
 assert.match(pub,/github\.event\.repository\.private == false/);
 assert.match(pub,/runs-on: ubuntu-latest/);
 assert.match(pub,/contents: read/);
 assert.doesNotMatch(pub,/self-hosted|contents: write|issues: write|controller\\entry\.mjs|maintenance-agent\.mjs/);
 assert.match(pub,/node tools\/public-pc-job-candidate\.mjs/);
});

test('public job stdout never reveals raw worker payload, private legacy is unchanged',async()=>{
 const {publicJobLogEnvelope}=await import('../controller/common.mjs');
 const secret='fixture-hidden-local-evidence-do-not-log';
 const raw={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',
   status:'PASS',code:'SENSITIVE_PRIVATE_DETAIL',privateMetadata:secret,
   arbitrary:{paths:['C:/private/fixture']},operationalWrites:99};
 const privateView=publicJobLogEnvelope(raw,true);
 assert.strictEqual(privateView,raw);
 for(const visibility of [false,null,undefined,'public']){
   const view=publicJobLogEnvelope(raw,visibility);
   assert.deepEqual(view,{status:'PASS',code:'PUBLIC_LOCAL_RESULT_REDACTED'});
   assert.equal(JSON.stringify(view).includes(secret),false);
   assert.equal(JSON.stringify(view).includes('C:/private'),false);
   assert.equal(Object.isFrozen(view),true);
 }
 assert.deepEqual(publicJobLogEnvelope({status:'unexpected',metadata:secret},false),
   {status:'BLOCKED',code:'PUBLIC_LOCAL_RESULT_REDACTED'});
});

test('public-capable PC job has no raw stdout or unprojected Issue headline',()=>{
 const entry=fs.readFileSync(new URL('../controller/entry.mjs',import.meta.url),'utf8');
 const upload=fs.readFileSync(new URL('../controller/upload.mjs',import.meta.url),'utf8');
 const job=fs.readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8');
 // Direct stringify of the full Worker report exposes private runtime
 // inventory to GitHub Actions logs if the public A path is enabled.
 assert.doesNotMatch(entry,/console\.log\(JSON\.stringify\(result\.report\)\)/);
 const privateEventLog=/publicJobLogEnvelope\(result\.report,event\?\.repository\?\.private\)/.test(entry);
 const attestedLog=/publicJobLogEnvelope\(result\.report,admitted\.visibility==='PRIVATE'\)/.test(entry);
 assert.ok(privateEventLog||attestedLog,'only a verified visibility may choose raw private logs');
 if(attestedLog)assert.match(entry,/const admitted=attestOwnerPcJobEvent\(event,process\.env,policy\)/);
 // The public report projection has to govern the comment title too.
 assert.doesNotMatch(upload,/\*\*\$\{report\.status\} — \$\{report\.code\}\*\*/);
 assert.match(upload,/\*\*\$\{publishedReport\.status\} — \$\{publishedReport\.code\}\*\*/);
 assert.match(upload,/const publishedReport=JSON\.parse\(json\)/);
 // This is not authorization to remove Private execution checks here.
 const op=job.split('  approved-pc-job:')[1]?.split('  public-readonly-intake:')[0];
 assert.match(op??'',/github\.event\.repository\.private == true/);
 // The Public A candidate has a separate, stricter workflow/actor boundary.
 // Existing Private-only job must never be reused as a generic Public bridge.
 if(job.includes('  public-approved-a:')){
   const a=job.split('  public-approved-a:')[1]?.split('  public-readonly-intake:')[0];
   assert.ok(a,'expected separate public A job');
   for(const guard of [
     /github\.event\.repository\.private == false/,
     /github\.event\.repository\.id == 1442936296/,
     /github\.event\.repository\.owner\.id == 327938088/,
     /github\.actor_id == 327938088/,
     /github\.event\.sender\.id == 327938088/,
     /github\.event\.issue\.user\.id == 327938088/,
     /github\.ref == 'refs\/heads\/main'/,
     /github\.workflow_ref == 'ansqhd5774-Choi\/zgmini-pc-control\/\.github\/workflows\/pc-job\.yml@refs\/heads\/main'/,
     /github\.run_attempt == 1/,
     /runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/
   ])assert.match(a,guard);
   assert.doesNotMatch(a,/uses: actions\/checkout|workflow_dispatch|repository_dispatch/);
 }
});


test('Controller pre-admission failure never logs raw diagnostic code',async()=>{
 const {publicJobLogEnvelope}=await import('../controller/common.mjs');
 const entry=fs.readFileSync(new URL('../controller/entry.mjs',import.meta.url),'utf8');
 assert.match(entry,/publicJobLogEnvelope\(\{status:'BLOCKED',code\},false\)/);
 assert.doesNotMatch(entry,/console\.log\(JSON\.stringify\(\{status:'BLOCKED',code\}\)\)/);
 // Even regex-valid diagnostic codes are not public proof of safe contents.
 const secret='DO_NOT_PUBLISH_TEST_SECRET';
 const projected=publicJobLogEnvelope({status:'BLOCKED',code:secret},false);
 assert.deepEqual(projected,{status:'BLOCKED',code:'PUBLIC_LOCAL_RESULT_REDACTED'});
 assert.doesNotMatch(JSON.stringify(projected),/DO_NOT_PUBLISH_TEST_SECRET/);
});


// Runtime #4481: the installed scoped A completed successfully, but the
// hosted observer denied its legitimate nine-field request shape.
const scopedRequest=()=>({...request(),operation:'writer-install-preimage-readonly',
 preimageManifestPath:'approvals/writer-preimage/us-breadth-r2-backfill-20261127.json',
 preimageManifestSha256:'a'.repeat(64)});
test('scoped Writer A preimage is a source-only candidate without approval authority',()=>{
 const s=good();s.event.issue.body=JSON.stringify(scopedRequest());
 const out=assessPublicPcJobCandidate(s);
 assert.equal(out.status,'CANDIDATE_ONLY');
 for(const k of ['executionAuthorized','selfHostedAuthorized','controllerBAuthorized','approvalVerified'])
  assert.equal(out[k],false,k);
 assert.equal(out.sourceOnly,true);
 assert.equal(out.operationalWrites,0);
 assert.equal(out.requestDigest,createHash('sha256').update(s.event.issue.body).digest('hex'));
 assert.doesNotMatch(JSON.stringify(out),/preimageManifest|writer-preimage/);
});
for(const [name,change] of [
 ['missing path',r=>delete r.preimageManifestPath],
 ['missing digest',r=>delete r.preimageManifestSha256],
 ['wrong operation',r=>r.operation='runner-smoke'],
 ['B operation',r=>r.operation='controller-update'],
 ['path traversal',r=>r.preimageManifestPath='approvals/writer-preimage/../elsewhere.json'],
 ['foreign root',r=>r.preimageManifestPath='approvals/writer-updates/fixture.json'],
 ['invalid digest',r=>r.preimageManifestSha256='a'.repeat(63)],
 ['unknown field',r=>r.extra=true],
 ['nonstring path',r=>r.preimageManifestPath=['approvals/writer-preimage/fixture.json']]
])test('scoped A candidate rejects '+name,()=>{
 const s=good(),r=scopedRequest();change(r);
 s.event.issue.body=JSON.stringify(r);
 deny(s,'PUBLIC_PC_JOB_CONTRACT_DENIED');
});


test('hosted contract denial identifies the exact rejected condition without changing authority or exposing input',()=>{
 const cases=[
  ['OBJECT_SHAPE',()=>JSON.stringify([])],
  ['NON_COMPACT_BODY',r=>JSON.stringify(r,null,2)],
  ['REQUIRED_FIELDS',r=>{delete r.chatId;return JSON.stringify(r)}],
  ['FIELD_COUNT',r=>JSON.stringify({...r,unexpected:'fixture-redacted-value'})],
  ['SCOPED_PREIMAGE_SHAPE',r=>JSON.stringify({...r,operation:'writer-install-preimage-readonly',preimageManifestPath:'fixture-redacted-value',preimageManifestSha256:'a'.repeat(64)})],
  ['SCHEMA',r=>JSON.stringify({...r,schema:'fixture-redacted-value'})],
  ['REQUEST_ID',r=>JSON.stringify({...r,requestId:'fixture-redacted-value'})],
  ['CHAT_ID',r=>JSON.stringify({...r,chatId:'fixture-redacted-value'})],
  ['OPERATION_OR_TITLE_SCOPE',r=>JSON.stringify({...r,operation:'fixture-redacted-value'})],
  ['SOURCE_REPOSITORY',r=>JSON.stringify({...r,sourceRepository:'fixture-redacted-value'})],
  ['SOURCE_BRANCH',r=>JSON.stringify({...r,sourceBranch:'fixture-redacted-value'})],
  ['SOURCE_SHA',r=>JSON.stringify({...r,sourceSha:'fixture-redacted-value'})]
 ];
 for(const [reason,body] of cases){
  const s=good();s.event.issue.body=body(request());
  deny(s,'PUBLIC_PC_JOB_CONTRACT_DENIED');
  const out=assessPublicPcJobCandidate(s);
  assert.equal(out.contractReason,reason);
  assert.equal(out.sourceOnly,true);
  assert.doesNotMatch(JSON.stringify(out),/fixture-redacted-value|preimageManifestPath|requestDigest/);
 }
 assert.equal(Object.hasOwn(assessPublicPcJobCandidate(good()),'contractReason'),false);
});

test('Public A self-hosted admission records a pinned advisory without making it authoritative',()=>{
 const job=fs.readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8');
 const publicAt=job.indexOf('public-approved-a:');
 const advisoryAt=job.indexOf('Record installed A approval advisory (non-authoritative)');
 const stageAt=job.indexOf('Stage approved read-only preimage scope',publicAt);
 assert.ok(publicAt>=0&&advisoryAt>publicAt&&advisoryAt<stageAt);
 const advisory=job.slice(advisoryAt,stageAt);
 assert.match(advisory,/continue-on-error: true/);
 assert.match(advisory,/executionAuthorized:false/);
 assert.match(advisory,/4163da686c4845deafd85d1d8b2df353382e328e/);
 assert.match(advisory,/installedHostRegistration|registeredHost:true/);
 assert.doesNotMatch(advisory,/if:.*decision|AUTO_APPROVE.*if|exit 1/);
});

test('installed-host advisory Node payload parses and its classifier pin matches the canonical module',()=>{
 const job=fs.readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8');
 const start=job.indexOf('Record installed A approval advisory (non-authoritative)');
 const end=job.indexOf('Stage approved read-only preimage scope',start);
 const advisory=job.slice(start,end);
 const match=advisory.match(/\$script = @'\r?\n([\s\S]*?)\r?\n\s*'@/);
 assert.ok(match,'PowerShell here-string must contain the Node advisory source');
 const source=fs.readFileSync(new URL('../ci-approval/a-auto-approval.mjs',import.meta.url),'utf8');
 const blob=Buffer.concat([Buffer.from('blob '+Buffer.byteLength(source)+String.fromCharCode(0)),Buffer.from(source)]);
 assert.equal(createHash('sha1').update(blob).digest('hex'),'4163da686c4845deafd85d1d8b2df353382e328e');
 const workflowSource=fs.readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8');
 const advisoryStart=workflowSource.indexOf('Record installed A approval advisory (non-authoritative)');
 const advisoryEnd=workflowSource.indexOf('Stage approved read-only preimage scope',advisoryStart);
 const advisoryBlock=workflowSource.slice(advisoryStart,advisoryEnd);
 for(const token of ['GITHUB_STEP_SUMMARY','hostManifestVerified:true','ownerEventVerified','supervisorOwnerVerified:true','installedPolicyHashMatch:policyMatch','A_ADVISORY_EVIDENCE_UNAVAILABLE'])assert.ok(advisoryBlock.includes(token),token);

 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-a-advisory-'));
 try{
  const file=path.join(root,'advisory.mjs');
  fs.writeFileSync(file,match[1]);
  const checked=spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
  assert.equal(checked.status,0,checked.stderr||checked.stdout);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('A/B/C policy regression also runs on matching Main pushes',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/abc-automatic-approval-policy-ci.yml',import.meta.url),'utf8');
 const nl=String.fromCharCode(10);
 assert.ok(workflow.includes('  push:'+nl+'    branches: [main]'));
 assert.ok(workflow.includes("github.event_name == 'push'"));
 assert.ok(workflow.includes('github.event.pull_request.head.sha || github.sha'));
 assert.ok(workflow.includes('  pull_request:'+nl));
});
