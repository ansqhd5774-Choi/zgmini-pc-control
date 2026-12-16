import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {checkpointStore} from '../skills/recipe-github-r1.mjs';
import {auditWriterSource} from '../skills/recipe-writer-ci-r1.mjs';
const index=JSON.parse(readFileSync(new URL('../skills/SKILL_INDEX.json',import.meta.url)));
const repository='ansqhd5774-Choi/zgmini',targetSha='a'.repeat(40),expectedMergeSha='b'.repeat(40),blob='c'.repeat(40);
const requiredSteps=['Provider connection regression tests','Regression tests','PC publication recovery tests'];
const inputs={repository,targetSha,expectedMergeSha,prNumber:1,runId:2,jobId:3,requiredSteps};
function fixture(t){
 const dir=mkdtempSync(path.join(tmpdir(),'recipe-ci-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const get=async p=>{
 if(p.endsWith('/pulls/1'))return {merged:true,merge_commit_sha:expectedMergeSha,changed_files:1,head:{sha:targetSha,repo:{full_name:repository}}};
 if(p.includes('/pulls/1/files?'))return [{filename:'lib/a.mjs',status:'modified',sha:blob}];
 if(p.includes('/contents/lib/a.mjs'))return {type:'file',path:'lib/a.mjs',sha:blob};
 if(p.endsWith('/actions/runs/2'))return {id:2,head_sha:targetSha,path:'.github/workflows/node.js.yml',status:'completed',conclusion:'success',run_attempt:1};
 if(p.endsWith('/actions/jobs/3'))return {id:3,run_id:2,head_sha:targetSha,run_attempt:1,name:'check',status:'completed',conclusion:'success',steps:requiredSteps.map(name=>({name,status:'completed',conclusion:'success'}))};
 if(p.includes('/check-runs?'))return {check_runs:[{id:3,head_sha:targetSha,name:'check',app:{slug:'github-actions'},status:'completed',conclusion:'success',details_url:'https://github.com/'+repository+'/actions/runs/2/job/3'}]};
 if(p.includes('/contents/.github/workflows/node.js.yml'))return {type:'file',path:'.github/workflows/node.js.yml',sha:blob};
 throw Error('unexpected endpoint');
 };
 return {index,inputs,store:checkpointStore(dir),get};
}
test('two registered skills, exact PR head and tested SHA, persisted resume',async t=>{
 const f=fixture(t),a=await auditWriterSource(f);assert.equal(a.status,'PASS');assert.equal(a.metrics.executed,2);assert.equal(a.githubApiCalls,8);
 const b=await auditWriterSource(f);assert.equal(b.status,'PASS');assert.equal(b.metrics.reused,1);assert.equal(b.githubApiCalls,7);
});
test('failed CI preserves PR evidence and only missing stage resumes',async t=>{
 const f=fixture(t),get=f.get;f.get=async p=>{const v=await get(p);return p.endsWith('/actions/jobs/3')?{...v,conclusion:'failure'}:v;};
 const a=await auditWriterSource(f);assert.equal(a.status,'INCOMPLETE');assert.equal(a.checkpoint.steps.pr.status,'PASS');assert.equal(a.checkpoint.steps.ci.status,'FAIL');
 f.get=get;const b=await auditWriterSource(f);assert.equal(b.status,'PASS');assert.equal(b.metrics.reused,1);
});
test('wrong PR head blocks CI, no CI calls',async t=>{
 const f=fixture(t),get=f.get;f.get=async p=>{const v=await get(p);return p.endsWith('/pulls/1')?{...v,head:{sha:expectedMergeSha,repo:{full_name:repository}}}:v;};
 const a=await auditWriterSource(f);assert.equal(a.status,'INCOMPLETE');assert.equal(a.githubApiCalls,1);assert.equal(a.checkpoint.steps.ci.status,'BLOCKED_DEPENDENCY');
});
