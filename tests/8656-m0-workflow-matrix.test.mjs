import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root = new URL('../docs/plans/', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
test('M0 inventory and evidence index have exact repository-qualified coverage', () => {
  const matrix = read('8656-m0-workflow-matrix.md');
  const inventory = [...matrix.matchAll(/^\| (zgmini|control) \/ [^|]+ \| ([^|]+\.yml) \|/gm)].map(m=>m[1]+'/'+m[2]);
  assert.equal(inventory.length,112);
  assert.equal(new Set(inventory).size,112);
  const core = ['development-lifecycle','ci-approval-event-intake','ci-approved-writer-b-once','pc-job'].map(n=>'control/'+n+'.yml');
  const evidence = [...core];
  const links = [...matrix.matchAll(/\]\((8656-m0-job-evidence-[\w-]+\.json)\)/g)].map(m=>m[1]);
  assert.equal(links.length,14);
  for(const link of links){
    const data=JSON.parse(read(link));
    for(const row of data.rows){
      assert.match(row.blob,/^[a-f0-9]{40}$/);
      assert.ok(row.lines?.length || row.sourceExcerpt?.length);
      evidence.push((row.repository?.endsWith('/zgmini')?'zgmini':'control')+'/'+row.file);
    }
  }
  assert.equal(evidence.length,112);
  assert.equal(new Set(evidence).size,112);
  assert.deepEqual(evidence.sort(),inventory.sort());
});

import {extractWorkflowEvidence} from '../tools/8656-workflow-job-evidence.mjs';
import {readdirSync} from 'node:fs';
test('job overrides, inheritance, multiline commands and events retain source evidence',()=>{
 const source = 'on:\n  workflow_run:\n    workflows: [Build]\n    types: [completed]\npermissions:\n  contents: read\njobs:\n  first:\n    runs-on: ubuntu-24.04\n    steps:\n      - run: |\n          echo first\n          echo second\n  second:\n    permissions: {}\n    runs-on: ubuntu-24.04\n    steps:\n      - run: echo third\n';
 const result=extractWorkflowEvidence(source,'fixture.yml');
 assert.equal(result.rows.length,2);
 assert.equal(result.rows[0].permissionOrigin,'workflow');
 assert.match(result.rows[0].permissionSource,/contents: read/);
 assert.equal(result.rows[1].permissionOrigin,'job');
 assert.match(result.rows[1].permissionSource,/permissions: \{\}/);
 assert.match(result.rows[0].jobSource,/echo first\n          echo second/);
 assert.match(result.eventSource,/workflow_run/);
 assert.equal(extractWorkflowEvidence(source.replace('permissions:\n  contents: read\n',''),'fixture.yml').rows[0].permissionOrigin,'repository-default-unresolved');
});
test('extract evidence from every current Controller workflow',()=>{
 const dir=new URL('../.github/workflows/',import.meta.url);
 const files=readdirSync(dir).filter(n=>/\.ya?ml$/.test(n));
 assert.ok(files.length>=100);
 for(const file of files){
   const result=extractWorkflowEvidence(readFileSync(new URL(file,dir),'utf8'),file);
   assert.ok(result.rows.length,file);
   for(const row of result.rows){
     assert.ok(row.jobSource.includes(row.job+':'),file);
     assert.ok(row.eventSource,file);
     assert.ok(['job','workflow','repository-default-unresolved'].includes(row.permissionOrigin),file);
   }
 }
});

import {createHash} from 'node:crypto';
test('extract all twelve pinned public zgmini workflow blobs', {timeout:120000}, async()=>{
 const rows=['01','02'].flatMap(n=>JSON.parse(read('8656-m0-job-evidence-zgmini-'+n+'.json')).rows);
 assert.equal(rows.length,12);
 for(const row of rows){
   const response=await fetch('https://api.github.com/repos/ansqhd5774-Choi/zgmini/git/blobs/'+row.blob,{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(10000)});
   assert.equal(response.status,200,row.file);
   const blob=await response.json();
   const bytes=Buffer.from(blob.content,'base64');
   assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),row.blob,row.file);
   const result=extractWorkflowEvidence(bytes.toString('utf8'),row.file);
   assert.ok(result.rows.length,row.file);
   for(const job of result.rows){assert.ok(job.eventSource,row.file);assert.ok(job.jobSource,row.file);}
 }
});
