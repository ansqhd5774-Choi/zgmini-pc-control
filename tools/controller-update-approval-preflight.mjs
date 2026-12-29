import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  controllerImportScanRoots,
  controllerModuleSpecifiers,
  deployableControllerTreePaths,
  manifestFingerprint,
  parseExecutionSourceReference,
  prepareControllerUpdateRequest,
  validateControllerImportClosure,
  validateControllerOnlyInstallDelta,
  validateControllerSelectivePin,
} from './maintenance-contract.mjs';

const SHA1_RE = /^[0-9a-f]{40}$/;
const SHA256_RE = /^[0-9a-f]{64}$/;
const PURPOSE_SCOPE_MAP = Object.freeze({
  'fear-greed-archive-status': 'FEAR_GREED_ARCHIVE_READONLY',
  'employment-r6-readonly-adapter': 'EMPLOYMENT_R6_READONLY_RUNNER',
  'pc-controller-safety-fix': 'PC_CONTROL_CONTROLLER_UPDATE',
  'pc-controller-maintenance': 'PC_CONTROL_CONTROLLER_UPDATE',
  'pc-controller-heavy-readonly': 'PC_CONTROL_HEAVY_READONLY_UPDATE',
  'pc-controller-moderate-readonly': 'PC_CONTROL_MODERATE_READONLY_UPDATE',
});

function buildManifestContractDiagnostic(code, manifest) {
  switch (code) {
    case 'UPDATE_PURPOSE_NOT_ALLOWED': {
      const actualPurpose = manifest?.purpose ?? null;
      const allowedPurposes = Object.keys(PURPOSE_SCOPE_MAP);
      return {
        message: `Manifest purpose "${actualPurpose}" is not allowed (allowed: ${allowedPurposes.join(', ')})`,
        details: { actualPurpose, allowedPurposes },
      };
    }
    case 'UPDATE_EXECUTION_SPEC_INVALID': {
      const purpose = manifest?.purpose ?? null;
      const expectedScope = PURPOSE_SCOPE_MAP[purpose] ?? null;
      const actualScope = manifest?.approval?.scope ?? null;
      const actualGrade = manifest?.approval?.grade ?? null;
      const approvalRefValid = Boolean(parseExecutionSourceReference(manifest?.approval?.ref));
      return {
        message: `Manifest execution spec invalid for purpose="${purpose}": expected grade="B", scope="${expectedScope}", valid approval.ref; got grade="${actualGrade}", scope="${actualScope}", approvalRefValid=${approvalRefValid}`,
        details: { purpose, expectedGrade: 'B', actualGrade, expectedScope, actualScope, approvalRefValid },
      };
    }
    case 'UPDATE_TARGET_CHECKS_NOT_VERIFIED': {
      let expectedManifestSha256 = null;
      try {
        expectedManifestSha256 = manifestFingerprint(manifest?.allowFiles).sha256;
      } catch {
        expectedManifestSha256 = null;
      }
      const details = {
        expectedStatus: 'PASS',
        actualStatus: manifest?.checks?.status ?? null,
        expectedTargetSha: manifest?.targetSha ?? null,
        actualTargetSha: manifest?.checks?.targetSha ?? null,
        expectedManifestSha256,
        actualManifestSha256: manifest?.checks?.manifestSha256 ?? null,
      };
      return {
        message: `Manifest checks mismatch: expected status="PASS", targetSha="${details.expectedTargetSha}", manifestSha256="${details.expectedManifestSha256}"; got status="${details.actualStatus}", targetSha="${details.actualTargetSha}", manifestSha256="${details.actualManifestSha256}"`,
        details,
      };
    }
    case 'UPDATE_ROLLBACK_NOT_VERIFIED': {
      const details = {
        expectedStrategy: 'VERSIONED_SNAPSHOT',
        actualStrategy: manifest?.backup?.strategy ?? null,
        expectedRollbackKind: 'RESTORE_INSTALLED_SHA',
        actualRollbackKind: manifest?.backup?.rollback?.kind ?? null,
        expectedRollbackSha: manifest?.installedSha ?? null,
        actualRollbackSha: manifest?.backup?.rollback?.sha ?? null,
      };
      return {
        message: `Manifest rollback mismatch: expected strategy="VERSIONED_SNAPSHOT", kind="RESTORE_INSTALLED_SHA", sha="${details.expectedRollbackSha}"; got strategy="${details.actualStrategy}", kind="${details.actualRollbackKind}", sha="${details.actualRollbackSha}"`,
        details,
      };
    }
    case 'UPDATE_POST_OPERATION_NOT_ALLOWED': {
      const actualPostOperation = manifest?.postOperation ?? null;
      return {
        message: `Manifest postOperation "${actualPostOperation}" is not allowed`,
        details: { actualPostOperation },
      };
    }
    default:
      return { message: code, details: null };
  }
}

