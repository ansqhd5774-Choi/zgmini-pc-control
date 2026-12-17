import fs from 'node:fs';import path from 'node:path';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'../../../results/failure-return-audit-20261217');
const scope=JSON.parse(fs.readFileSync(path.join(root,'scope.json')));
const lines=b=>b.toString('utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
for(const a of scope.artifacts){const f=path.resolve(root,a.file);assert.ok(f.startsWith(root+path.sep));const b=fs.readFileSync(f);assert.equal(b.length,a.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);}
const runs=lines(gunzipSync(fs.readFileSync(path.join(root,'run-inventory.jsonl.gz'))));
assert.equal(new Set(runs.map(r=>r.repo+':'+r.id+':'+r.attempt)).size,runs.length,'run/attempt inventory must be unique');
const cases=lines(fs.readFileSync(path.join(root,'cases.jsonl')));assert.equal(cases.length,scope.canonicalCases);assert.equal(new Set(cases.map(c=>c.caseId)).size,cases.length);
const logs=lines(fs.readFileSync(path.join(root,'run-log-audit.jsonl')));assert.equal(new Set(logs.map(r=>r.repo+':'+r.id+':'+r.attempt)).size,logs.length,'log records must be unique');
const known=new Set(logs.map(r=>r.repo+':'+r.id+':'+r.attempt));
for(const c of cases.filter(c=>c.kind==='ACTION_TERMINAL'))assert.ok(known.has(c.repo+':'+c.runId+':'+c.attempt),'every terminal case must have read/unavailable log status');
const issues=lines(gunzipSync(fs.readFileSync(path.join(root,'issue-pr-inventory.jsonl.gz'))));
for(const r of scope.repositories){assert.equal(issues.filter(i=>i.repo===r.repo&&!i.pr).length,r.issues);assert.equal(issues.filter(i=>i.repo===r.repo&&i.pr).length,r.prs);}
assert.equal(scope.operationalChanges,0);assert.equal(scope.operationalReplays,0);
console.log(JSON.stringify({status:'PASS',artifactHashes:scope.artifacts.length,runAttempts:runs.length,cases:cases.length,logs:logs.length,issuesAndPrs:issues.length}));
