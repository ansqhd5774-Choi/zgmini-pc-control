import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(
  new URL('../.github/workflows/' + name, import.meta.url), 'utf8'
);

for (const name of [
  'controller-d05-source-readonly-tests.yml',
  'core092-writer-b-source-ci.yml',
  'pc-host-inventory-public-source-ci.yml',
  'pc-process-inventory-public-source-ci.yml'
]) {
  test(name + ' runs only on exact Owner-approved hosted Windows source CI', () => {
    const source = read(name);
    const required = [
      'runs-on: windows-latest',
      'permissions:',
      '  contents: read',
      "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
      "github.event.repository.full_name == 'ansqhd5774-Choi/zgmini-pc-control'",
      'github.event.repository.private == false',
      'github.event.repository.id == 1442936296',
      'github.event.repository.owner.id == 327938088',
      'github.event.pull_request.head.repo.full_name == github.repository',
      'github.event.pull_request.head.repo.id == 1442936296',
      "github.event.pull_request.base.ref == 'main'",
      "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
      'github.event.pull_request.user.id == 327938088',
      "github.actor == 'ansqhd5774-Choi'",
      'ref: ${{ github.event.pull_request.head.sha }}',
      'persist-credentials: false',
      'node --test'
    ];
    for (const value of required) assert.ok(source.includes(value), value);
    for (const value of [
      'self-hosted', 'DESKTOP-N62L0NG', 'isolated_host',
      'github.event.repository.private == true', 'GITHUB_TOKEN:', 'secrets.'
    ]) assert.equal(source.includes(value), false, value);
    if (name === 'controller-d05-source-readonly-tests.yml') {
      for (const value of [
        "'controller/fixed-readonly-bytes.mjs'",
        "'controller/preimage-manifest-contract.mjs'",
        'tests/w05-five-key-controller-readonly.test.mjs'
      ]) assert.ok(source.includes(value), value);
    }
  });
}

test('migration audit itself is read-only, Owner-gated and hosted',()=>{
 const workflow=read('public-source-ci-windows-migration-tests.yml');
 for(const required of [
  "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
  'github.event.repository.id == 1442936296',
  'github.event.repository.owner.id == 327938088',
  "github.actor == 'ansqhd5774-Choi'",
  'runs-on: ubuntu-24.04',
  'contents: read',
  'persist-credentials: false'
 ]) assert.ok(workflow.includes(required),required);
 for(const forbidden of ['self-hosted','secrets.','contents: write'])
  assert.equal(workflow.includes(forbidden),false,forbidden);
});
