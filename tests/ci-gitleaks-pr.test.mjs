import test from 'node:test';
import assert from 'node:assert/strict';
import {GITLEAKS_LINUX_SHA256,selectScanRelease,GITLEAKS_ZIP_SHA256,GITLEAKS_FINDINGS_EXIT_CODE,prCommitRange,requireExactSha256,requireGitleaksClean,summarizeFindingMetadata} from '../tools/ci-gitleaks-pr.mjs';
import {verifiedPublicMergeRange,publicMergeChangedPaths,publicMergeLogOptions} from '../tools/public-ci-merge-tree.mjs';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const base='a'.repeat(40),head='b'.repeat(40);
test('validate exact PR base/head with no ambiguous ref',()=>{
 assert.deepEqual(prCommitRange({pull_request:{base:{sha:base},head:{sha:head}}},head),
  {base,head});
 assert.throws(()=>prCommitRange({pull_request:{base:{sha:base},head:{sha:head}}},base),
  /GITLEAKS_PR_RANGE_INVALID/);
 assert.throws(()=>prCommitRange({pull_request:{base:{sha:base},head:{sha:base}}},base),
  /GITLEAKS_PR_RANGE_INVALID/);
});
test('release digest mismatch is a hard failure',()=>{
 assert.match(GITLEAKS_ZIP_SHA256,/^[0-9a-f]{64}$/);
 assert.throws(()=>requireExactSha256(Buffer.from('not-release'),GITLEAKS_ZIP_SHA256),
  /GITLEAKS_RELEASE_SHA256_MISMATCH/);
});

test('gitleaks scanner failure remains fail-closed with sanitized distinct classification',()=>{
 assert.equal(GITLEAKS_FINDINGS_EXIT_CODE,2);
 assert.equal(requireGitleaksClean({status:0,error:null,signal:null}),true);
 assert.throws(()=>requireGitleaksClean({status:2}),/GITLEAKS_FINDINGS_DETECTED/);
 for(const result of [{status:1},{status:3},{status:127}]){
  assert.throws(()=>requireGitleaksClean(result),/GITLEAKS_SCAN_EXECUTION_FAILED/);
 }
 for(const result of [null,{status:null},{status:0,error:Error('INTERNAL_REDACTED')},{status:0,signal:'SIGKILL'}]){
  assert.throws(()=>requireGitleaksClean(result),/GITLEAKS_EXECUTION_FAILED/);
 }
});

test('gitleaks metadata includes only validated rule, path, line and exact fingerprint',()=>{
 const summary=summarizeFindingMetadata(
  'generic-api-key\ttests/fixture.mjs\t12\t'+'a'.repeat(40)+':tests/fixture.mjs:generic-api-key:12\n'+
  'aws-access-token\t.github/workflows/ci.yml\t7\t'+'b'.repeat(40)+':.github/workflows/ci.yml:aws-access-token:7\n'+
  'generic-api-key\ttests/fixture.mjs\t12\t'+'a'.repeat(40)+':tests/fixture.mjs:generic-api-key:12\n');
 assert.deepEqual(summary,{findingCount:3,findings:[
  {ruleId:'aws-access-token',file:'.github/workflows/ci.yml',line:7,
   fingerprint:'b'.repeat(40)+':.github/workflows/ci.yml:aws-access-token:7'},
  {ruleId:'generic-api-key',file:'tests/fixture.mjs',line:12,
   fingerprint:'a'.repeat(40)+':tests/fixture.mjs:generic-api-key:12'}
 ]});
 for(const bad of ['', 'generic-api-key\t../outside\t1\t'+'a'.repeat(40)+':../outside:generic-api-key:1',
  'generic-api-key\tC:/secret\t1\t'+'a'.repeat(40)+':C:/secret:generic-api-key:1',
  'generic-api-key\ttests/file.mjs\t0\t'+'a'.repeat(40)+':tests/file.mjs:generic-api-key:0',
  'generic-api-key\ttests/file.mjs\t1\tbad-fingerprint',
  'generic-api-key\ttests/file.mjs\t1\t'+'a'.repeat(40)+':other.mjs:generic-api-key:1',
  'generic-api-key\ttests/file.mjs\t1\t'+'a'.repeat(40)+':tests/file.mjs:generic-api-key:1\nRAW_SECRET_VALUE', 1, null]){
  assert.throws(()=>summarizeFindingMetadata(bad),/GITLEAKS_REPORT_UNSAFE/);
 }
});

