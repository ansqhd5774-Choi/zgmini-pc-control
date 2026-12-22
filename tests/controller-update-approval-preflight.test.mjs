import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { verifyApprovalManifest } from '../tools/controller-update-approval-preflight.mjs';

const sha256 = (text) => createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');

const INSTALLED_SHA = '1'.repeat(40);
const TARGET_SHA = '2'.repeat(40);
const MAIN_SHA = '3'.repeat(40);
const OTHER_SHA = '4'.repeat(40);

function makeRepoFixture({
  parents = [TARGET_SHA, INSTALLED_SHA],
  diffPaths = ['controller/operations.mjs'],
  targetFiles = {
    'controller/entry.mjs': "import { run } from './operations.mjs';\nexport { run };\n",
    'controller/operations.mjs': "import { check } from './helper.mjs';\nexport function run(){ return check(); }\n",
    'controller/helper.mjs': 'export function check(){ return true; }\n',
    'controller/a.mjs': 'export const a = 1;\n',
    'controller/b.mjs': 'export const b = 2;\n',
    'config/operations.json': '{"operations":{}}\n',
  },
  allowFileHashes,
  manifestPath = `approvals/controller-updates/${TARGET_SHA}.json`,
  manifestOverrides = {},
  approvalRef = `https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/${MAIN_SHA}`,
  pinOverride,
  readPullRequest = null,
  readPinAtRef = null,
} = {}) {
  const files = targetFiles;
  const opBytes = Buffer.from(files['controller/operations.mjs'] ?? '', 'utf8');
  const allowFiles = allowFileHashes ?? [
    { path: 'controller/operations.mjs', sha256: sha256(files['controller/operations.mjs'] ?? '') },
  ];

  const manifest = {
    schema: 'ZGMINI_PC_UPDATE_V1',
    installedSha: INSTALLED_SHA,
    targetSha: TARGET_SHA,
    allowFiles,
    approval: { grade: 'B', scope: 'PC_CONTROL_HEAVY_READONLY_UPDATE', ref: approvalRef },
    controllerOnlyInstall: true,
    selectiveSource: {
      schema: 'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',
      branch: 'codex/test-overlay',
      mainSha: MAIN_SHA,
      customPaths: ['controller/operations.mjs'],
    },
    ...manifestOverrides,
  };
  const pinPath = `approvals/controller-selective-targets/${TARGET_SHA}.json`;
  const defaultPin = {
    schema: 'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',
    installedSha: manifest.installedSha,
    targetSha: manifest.targetSha,
    sourceMainSha: manifest.selectiveSource?.mainSha ?? MAIN_SHA,
    targetBranch: manifest.selectiveSource?.branch ?? 'codex/test-overlay',
    customPaths: manifest.selectiveSource?.customPaths ?? ['controller/operations.mjs'],
    allowFiles: manifest.allowFiles,
    approvalRef: manifest.approval?.ref ?? approvalRef,
  };
  const readRepoFile = (rel) => {
    if (rel !== pinPath) throw new Error(`Missing repo file ${rel}`);
    if (pinOverride === null) throw new Error('ENOENT');
    return JSON.stringify(pinOverride ?? defaultPin);
  };

  const git = (args, opts = {}) => {
    const cmd = args[0];
    if (cmd === 'cat-file' && args[1] === '-t') {
      return 'commit\n';
    }
    if (cmd === 'merge-base' && args[1] === '--is-ancestor') {
      return '';
    }
    if (cmd === 'rev-list' && args[1] === '--parents') {
      return `${parents.join(' ')}\n`;
    }
    if (cmd === 'diff' && args[1] === '--name-only') {
      return `${diffPaths.join('\n')}\n`;
    }
    if (cmd === 'ls-tree') {
      return `${Object.keys(files).join('\n')}\n`;
    }
    if (cmd === 'show') {
      const spec = args[1];
      const prefix = `${TARGET_SHA}:`;
      if (!spec.startsWith(prefix)) throw new Error(`Unknown commit in spec ${spec}`);
      const rel = spec.slice(prefix.length);
      if (!(rel in files)) throw new Error(`Missing file ${rel}`);
      return opts.encoding === null ? Buffer.from(files[rel], 'utf8') : files[rel];
    }
    throw new Error(`Unexpected git args: ${args.join(' ')}`);
  };

  const gitBuffer = (args) => git(args, { encoding: null });
  return { manifestPath, manifest, git, gitBuffer, readRepoFile, readPullRequest, readPinAtRef, opBytes };
}