function fail(code, message, extra = {}) {
  return Object.assign(new Error(message || code), { code, ...extra });
}

function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function normalizeGitLines(raw) {
  return String(raw ?? '')
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
}

/**
 * Collect exact missing relative ESM imports reachable from `roots` inside `deployedPaths`.
 */
export function collectMissingControllerImports(deployedPaths, roots, readSource) {
  const files = new Set(deployedPaths);
  const pending = roots.filter((p) => p.startsWith('controller/') && p.endsWith('.mjs'));
  const seen = new Set();
  const missingImports = [];

  while (pending.length) {
    const current = pending.pop();
    if (seen.has(current)) continue;
    seen.add(current);
    if (!files.has(current)) {
      missingImports.push({ from: '<root>', specifier: current, resolved: current });
      continue;
    }
    const source = readSource(current);
    for (const specifier of controllerModuleSpecifiers(source)) {
      if (!specifier.startsWith('.')) continue;
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(current), specifier));
      if (!resolved.startsWith('controller/') || !files.has(resolved)) {
        missingImports.push({ from: current, specifier, resolved });
        continue;
      }
      if (resolved.endsWith('.mjs') && !seen.has(resolved)) {
        pending.push(resolved);
      }
    }
  }
  return missingImports;
}

/**
 * Verify an approval manifest before merge against ancestry, install delta, file hashes,
 * and transitive Controller ESM import closure.
 */