// Public scan must not authorize a Windows or self-hosted execution path.
test('Linux Gitleaks release requires exact Public hosted owner PR and pinned x64 bytes',()=>{
 const repo='ansqhd5774-Choi/zgmini-pc-control', id=1442936296;
 const owner='ansqhd5774-Choi', ownerId=327938088;
 const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,RUNNER_ENVIRONMENT:'github-hosted',GITHUB_SHA:'c'.repeat(40),RUNNER_OS:'Linux',RUNNER_ARCH:'X64'};
 const event={action:'opened',number:42,repository:{id,full_name:repo,private:false,visibility:'public',owner:{id:ownerId,login:owner}},pull_request:{number:42,user:{id:ownerId,login:owner},head:{sha:head,repo:{id,full_name:repo}},base:{ref:'main',sha:base,repo:{id,full_name:repo}}}};
 const release=selectScanRelease(env,event,'linux','x64');
 assert.equal(release.sha256,GITLEAKS_LINUX_SHA256);
 assert.equal(release.archive,'gitleaks.tar.gz');
 assert.match(release.url,/gitleaks_8\.30\.1_linux_x64\.tar\.gz$/);
 for(const changed of [{RUNNER_ENVIRONMENT:'self-hosted'},{RUNNER_ARCH:'ARM64'},{GITHUB_EVENT_NAME:'issue_comment'}])
  assert.throws(()=>selectScanRelease({...env,...changed},event,'linux','x64'),/GITLEAKS_ISOLATED_EVENT_REQUIRED/);
 for(const change of [e=>{e.repository.private=true},e=>{e.pull_request.user.id=1},e=>{e.pull_request.head.repo.id=1}]){
  const altered=structuredClone(event);change(altered);
  assert.throws(()=>selectScanRelease(env,altered,'linux','x64'),/GITLEAKS_ISOLATED_EVENT_REQUIRED/);
 }
 assert.throws(()=>selectScanRelease(env,event,'win32','x64'),/GITLEAKS_ISOLATED_EVENT_REQUIRED/);
 assert.equal(selectScanRelease({RUNNER_OS:'Windows'},null,'win32','x64').sha256,GITLEAKS_ZIP_SHA256);
});

 test('Public merge checkout binds both event parents and preserves original PR commit range',()=>{
 const repo='ansqhd5774-Choi/zgmini-pc-control',id=1442936296,owner='ansqhd5774-Choi',ownerId=327938088,merge='c'.repeat(40);
 const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,RUNNER_ENVIRONMENT:'github-hosted',GITHUB_SHA:merge};
 const event={action:'opened',number:42,repository:{id,full_name:repo,private:false,visibility:'public',owner:{id:ownerId,login:owner}},pull_request:{number:42,user:{id:ownerId,login:owner},head:{sha:head,repo:{id,full_name:repo}},base:{ref:'main',sha:base,repo:{id,full_name:repo}}}};
 const git=(actual,parents)=>args=>args[0]==='rev-parse'?actual:parents;
 assert.deepEqual(verifiedPublicMergeRange(event,env,git(merge,[merge,base,head].join(' '))),{base,head});
 for(const [actual,parents] of [[head,[head,base].join(' ')],[merge,[merge,head,base].join(' ')],[merge,[merge,base,'d'.repeat(40)].join(' ')],[merge,[merge,base,head,'e'.repeat(40)].join(' ')]])
  assert.throws(()=>verifiedPublicMergeRange(event,env,git(actual,parents)),/PUBLIC_CI_MERGE_TREE_MISMATCH/);
 assert.throws(()=>verifiedPublicMergeRange(event,{...env,RUNNER_ENVIRONMENT:'self-hosted'},git(merge,[merge,base,head].join(' '))),/PUBLIC_CI_MERGE_ORIGIN_UNTRUSTED/);
});


