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
    }
    assert.match(source, /permissions:\n  contents: read/);
    assert.match(source, /github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
    assert.match(source, /ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
    assert.match(source, /persist-credentials: false/);
    assert.match(source, /node --test/);
    assert.doesNotMatch(source, /self-hosted|DESKTOP-N62L0NG|github\.event\.repository\.private == true|GITHUB_TOKEN:|secrets\./);
  });
}