export function verifyApprovalManifest({
  manifestPath,
  manifest,
  git,
  gitBuffer,
  readRepoFile = (rel) => fs.readFileSync(rel, 'utf8'),
  readPullRequest = null,
  readPinAtRef = null,
  mainRef = 'refs/remotes/origin/main',
}) {
  if (!manifest || typeof manifest !== 'object' || manifest.schema !== 'ZGMINI_PC_UPDATE_V1') {
    throw fail('APPROVAL_MANIFEST_INVALID', 'Manifest schema must be ZGMINI_PC_UPDATE_V1');
  }
  if (!SHA1_RE.test(manifest.installedSha ?? '') || !SHA1_RE.test(manifest.targetSha ?? '')) {
    throw fail('APPROVAL_MANIFEST_INVALID', 'installedSha and targetSha must be 40-hex commits');
  }
  if (!Array.isArray(manifest.allowFiles) || manifest.allowFiles.length === 0) {
    throw fail('APPROVAL_MANIFEST_INVALID', 'allowFiles must be a non-empty array');
  }
  if (manifest.allowFiles.length > 32) {
    throw fail(
      'PUBLIC_TREE_EFFECT_FILES_LIMIT_EXCEEDED',
      `allowFiles count (${manifest.allowFiles.length}) exceeds Public A pinned maximum of 32`,
      { allowFileCount: manifest.allowFiles.length, maxAllowFiles: 32 }
    );
  }
  for (const item of manifest.allowFiles) {
    if (typeof item?.path !== 'string' || !SHA256_RE.test(item?.sha256 ?? '')) {
      throw fail('APPROVAL_MANIFEST_INVALID', 'Every allowFiles entry must have path and sha256');
    }
  }

  const expectedFilename = `${manifest.targetSha}.json`;
  if (path.posix.basename(String(manifestPath).replace(/\\/g, '/')) !== expectedFilename) {
    throw fail(
      'APPROVAL_FILENAME_MISMATCH',
      `Manifest filename must match ${expectedFilename}`,
      { expectedFilename }
    );
  }

  try {
    prepareControllerUpdateRequest(Buffer.from(JSON.stringify(manifest), 'utf8'), {
      installedSha: manifest.installedSha,
    });
  } catch (err) {
    const code = err?.code || err?.message || 'APPROVAL_MANIFEST_CONTRACT_INVALID';
    const diag = buildManifestContractDiagnostic(code, manifest);
    throw fail(code, diag.message, diag.details ? { details: diag.details } : {});
  }

  const readBytes = gitBuffer || ((args) => git(args, { encoding: null }));

  for (const [label, sha] of [['installedSha', manifest.installedSha], ['targetSha', manifest.targetSha]]) {
    let objType = '';
    try {
      objType = String(git(['cat-file', '-t', sha])).trim();
    } catch {
      objType = '';
    }
    if (objType !== 'commit') {
      throw fail(
        'APPROVAL_TARGET_COMMIT_UNAVAILABLE',
        `${label} commit ${sha} is not present in git objects`,
        { label, sha }
      );
    }
  }

  const selective = manifest.selectiveSource;
  if (selective) {
    if (!SHA1_RE.test(selective.mainSha ?? '')) {
      throw fail('SELECTIVE_SOURCE_NOT_ON_MAIN', 'selectiveSource.mainSha must be a 40-hex commit');
    }
    try {
      const mb = String(git(['merge-base', '--is-ancestor', selective.mainSha, mainRef])).trim();
      if (mb !== '') throw new Error('not ancestor');
    } catch {
      throw fail(
        'SELECTIVE_SOURCE_NOT_ON_MAIN',
        `selectiveSource.mainSha ${selective.mainSha} is not an ancestor of ${mainRef}`
      );
    }
    const parents = String(git(['rev-list', '--parents', '-n', '1', manifest.targetSha]))
      .trim()
      .split(/\s+/);
    if (parents.length !== 2 || parents[1] !== manifest.installedSha) {
      throw fail(
        'SELECTIVE_TARGET_PARENT_MISMATCH',
        `Selective targetSha ${manifest.targetSha} parent must equal installedSha ${manifest.installedSha}`,
        { actualParents: parents.slice(1), installedSha: manifest.installedSha }
      );
    }
    const pinPath = `approvals/controller-selective-targets/${manifest.targetSha}.json`;
    let pinRaw;
    try {
      pinRaw = readRepoFile(pinPath);
    } catch {
      throw fail(
        'SELECTIVE_PIN_MISSING_IN_PR',
        `Missing selective pin file: ${pinPath}`
      );
    }
    let pin;
    try {
      pin = JSON.parse(String(pinRaw));
    } catch {
      throw fail('SELECTIVE_PIN_JSON_INVALID', `Invalid JSON in ${pinPath}`);
    }
    validateControllerSelectivePin(manifest, pin);
    const ref = parseExecutionSourceReference(manifest.approval?.ref);
    if (!ref) {
      throw fail('EXECUTION_SOURCE_REFERENCE_INVALID', 'manifest.approval.ref must be a valid zgmini-pc-control PR or commit URL');
    }
    if (ref.kind === 'commit') {
      if (ref.sha !== selective.mainSha) {
        throw fail(
          'SELECTIVE_APPROVAL_COMMIT_MISMATCH',
          `Selective approval.ref commit ${ref.sha} must equal selectiveSource.mainSha ${selective.mainSha}`
        );
      }
    } else if (ref.kind === 'pull_request' && typeof readPullRequest === 'function') {
      const pr = readPullRequest(ref.number);
      if (pr?.merged === true && SHA1_RE.test(pr?.merge_commit_sha ?? '')) {
        const readAt = readPinAtRef ?? ((revision, rel) => JSON.parse(String(git(['show', `${revision}:${rel}`]))));
        let prPin;
        try {
          prPin = readAt(pr.merge_commit_sha, pinPath);
        } catch {
          throw fail(
            'SELECTIVE_PIN_NOT_IN_APPROVAL_PR',
            `approval.ref PR #${ref.number} (${pr.merge_commit_sha}) does not contain ${pinPath}`
          );
        }
        validateControllerSelectivePin(manifest, prPin);
      }
    }
  } else {
    try {
      const mb = String(git(['merge-base', '--is-ancestor', manifest.targetSha, mainRef])).trim();
      if (mb !== '') throw new Error('not ancestor');
    } catch {
      throw fail(
        'TARGET_NOT_ON_MAIN',
        `targetSha ${manifest.targetSha} is not an ancestor of ${mainRef}`
      );
    }
  }

  try {
    const desc = String(git(['merge-base', '--is-ancestor', manifest.installedSha, manifest.targetSha])).trim();
    if (desc !== '') throw new Error('not descendant');
  } catch {
    throw fail(
      'TARGET_NOT_DESCENDANT',
      `targetSha ${manifest.targetSha} is not a descendant of installedSha ${manifest.installedSha}`
    );
  }

  const diffPaths = normalizeGitLines(git(['diff', '--name-only', manifest.installedSha, manifest.targetSha, '--']));
  // Match the installed Receiver: selective mode permits no extra source/test paths.
  if (selective) {
    const declared = manifest.allowFiles.map(item => item.path).sort();
    if (JSON.stringify([...diffPaths].sort()) !== JSON.stringify(declared)) {
      throw fail('SELECTIVE_NONSCOPED_DIFF', 'Selective target changes must exactly match allowFiles',
        { declaredPaths: declared, actualPaths: [...diffPaths].sort() });
    }
  }
  if (manifest.controllerOnlyInstall === true) {
    validateControllerOnlyInstallDelta(diffPaths, manifest.allowFiles);
  }

  for (const item of manifest.allowFiles) {
    let rawBytes;
    try {
      rawBytes = readBytes(['show', `${manifest.targetSha}:${item.path}`]);
    } catch {
      throw fail('APPROVAL_MANIFEST_HASH_MISMATCH', `Missing file in targetSha: ${item.path}`, {
        filePath: item.path,
        expectedSha: item.sha256,
        actualSha: null,
      });
    }
    const actualSha = sha256Hex(rawBytes);
    if (actualSha !== item.sha256) {
      throw fail('APPROVAL_MANIFEST_HASH_MISMATCH', `SHA-256 mismatch for ${item.path}`, {
        filePath: item.path,
        expectedSha: item.sha256,
        actualSha,
      });
    }
  }

  const treePaths = normalizeGitLines(git(['ls-tree', '-r', '--name-only', manifest.targetSha, 'controller', 'config']));
  const deployedPaths = deployableControllerTreePaths(treePaths);
  const roots = controllerImportScanRoots(manifest.allowFiles.map((f) => f.path));
  const readTargetSource = (relPath) => String(git(['show', `${manifest.targetSha}:${relPath}`]));

  let closure;
  try {
    closure = validateControllerImportClosure(deployedPaths, roots, readTargetSource);
  } catch (err) {
    if (err?.code === 'CONTROLLER_IMPORT_MISSING') {
      const missingImports = collectMissingControllerImports(deployedPaths, roots, readTargetSource);
      throw fail('CONTROLLER_IMPORT_MISSING', 'Target Controller tree has unresolved relative imports', {
        missingImports,
      });
    }
    throw err;
  }

  return {
    status: 'PASS',
    targetSha: manifest.targetSha,
    installedSha: manifest.installedSha,
    checkedFiles: manifest.allowFiles.length,
    checkedModules: closure.checkedModules,
  };
}

