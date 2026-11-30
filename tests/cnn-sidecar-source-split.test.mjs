import {historicalWorkflowUrl} from './helpers/historical-workflow-url.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = name => fs.readFileSync(
  historicalWorkflowUrl(name), 'utf8'
).replaceAll(String.fromCharCode(13), '');

test('Public Sidecar source tests run on hosted Windows with exact Owner identity and no credentials', () => {
  const source = read('cnn-sidecar-b-public-source-ci.yml');
  for (const required of [
    "github.repository == 'ansqhd5774-Choi/zgmini-pc-control'",
    "github.event.repository.full_name == 'ansqhd5774-Choi/zgmini-pc-control'",
    'github.event.repository.private == false',
    'github.event.repository.id == 1442936296',
    'github.event.repository.owner.id == 327938088',
    "github.event.pull_request.base.ref == 'main'",
    'github.event.pull_request.head.repo.full_name == github.repository',
    'github.event.pull_request.head.repo.id == 1442936296',
    "github.event.pull_request.user.login == 'ansqhd5774-Choi'",
    'github.event.pull_request.user.id == 327938088',
    "github.actor == 'ansqhd5774-Choi'",
    'runs-on: windows-latest',
    'permissions:\n  contents: read',
    'ref: ${{ github.event.pull_request.head.sha }}',
    'persist-credentials: false',
    "'windows-file-adapter.mjs'",
    'sidecar-b/public-v3-independent-owner-b-once.test.mjs',
    'sidecar-b/public-v3-independent-preimage-readonly.test.mjs',
    'tests/cnn-sidecar-source-split.test.mjs'
  ]) assert.ok(source.includes(required), required);
  for (const forbidden of [
    'self-hosted', 'GITHUB_TOKEN:', 'secrets.',
    'windows-file-adapter.test.mjs', 'sidecar-b/*.test.mjs'
  ]) assert.equal(source.includes(forbidden), false, forbidden);
});

test('physical file-adapter test stays on the old private isolated lane only', () => {
  const source = read('cnn-sidecar-b-source-ci.yml');
  assert.match(source, /github\.event\.repository\.private == true/);
  assert.match(source, /runs-on: \[self-hosted, Windows, X64, zgmini-handoff-ci-isolated\]/);
  assert.match(source, /COMPUTERNAME.*DESKTOP-N62L0NG/);
  assert.match(source, /node --test sidecar-b\/\*\.test\.mjs/);

  const once = read('cnn-sidecar-b-once.yml');
  assert.match(once, /github\.event\.repository\.private == true/);
  assert.match(once, /github\.actor == 'ansqhd5774-Choi'/);
  assert.match(once, /github\.event\.issue\.title == 'cnn-sidecar-onefile-b-install'/);
  assert.match(once, /runs-on: \[self-hosted, Windows, X64, zgmini-pc-control\]/);
  assert.doesNotMatch(once, /^  schedule:/m);
});