test('Public merge failure reports exact comparison without relaxing the gate or leaking raw input',()=>{
 const repo='ansqhd5774-Choi/zgmini-pc-control',id=1442936296,owner='ansqhd5774-Choi',ownerId=327938088,merge='c'.repeat(40),advanced='d'.repeat(40);
 const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,RUNNER_ENVIRONMENT:'github-hosted',GITHUB_SHA:merge};
 const event={action:'synchronize',number:42,repository:{id,full_name:repo,private:false,visibility:'public',owner:{id:ownerId,login:owner}},pull_request:{number:42,user:{id:ownerId,login:owner},head:{sha:head,repo:{id,full_name:repo}},base:{ref:'main',sha:base,repo:{id,full_name:repo}}}};
 const git=(actual,parents)=>args=>args[0]==='rev-parse'?actual:parents.join(' ');
 for(const [actual,parents,reason] of [[merge,[merge,advanced,head],'BASE_PARENT'],[merge,[merge,base,advanced],'HEAD_PARENT'],[merge,[merge,base,head,advanced],'PARENT_SHAPE'],[advanced,[advanced,base,head],'CHECKOUT_SHA'],[merge,[merge,'raw-untrusted-value',head],'BASE_PARENT']]){
  assert.throws(()=>verifiedPublicMergeRange(event,env,git(actual,parents)),e=>{
   assert.ok(e.message.startsWith('PUBLIC_CI_MERGE_TREE_MISMATCH '+reason+' '));
   assert.ok(e.message.includes('eventBase='+base));
   assert.ok(e.message.includes('eventHead='+head));
   assert.ok(!e.message.includes('raw-untrusted-value'));
   return true;
  });
 }
 assert.deepEqual(verifiedPublicMergeRange(event,env,git(merge,[merge,base,head])),{base,head});
});


test('real Git forward-only main advancement preserves original history and actual merge scope',()=>{
 const dir=mkdtempSync(join(tmpdir(),'zgmini-ci-merge-'));
 const git=args=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']});
 const write=(name,body)=>writeFileSync(join(dir,name),body);
 const commit=message=>{git(['add','.']);git(['commit','-m',message]);return git(['rev-parse','HEAD']).trim()};
 try{
  git(['init','-b','main']);git(['config','user.name','CI fixture']);git(['config','user.email','fixture@example.invalid']);git(['config','commit.gpgsign','false']);
  write('initial.txt','base');const base=commit('base');
  git(['checkout','-b','pr']);write('pr.js','export const value=1;');const head=commit('pr');
  git(['checkout','main']);write('main.js','export const main=1;');const advanced=commit('advanced main');
  git(['merge','--no-ff','--no-commit',head]);write('merge-only.js','export const merge=1;');const merge=commit('merge fixture');
  const repo='ansqhd5774-Choi/zgmini-pc-control',id=1442936296,owner='ansqhd5774-Choi',ownerId=327938088;
  const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,RUNNER_ENVIRONMENT:'github-hosted',GITHUB_SHA:merge};
  const event={action:'synchronize',number:42,repository:{id,full_name:repo,private:false,visibility:'public',owner:{id:ownerId,login:owner}},pull_request:{number:42,user:{id:ownerId,login:owner},head:{sha:head,repo:{id,full_name:repo}},base:{ref:'main',sha:base,repo:{id,full_name:repo}}}};
  const range=verifiedPublicMergeRange(event,env,git);
  assert.deepEqual(range,{base,head,mergeBase:advanced,merge});
  assert.deepEqual(publicMergeChangedPaths(range,['pr.js','original-only.js'],git).sort(),['merge-only.js','original-only.js','pr.js']);
  assert.deepEqual(publicMergeLogOptions(range),[base+'..'+head,'--diff-merges=first-parent -1 '+merge]);
  const patch=git(['log','-p','--diff-merges=first-parent','-1',merge]);
  assert.match(patch,/diff --git a\/merge-only\.js b\/merge-only\.js/);
  assert.match(patch,/diff --git a\/pr\.js b\/pr\.js/);
  assert.doesNotMatch(patch,/diff --git a\/main\.js b\/main\.js/);
  assert.throws(()=>publicMergeChangedPaths(range,null,git),/ORIGINAL_SCOPE_UNVERIFIED/);
  assert.throws(()=>publicMergeChangedPaths(range,[],()=>{throw Error('missing objects')}),/MERGE_SCOPE_UNVERIFIED/);
  assert.throws(()=>publicMergeChangedPaths(range,[],()=> 'partial filename'),/MERGE_SCOPE_UNVERIFIED/);
  assert.throws(()=>verifiedPublicMergeRange(event,env,args=>args[0]==='merge-base'?head:git(args)),/BASE_PARENT/);
  assert.throws(()=>verifiedPublicMergeRange(event,env,args=>{if(args[0]==='merge-base')throw Error('shallow history');return git(args)}),/BASE_PARENT/);
  const same=structuredClone(event);same.pull_request.base.sha=advanced;
  assert.deepEqual(verifiedPublicMergeRange(same,env,git),{base:advanced,head});
  assert.deepEqual(publicMergeLogOptions({base:advanced,head}),[advanced+'..'+head]);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
