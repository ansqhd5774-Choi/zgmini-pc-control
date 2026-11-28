import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const root = new URL('../.github/workflows/', import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), 'utf8');

test('Public Sidecar contract tests run on hosted Windows with no credentials or self-hosted runner', () => {
  const source = read('cnn-sidecar-b-public-source-ci.yml');
  assert.match(source, /github\.event\.repository\.private == false/);
  assert.match(source, /github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
  assert.match(source, /github\.event\.pull_request\.base\.ref == 'main'/);
  assert.match(source, /runs-on: windows-latest/);
  assert.match(source, /permissions:\r?\n  contents: read/);
  assert.match(source, /ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
  assert.match(source, /persist-credentials: false/);
  assert.ok(source.includes("'windows-file-adapter.mjs'"));
  assert.ok(source.includes('node --check "sidecar-b/$module"'));
  assert.match(source, /sidecar-b\/trusted-approval\.test\.mjs/);
  assert.match(source, /sidecar-b\/public-v3-independent-owner-b-once\.test\.mjs/);
  assert.doesNotMatch(source, /self-hosted|GITHUB_TOKEN:|secrets\./);
  assert.doesNotMatch(source, /windows-file-adapter\.test\.mjs/);
});

test('the physical adapter test remains explicit-label, owner-only and isolated-host gated', () => {
  const source = read('cnn-sidecar-b-source-ci.yml');
  assert.match(source, /types: \[labeled\]/);
  assert.match(source, /github\.event\.repository\.private == false/);
  assert.match(source, /github\.event\.pull_request\.head\.repo\.full_name == github\.repository/);
  assert.match(source, /github\.event\.pull_request\.user\.login == 'ansqhd5774-Choi'/);
  assert.match(source, /github\.event\.label\.name == 'cnn-sidecar-b-isolated-source'/);
  assert.match(source, /runs-on: \[self-hosted, Windows, X64, zgmini-handoff-ci-isolated\]/);
  assert.match(source, /COMPUTERNAME.*DESKTOP-N62L0NG/);
  assert.match(source, /windows-file-adapter\.test\.mjs/);
  assert.doesNotMatch(source, /sidecar-b\/\*\.test\.mjs/);
});
