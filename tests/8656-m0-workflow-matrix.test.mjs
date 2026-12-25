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
