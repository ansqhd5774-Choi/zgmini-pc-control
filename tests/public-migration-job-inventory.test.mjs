import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../.github/workflows/', import.meta.url);
const names = fs.readdirSync(root).filter(name => /\.ya?ml$/i.test(name)).sort();
const read = name => fs.readFileSync(new URL(name, root), 'utf8');

function parseJobBlocks(source, file) {
  const lines = source.split(/\r?\n/);
  const jobsIndex = lines.findIndex(line => /^jobs:\s*$/.test(line));
  if (jobsIndex < 0) return [];
  const jobs = [];
  let current = null;
  for (let i = jobsIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^\S/.test(line) && line.trim()) break;
    const match = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if (match) {
      if (current) jobs.push(current);
      current = { file, id: match[1], lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) jobs.push(current);
  return jobs.map(job => {
    const block = job.lines.join('\n');
    const privateTrueOccurrences = (block.match(/github\.event\.repository\.private\s*==\s*true/g) ?? []).length;
    const privateTrue = privateTrueOccurrences > 0;
    const publicFalse = /github\.event\.repository\.private\s*==\s*false/.test(block);
    const fixedRepo = /github\.event\.repository\.id\s*==\s*1442936296/.test(block);
    const fixedOwner = /github\.event\.repository\.owner\.id\s*==\s*327938088/.test(block);
    const actorId = /github\.(?:actor_id|event\.sender\.id|event\.issue\.user\.id)\s*==\s*327938088/.test(block);
    const runner = block.match(/^\s{4}runs-on:\s*(.+)$/m)?.[1]?.trim() ?? 'UNDECLARED';
    const steps = job.lines.filter(line => /^      - /.test(line)).length;
    const privacyClass = privateTrue && publicFalse
      ? 'private-plus-public-branch'
      : privateTrue ? 'private-guard-only'
      : publicFalse ? 'public-guard'
      : 'no-private-predicate';
    return {
      file: job.file,
      job: job.id,
      privacyClass,
      privateTrueOccurrences,
      fixedRepo,
      fixedOwner,
      actorId,
      runner,
      selfHosted: /self-hosted/i.test(runner),
      stepItems: steps
    };
  });
}

test('current Main migration baseline includes every workflow and every top-level Job', () => {
  const inventory = names.flatMap(name => parseJobBlocks(read(name), name));
  const privateRows = inventory.filter(row => row.privacyClass === 'private-guard-only' ||
    row.privacyClass === 'private-plus-public-branch');
  const privateFiles = new Set(privateRows.map(row => row.file));
  const rawPrivateMatches = names.reduce((sum, name) =>
    sum + (read(name).match(/github\.event\.repository\.private\s*==\s*true/g) ?? []).length, 0);
  const parsedPrivateMatches = inventory.reduce((sum, row) =>
    sum + row.privateTrueOccurrences, 0);
  const summary = {
    workflowFiles: names.length,
    topLevelJobs: inventory.length,
    filesWithPrivateTrue: privateFiles.size,
    privateTrueOccurrences: rawPrivateMatches,
    privateGuardJobs: privateRows.length,
    selfHostedJobs: inventory.filter(row => row.selfHosted).length,
    privateOnlySelfHostedJobs: privateRows.filter(row =>
      row.selfHosted && row.privacyClass === 'private-guard-only').length,
    mixedPrivatePublicOwnerJobs: inventory.filter(row =>
      row.privacyClass === 'private-plus-public-branch').length,
    publicGuardJobs: inventory.filter(row => row.privacyClass === 'public-guard').length,
    noPrivatePredicateJobs: inventory.filter(row =>
      row.privacyClass === 'no-private-predicate').length
  };
  console.log('PUBLIC_MIGRATION_JOB_INVENTORY=' + JSON.stringify({summary, inventory}));
  assert.equal(names.length, 79, 'PR-head workflow file count changed; review every addition deliberately');
  assert.equal(inventory.length, 98, 'PR-head top-level Job count changed; review every addition deliberately');
  assert.equal(privateFiles.size, 39, 'affected workflow count changed; review all affected files');
  assert.equal(rawPrivateMatches, 55, 'private predicate count changed; review all affected Jobs');
  assert.equal(parsedPrivateMatches, rawPrivateMatches,
    'a Private predicate exists outside a parsed top-level Job block');
  assert.equal(privateRows.length, 51,
    'affected Job count changed; review per-Job Private predicate duplication');
  assert.equal(privateRows.filter(row => row.privacyClass === 'private-guard-only').length, 17);
  assert.equal(privateRows.filter(row => row.privacyClass === 'private-plus-public-branch').length, 34);
  assert.ok(inventory.every(row => row.runner !== 'UNDECLARED'),
    'every Job must declare a runner');
});
