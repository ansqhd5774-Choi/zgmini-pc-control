import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(new URL('../.github/workflows/' + name, import.meta.url), 'utf8');

for (const name of [
  'controller-d05-source-readonly-tests.yml',
  'core092-writer-b-source-ci.yml'
]) {
  test(name + ' runs source-only checks on GitHub-hosted Windows with read-only checkout', () => {
    const source = read(name);
    assert.match(source, /runs-on: windows-latest/);
    if (name === 'controller-d05-source-readonly-tests.yml') {
      assert.ok(source.includes("'controller/fixed-readonly-bytes.mjs'"));
      assert.ok(source.includes("'controller/preimage-manifest-contract.mjs'"));
      assert.ok(source.includes('tests/w05-five-key-controller-readonly.test.mjs'));
    }
    assert.match(source, /permissions:\n  contents: read/);
    assert.match(source, /github\.event\.repository\.id == 1442936296/);
    assert.match(source, /github\.event\.repository\.owner\.id == 327938088/);
    assert.match(source, /github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
    assert.match(source, /github\.event\.pull_request\.head\.repo\.id == 1442936296/);
    assert.match(source, /github\.event\.pull_request\.user\.id == 327938088/);
    assert.match(source, /github\.actor == 'ansqhd5774-Choi'/);
    assert.match(source, /github\.event\.repository\.private == false/);
    assert.ok(source.includes("github.event.repository.full_name == 'ansqhd5774-Choi/zgmini-pc-control'"));
    assert.ok(source.includes("github.event.pull_request.base.ref == 'main'"));
    assert.ok(source.includes("github.event.pull_request.user.login == 'ansqhd5774-Choi'"));
    assert.match(source, /ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
    assert.match(source, /persist-credentials: false/);
    assert.match(source, /node --test/);
    for (const forbidden of ['self-hosted','DESKTOP-N62L0NG','isolated_host',
      'github.event.repository.private == true','GITHUB_TOKEN:','secrets.'])
      assert.equal(source.includes(forbidden), false, forbidden);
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
 assert.equal(workflow.includes('self-hosted'),false);
 assert.equal(workflow.includes('secrets.'),false);
 assert.equal(workflow.includes('contents: write'),false);
});
