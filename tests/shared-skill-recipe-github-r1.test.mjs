import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {checkpointStore,auditMergedPr} from '../skills/recipe-github-r1.mjs';
import {readFileSync} from 'node:fs';
const index=JSON.parse(readFileSync(new URL('../skills/SKILL_INDEX.json',import.meta.url)));
const inputs={repository:'ansqhd5774-Choi/zgmini',prNumber:1,expectedMergeSha:'a'.repeat(40)};
const sha='b'.repeat(40);
function fixture(t){const dir=mkdtempSync(path.join(tmpdir(),'recipe-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const store=checkpointStore(dir);const get=async p=>p.includes('/contents/')?{type:'file',path:'lib/a.mjs',sha}:p.includes('/files?')?[{filename:'lib/a.mjs',status:'modified',sha}]:{merged:true,merge_commit_sha:inputs.expectedMergeSha,changed_files:1};return {index,inputs,store,get};}
test('existing GET contract, persistent resume and actual call count',async t=>{
 const f=fixture(t),a=await auditMergedPr(f);assert.equal(a.status,'PASS');assert.equal(a.githubApiCalls,3);assert.equal(f.store.load().steps.audit.status,'PASS');
 const b=await auditMergedPr(f);assert.equal(b.status,'PASS');assert.equal(b.metrics.reused,1);assert.equal(b.githubApiCalls,2);
});
test('incomplete files never pass or become successful checkpoint',async t=>{
 const f=fixture(t);const get=f.get;f.get=p=>p.includes('/files?')?[]:get(p);const a=await auditMergedPr(f);assert.equal(a.status,'INCOMPLETE');assert.equal(a.githubApiCalls,2);
 f.get=get;const b=await auditMergedPr(f);assert.equal(b.status,'PASS');assert.equal(b.metrics.reused,0);
});
test('wrong merge and foreign repository rejected',async t=>{
 const f=fixture(t);f.inputs={...inputs,expectedMergeSha:'c'.repeat(40)};assert.equal((await auditMergedPr(f)).status,'INCOMPLETE');
 const g=fixture(t);g.inputs={...inputs,repository:'other/repo'};assert.equal((await auditMergedPr(g)).githubApiCalls,0);
});