test('valid selective overlay approval manifest passes with complete ESM import closure', () => {
  const fx = makeRepoFixture();
  const res = verifyApprovalManifest(fx);
  assert.equal(res.status, 'PASS');
  assert.equal(res.targetSha, TARGET_SHA);
  assert.equal(res.installedSha, INSTALLED_SHA);
  assert.equal(res.checkedFiles, 1);
  assert.equal(res.checkedModules, 3);
});

test('broken selective overlay with missing transitive import fails with CONTROLLER_IMPORT_MISSING details', () => {
  const fx = makeRepoFixture({
    targetFiles: {
      'controller/entry.mjs': "import { run } from './operations.mjs';\nexport { run };\n",
      'controller/operations.mjs': "import { missingFn } from './missing-module.mjs';\nexport const run = missingFn;\n",
      'controller/a.mjs': 'export const a = 1;\n',
      'controller/b.mjs': 'export const b = 2;\n',
      'config/operations.json': '{"operations":{}}\n',
    },
  });

  assert.throws(
    () => verifyApprovalManifest(fx),
    (err) => {
      assert.equal(err.code, 'CONTROLLER_IMPORT_MISSING');
      assert.deepEqual(err.missingImports, [
        {
          from: 'controller/operations.mjs',
          specifier: './missing-module.mjs',
          resolved: 'controller/missing-module.mjs',
        },
      ]);
      return true;
    }
  );
});

test('wrong parent commit fails with SELECTIVE_TARGET_PARENT_MISMATCH', () => {
  const fx = makeRepoFixture({
    parents: [TARGET_SHA, OTHER_SHA],
  });

  assert.throws(() => verifyApprovalManifest(fx), { code: 'SELECTIVE_TARGET_PARENT_MISMATCH' });
});

test('hash mismatch in allowFiles fails with APPROVAL_MANIFEST_HASH_MISMATCH', () => {
  const fx = makeRepoFixture({
    allowFileHashes: [{ path: 'controller/operations.mjs', sha256: '0'.repeat(64) }],
  });

  assert.throws(() => verifyApprovalManifest(fx), {
    code: 'APPROVAL_MANIFEST_HASH_MISMATCH',
    filePath: 'controller/operations.mjs',
  });
});

test('filename vs targetSha mismatch fails with APPROVAL_FILENAME_MISMATCH', () => {
  const fx = makeRepoFixture({
    manifestPath: `approvals/controller-updates/${OTHER_SHA}.json`,
  });

  assert.throws(() => verifyApprovalManifest(fx), { code: 'APPROVAL_FILENAME_MISMATCH' });
});

test('allowFiles exceeding 32 fails with PUBLIC_TREE_EFFECT_FILES_LIMIT_EXCEEDED', () => {
  const allowFileHashes = Array.from({ length: 33 }, (_, i) => ({
    path: `controller/m${i}.mjs`,
    sha256: 'a'.repeat(64),
  }));
  const fx = makeRepoFixture({ allowFileHashes });

  assert.throws(() => verifyApprovalManifest(fx), {
    code: 'PUBLIC_TREE_EFFECT_FILES_LIMIT_EXCEEDED',
    allowFileCount: 33,
    maxAllowFiles: 32,
  });
});

test('selective manifest missing controller-selective-targets pin fails with SELECTIVE_PIN_MISSING_IN_PR', () => {
  const fx = makeRepoFixture({ pinOverride: null });
  assert.throws(() => verifyApprovalManifest(fx), { code: 'SELECTIVE_PIN_MISSING_IN_PR' });
});

test('selective manifest whose approval.ref PR lacks the pin file fails with SELECTIVE_PIN_NOT_IN_APPROVAL_PR (#8327)', () => {
  const fx = makeRepoFixture({
    approvalRef: 'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/8324',
    readPullRequest: () => ({ merged: true, merge_commit_sha: OTHER_SHA }),
    readPinAtRef: () => { throw new Error('path does not exist'); },
  });
  assert.throws(() => verifyApprovalManifest(fx), { code: 'SELECTIVE_PIN_NOT_IN_APPROVAL_PR' });
});

test('selective manifest with mismatched approval.ref commit fails with SELECTIVE_APPROVAL_COMMIT_MISMATCH', () => {
  const fx = makeRepoFixture({
    approvalRef: `https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/${OTHER_SHA}`,
  });
  assert.throws(() => verifyApprovalManifest(fx), { code: 'SELECTIVE_APPROVAL_COMMIT_MISMATCH' });
});