function createRepoGit(repoRoot) {
  return {
    git: (args, opts = {}) =>
      execFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024, ...opts }),
    gitBuffer: (args) =>
      execFileSync('git', ['-C', repoRoot, ...args], { encoding: null, maxBuffer: 50 * 1024 * 1024 }),
  };
}

function ensureCommitFetched(repoRoot, git, sha, branch) {
  if (!SHA1_RE.test(sha ?? '')) return;
  try {
    if (String(git(['cat-file', '-t', sha])).trim() === 'commit') return;
  } catch {}
  if (typeof branch === 'string' && /^[A-Za-z0-9._\/-]+$/.test(branch)) {
    try {
      execFileSync('git', ['-C', repoRoot, 'fetch', '--no-tags', 'origin', branch], { stdio: 'ignore' });
      return;
    } catch {}
  }
  try {
    execFileSync('git', ['-C', repoRoot, 'fetch', '--no-tags', 'origin', sha], { stdio: 'ignore' });
  } catch {}
}

function runCli(argv) {
  const repoRoot = process.cwd();
  const { git, gitBuffer } = createRepoGit(repoRoot);
  const paths = [];

  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--changed') {
      const baseRef = argv[i + 1];
      if (!baseRef) {
        console.error('Missing base ref after --changed');
        process.exit(1);
      }
      i++;
      const changed = normalizeGitLines(
        git(['diff', '--name-only', '--diff-filter=AM', `${baseRef}...HEAD`, '--', 'approvals/controller-updates/'])
      ).filter((p) => p.endsWith('.json'));
      paths.push(...changed);
    } else {
      paths.push(argv[i]);
    }
  }

  if (paths.length === 0) {
    console.log(JSON.stringify({ status: 'SKIP', reason: 'NO_APPROVAL_MANIFESTS_TO_CHECK', results: [] }, null, 2));
    return;
  }

  let hasFailure = false;
  const results = [];

  for (const relPath of paths) {
    try {
      const absPath = path.resolve(repoRoot, relPath);
      const manifest = JSON.parse(fs.readFileSync(absPath, 'utf8'));
      ensureCommitFetched(repoRoot, git, manifest?.installedSha);
      ensureCommitFetched(repoRoot, git, manifest?.targetSha, manifest?.selectiveSource?.branch);
      if (manifest?.selectiveSource?.mainSha) {
        ensureCommitFetched(repoRoot, git, manifest.selectiveSource.mainSha);
      }
      let currentPrNumber = null;
      try {
        if (process.env.GITHUB_EVENT_PATH && fs.existsSync(process.env.GITHUB_EVENT_PATH)) {
          const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
          if (Number.isSafeInteger(ev?.pull_request?.number)) currentPrNumber = ev.pull_request.number;
        }
      } catch {}
      const readPullRequest = (number) => {
        if (number === currentPrNumber) return null;
        try {
          const raw = execFileSync('gh', ['api', `repos/ansqhd5774-Choi/zgmini-pc-control/pulls/${number}`], {
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
            timeout: 10000,
          });
          return JSON.parse(raw);
        } catch {
          return null;
        }
      };
      const res = verifyApprovalManifest({
        manifestPath: relPath,
        manifest,
        git,
        gitBuffer,
        readRepoFile: (rel) => fs.readFileSync(path.resolve(repoRoot, rel), 'utf8'),
        readPullRequest,
        readPinAtRef: (revision, rel) => {
          ensureCommitFetched(repoRoot, git, revision);
          return JSON.parse(String(git(['show', `${revision}:${rel}`])));
        },
      });
      results.push({ manifestPath: relPath, ...res });
    } catch (err) {
      hasFailure = true;
      results.push({
        manifestPath: relPath,
        status: 'FAIL',
        code: err?.code || 'PREFLIGHT_ERROR',
        message: err?.message || String(err),
        ...(err?.missingImports ? { missingImports: err.missingImports } : {}),
        ...(err?.filePath ? { filePath: err.filePath, expectedSha: err.expectedSha, actualSha: err.actualSha } : {}),
        ...(err?.actualParents ? { actualParents: err.actualParents, installedSha: err.installedSha } : {}),
        ...(err?.details ? { details: err.details } : {}),
      });
    }
  }

  console.log(JSON.stringify({ status: hasFailure ? 'FAIL' : 'PASS', results }, null, 2));
  if (hasFailure) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  runCli(process.argv.slice(2));
}
