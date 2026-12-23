import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const REPO = 'ansqhd5774-Choi/zgmini-pc-control';
const ZGMINI_REPO = 'ansqhd5774-Choi/zgmini';
const ISSUE_NUMBER = 8074;
const START_MARKER = '<!-- shared-ops-snapshot:start -->';
const END_MARKER = '<!-- shared-ops-snapshot:end -->';
const GH_EXE = 'C:\\Program Files\\GitHub CLI\\gh.exe';
const PC_CONTROL_ROOT = 'E:\\ZGmini\\automation\\pc-control';
const PC_WATCHDOG_ROOT = 'E:\\ZGmini\\automation\\pc-watchdog';
const PC_MAINT_ROOT = 'E:\\ZGmini\\automation\\pc-maintenance';
const PC_WRITER_ROOT = 'E:\\ZGmini\\data\\pc-writer';
const CORE_RELEASES_ROOT = 'E:\\ZGmini\\projects\\core-releases';
const SELF_INSTALLED_PATH = 'E:\\ZGmini\\automation\\shared-ops-8074\\shared-ops-pc-local-publisher.mjs';

const PROTECTED_TASKS = [
  'ZGMINI-PC-Local-Core',
  'ZGMINI-PC-Local-Korea',
  'ZGMINI-PC-CNN-Minute',
  'ZGMINI-PC-Configured-Themes',
  'ZGMINI-PC-US-Breadth-R1',
];

function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function getFileMtimeIso(filePath) {
  try {
    return fs.statSync(filePath).mtime.toISOString();
  } catch {
    return null;
  }
}

function normalizeIsoTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function normalizeGitSha(value) {
  return typeof value === 'string' && /^[a-f0-9]{40}$/.test(value) ? value : null;
}

export function buildWatchdogRuntimeMetadata({
  watchdogInstall = null,
  watchdogStatus = null,
  watchdogRecoveryStatus = null,
  watchdogStartedAt = null,
  controllerHostUpdatedAt = null,
} = {}) {
  const installedSha = normalizeGitSha(watchdogInstall?.approvedTargetSourceSha);
  const upgradedAt = normalizeIsoTimestamp(watchdogInstall?.upgradedAt);
  const recoveryLaneSha =
    normalizeGitSha(watchdogRecoveryStatus?.sourceSha) ??
    normalizeGitSha(watchdogInstall?.recoveryLane?.sourceSha);
  const pinnedControllerSha = normalizeGitSha(
    watchdogInstall?.externalRuntimeManifestPins?.controller?.sourceSha,
  );
  const pid = Number.isInteger(watchdogStatus?.pid) && watchdogStatus.pid > 0 ? watchdogStatus.pid : null;
  const state =
    typeof watchdogStatus?.state === 'string' && watchdogStatus.state.trim()
      ? watchdogStatus.state.trim()
      : null;
  const startedAt = normalizeIsoTimestamp(watchdogStartedAt);
  const normalizedHostUpdatedAt = normalizeIsoTimestamp(controllerHostUpdatedAt);
  const predatesControllerInstall =
    startedAt && normalizedHostUpdatedAt
      ? Date.parse(startedAt) < Date.parse(normalizedHostUpdatedAt)
      : null;

  return {
    installedSha,
    upgradedAt,
    recoveryLaneSha,
    pinnedControllerSha,
    pid,
    state,
    startedAt,
    controllerHostUpdatedAt: normalizedHostUpdatedAt,
    predatesControllerInstall,
  };
}

function sanitizeIssuePairs(list) {
  if (!Array.isArray(list)) return [];
  const SAFE_KEY = /^[A-Za-z0-9_.-]{1,64}$/;
  const out = [];
  for (const entry of list) {
    if (out.length >= 12) break;
    const id = typeof entry?.id === 'string' && SAFE_KEY.test(entry.id) ? entry.id : null;
    const reason = typeof entry?.reason === 'string' && SAFE_KEY.test(entry.reason) ? entry.reason : null;
    if (id && reason) out.push({ id, reason });
  }
  return out;
}

export function buildCorePublicationSummary({ coreCompleted = null, writerLastRun = null } = {}) {
  const lastCompletedAt = normalizeIsoTimestamp(coreCompleted?.at);
  const collectionStatus =
    typeof coreCompleted?.collectionStatus === 'string' && coreCompleted.collectionStatus.trim()
      ? coreCompleted.collectionStatus.trim()
      : null;
  const publicationExit = Number.isInteger(coreCompleted?.publicationExit)
    ? coreCompleted.publicationExit
    : null;
  const marketStatus =
    typeof writerLastRun?.market?.status === 'string' && writerLastRun.market.status.trim()
      ? writerLastRun.market.status.trim()
      : null;
  const marketValidationIssues = sanitizeIssuePairs(writerLastRun?.marketValidation?.issues);
  const marketFailures = sanitizeIssuePairs(writerLastRun?.failures);

  return {
    lastCompletedAt,
    collectionStatus,
    publicationExit,
    marketStatus,
    marketValidationIssues,
    marketFailures,
  };
}

function ghApiJson(endpoint) {
  try {
    const out = execFileSync(GH_EXE, ['api', '-X', 'GET', endpoint], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 15000,
    });
    return { ok: true, data: JSON.parse(out) };
  } catch {
    return { ok: false, data: null };
  }
}

function ghApiPatchIssueBody(body) {
  const tmpFile = path.join(os.tmpdir(), `shared-ops-8074-${Date.now()}-${process.pid}.json`);
  try {
    fs.writeFileSync(tmpFile, JSON.stringify({ body }), 'utf8');
    execFileSync(GH_EXE, ['api', '-X', 'PATCH', `repos/${REPO}/issues/${ISSUE_NUMBER}`, '--input', tmpFile], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 20000,
    });
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

function runPsJson(script) {
  try {
    const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 30000,
    }).trim();
    if (!out) return null;
    return JSON.parse(out);
  } catch {
    return null;
  }
}

function readCompare(repo, baseSha, headSha) {
  if (!baseSha || !headSha) {
    return { status: 'UNAVAILABLE', comparable: false, aheadBy: null, changedFileCount: null, changedFiles: [] };
  }
  if (baseSha === headSha) {
    return { status: 'identical', comparable: true, aheadBy: 0, changedFileCount: 0, changedFiles: [] };
  }
  const res = ghApiJson(`repos/${repo}/compare/${baseSha}...${headSha}`);
  if (!res.ok || !res.data) {
    return { status: 'OVERLAY_RELEASE', comparable: false, aheadBy: null, changedFileCount: null, changedFiles: [] };
  }
  const files = Array.isArray(res.data.files) ? res.data.files : [];
  return {
    status: String(res.data.status || 'unknown'),
    comparable: true,
    aheadBy: Number.isInteger(res.data.ahead_by) ? res.data.ahead_by : null,
    changedFileCount: files.length,
    changedFiles: files.slice(0, 15).map((f) => f.filename),
  };
}

function readBlobMeta(repo, filePath, ref) {
  const res = ghApiJson(`repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(ref)}`);
  if (!res.ok || !res.data?.sha) return { repository: repo, path: filePath, revision: ref, blobSha: null };
  return { repository: repo, path: filePath, revision: ref, blobSha: res.data.sha };
}

function listLockFiles(dirs) {
  const locks = [];
  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        if (/lock/i.test(name)) {
          const full = path.join(dir, name);
          try {
            if (fs.statSync(full).isFile()) locks.push({ dir, name });
          } catch {}
        }
      }
    } catch {}
  }
  return locks;
}

function getPreviousCoreSha(currentSha) {
  try {
    if (!fs.existsSync(CORE_RELEASES_ROOT)) return null;
    const dirs = fs.readdirSync(CORE_RELEASES_ROOT)
      .filter((name) => /^[a-f0-9]{40}$/.test(name) && name !== currentSha)
      .map((name) => {
        try {
          const st = fs.statSync(path.join(CORE_RELEASES_ROOT, name));
          return st.isDirectory() ? { name, mtimeMs: st.mtimeMs } : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    return dirs[0]?.name ?? null;
  } catch {
    return null;
  }
}

function getLatestMaintenanceReceipt(currentControllerSha) {
  const reqDir = path.join(PC_MAINT_ROOT, 'requests');
  try {
    if (!fs.existsSync(reqDir)) return { latest: null, previousControllerSha: null };
    const entries = fs.readdirSync(reqDir)
      .filter((n) => n.endsWith('.json'))
      .map((n) => {
        const full = path.join(reqDir, n);
        try {
          const st = fs.statSync(full);
          return { full, name: n, mtimeMs: st.mtimeMs };
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => b.mtimeMs - a.mtimeMs)
      .slice(0, 12);

    let latest = null;
    let previousControllerSha = null;
    for (const e of entries) {
      const j = readJsonSafe(e.full);
      if (!j) continue;
      if (!latest && j.status === 'SUCCEEDED') {
        latest = {
          requestId: j.requestId ?? null,
          status: j.status,
          code: j.result?.code ?? null,
          installedSha: j.result?.actualControllerSha ?? j.targetControllerSha ?? null,
          completedAt: j.completedAt ?? null,
        };
      }
      const cand = j.result?.actualControllerSha ?? j.targetControllerSha ?? null;
      if (!previousControllerSha && cand && /^[a-f0-9]{40}$/.test(cand) && cand !== currentControllerSha) {
        previousControllerSha = cand;
      }
      if (latest && previousControllerSha) break;
    }
    return { latest, previousControllerSha };
  } catch {
    return { latest: null, previousControllerSha: null };
  }
}

function checkControllerIntegrity(hostJson) {
  const filesObj = hostJson?.controllerFiles;
  if (!filesObj || typeof filesObj !== 'object') {
    return { key: 'controller', state: 'UNKNOWN', checked: 0, matched: 0, mismatched: 0 };
  }
  const entries = Object.entries(filesObj);
  let checked = 0;
  let matched = 0;
  let mismatched = 0;
  for (const [rel, expectedSha] of entries) {
    if (typeof expectedSha !== 'string' || !/^[a-f0-9]{64}$/.test(expectedSha)) continue;
    checked++;
    const full = path.join(PC_CONTROL_ROOT, rel);
    try {
      const actual = sha256Hex(fs.readFileSync(full));
      if (actual === expectedSha) matched++;
      else mismatched++;
    } catch {
      mismatched++;
    }
  }
  return {
    key: 'controller',
    state: checked > 0 && mismatched === 0 ? 'VERIFIED' : 'MISMATCH',
    checked,
    matched,
    mismatched,
  };
}

function getLatestPostcheckFromGithub() {
  const sRes = ghApiJson(`search/issues?q=repo:${REPO}+is:issue+postcheck+in:title&sort=updated&order=desc&per_page=5`);
  let pcIssue = sRes.ok && Array.isArray(sRes.data?.items)
    ? sRes.data.items.find((x) => !x.pull_request && /postcheck/i.test(String(x.title || '')))
    : null;
  if (!pcIssue) {
    const res = ghApiJson(`repos/${REPO}/issues?state=all&per_page=50&sort=updated&direction=desc`);
    if (!res.ok || !Array.isArray(res.data)) return null;
    pcIssue = res.data.find((x) => !x.pull_request && /postcheck/i.test(String(x.title || '')));
  }
  if (!pcIssue) return null;
  const commentsRes = ghApiJson(`repos/${REPO}/issues/${pcIssue.number}/comments?per_page=5`);
  if (!commentsRes.ok || !Array.isArray(commentsRes.data)) return null;
  const passComment = commentsRes.data.find((c) => /\*\*PASS/.test(String(c.body || '')));
  if (!passComment) {
    return { issue: pcIssue.number, title: pcIssue.title, status: 'PENDING' };
  }
  const codeMatch = String(passComment.body).match(/\*\*PASS\s*[—-]\s*([A-Z0-9_]+)\*\*/);
  return {
    issue: pcIssue.number,
    status: 'PASS',
    code: codeMatch ? codeMatch[1] : 'PASS',
    observedAt: passComment.created_at ?? null,
  };
}

function getGhVersion() {
  try {
    const out = execFileSync(GH_EXE, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 });
    return out.split(/\r?\n/)[0]?.trim() || null;
  } catch {
    return null;
  }
}

async function getApiConnectionHealth() {
  try {
    const r = await fetch('https://zgmini.kr/api/api-connection-health', { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return { status: `HTTP_${r.status}`, healthy: false };
    const j = await r.json();
    const raw = JSON.stringify(j);
    return {
      status: j?.status ?? 'unknown',
      healthy: j?.status === 'healthy',
      alpacaPresent: /alpaca/i.test(raw),
    };
  } catch {
    return { status: 'UNAVAILABLE', healthy: false, alpacaPresent: null };
  }
}

async function checkLocalPort(port) {
  try {
    const url = port === 11434 ? 'http://127.0.0.1:11434/api/tags' : `http://127.0.0.1:${port}/health`;
    const r = await fetch(url, { signal: AbortSignal.timeout(2500) });
    return r.ok;
  } catch {
    return false;
  }
}

export function computeContentHash(items) {
  // Exclude item #2 (최종 갱신 시각) and item #3 timestamp so unchanged state never triggers a PATCH.
  const stable = items
    .filter((item) => item.id !== 2)
    .map(({ id, title, status, value }) => ({ id, title, status, value }));
  return sha256Hex(JSON.stringify(stable));
}

export function renderSharedOpsSnapshot(items, observedAt) {
  const validCount = items.filter((i) => i.status === 'VALID').length;
  const staleCount = items.filter((i) => i.status === 'STALE').length;
  const unknownCount = items.filter((i) => i.status === 'UNKNOWN').length;
  const overallStatus = validCount === items.length ? 'VALID' : 'PARTIAL';
  const hash = computeContentHash(items);

  const lines = [
    START_MARKER,
    `<!-- shared-ops-meta:${hash}:${observedAt} -->`,
    `**상태: ${overallStatus}** (VALID ${validCount} / STALE ${staleCount} / UNKNOWN ${unknownCount} · 단일 게시자: 운영 PC 읽기 전용)`,
    '',
  ];
  for (const item of items) {
    const valText = JSON.stringify(item.value);
    if (item.status === 'UNKNOWN') {
      lines.push(`${item.id}. ${item.title} — UNKNOWN`);
    } else {
      lines.push(`${item.id}. ${item.title} — ${item.status} — ${valText} — 출처 "${item.source}" — 관측 ${observedAt}`);
    }
  }
  lines.push(END_MARKER);
  return {
    hash,
    overallStatus,
    validCount,
    staleCount,
    unknownCount,
    block: lines.join('\n'),
  };
}

export function replaceManagedBlock(existingBody, renderedBlock) {
  const body = String(existingBody || '');
  const sIdx = body.indexOf(START_MARKER);
  const eIdx = body.indexOf(END_MARKER);
  if (sIdx !== -1 && eIdx !== -1 && eIdx > sIdx) {
    const prefix = body.slice(0, sIdx);
    const suffix = body.slice(eIdx + END_MARKER.length);
    return `${prefix}${renderedBlock}${suffix}`;
  }
  const trimmed = body.trimEnd();
  return `${trimmed}\n\n${renderedBlock}\n`;
}

export function extractMetaHash(existingBody) {
  const m = String(existingBody || '').match(/<!-- shared-ops-meta:([a-f0-9]{64}):([^>]+) -->/);
  return m ? m[1] : null;
}

export async function collectSharedOpsItems({ observedAt = new Date().toISOString() } = {}) {
  const hostJsonPath = path.join(PC_CONTROL_ROOT, 'host.json');
  const hostJson = readJsonSafe(hostJsonPath);
  const controllerHostUpdatedAt = getFileMtimeIso(hostJsonPath);
  const writerCfg = readJsonSafe(path.join(PC_WRITER_ROOT, 'config.json'));
  const coreCompleted = readJsonSafe(path.join(PC_WRITER_ROOT, 'local-core-completed-last-run.json'));
  const writerLastRun = readJsonSafe(path.join(PC_WRITER_ROOT, 'local-writer-last-run.json'));
  const corePubSummary = buildCorePublicationSummary({ coreCompleted, writerLastRun });
  const receiverStatus = readJsonSafe(path.join(PC_MAINT_ROOT, 'RECEIVER_STATUS.json'));
  const supervisorStatus = readJsonSafe(path.join(PC_CONTROL_ROOT, 'SUPERVISOR_STATUS.json'));
  const watchdogInstall = readJsonSafe(path.join(PC_WATCHDOG_ROOT, 'INSTALL.json'));
  const watchdogStatus = readJsonSafe(path.join(PC_WATCHDOG_ROOT, 'STATUS.json'));
  const watchdogRecoveryStatus = readJsonSafe(path.join(PC_WATCHDOG_ROOT, 'INDEPENDENT_RECOVERY_STATUS.json'));
  const watchdogPid = Number.isInteger(watchdogStatus?.pid) && watchdogStatus.pid > 0 ? watchdogStatus.pid : 0;
  const opsCfg = readJsonSafe(path.join(PC_CONTROL_ROOT, 'config', 'operations.json'));

  const zgMainRes = ghApiJson(`repos/${ZGMINI_REPO}/git/ref/heads/main`);
  const pcMainRes = ghApiJson(`repos/${REPO}/git/ref/heads/main`);
  const zgMainSha = zgMainRes.ok ? zgMainRes.data?.object?.sha ?? null : null;
  const pcMainSha = pcMainRes.ok ? pcMainRes.data?.object?.sha ?? null : null;

  const controllerSha = hostJson?.controllerSourceSha ?? null;
  const coreSha = writerCfg?.coreRelease?.source ?? null;
  const legacySourceSha = writerCfg?.source ?? null;

  const previousCoreSha = getPreviousCoreSha(coreSha);
  const { latest: latestMaint, previousControllerSha } = getLatestMaintenanceReceipt(controllerSha);
  const latestPostcheck = getLatestPostcheckFromGithub();

  const controllerCompare = readCompare(REPO, controllerSha, pcMainSha);
  const coreCompare = readCompare(ZGMINI_REPO, coreSha, zgMainSha);

  const psInfo = runPsJson(`
    $allTasks = @(Get-ScheduledTask -TaskName 'ZGMINI-PC-*' -ErrorAction SilentlyContinue)
    $taskMap = @{}
    foreach ($tk in $allTasks) { $taskMap[$tk.TaskName] = [string]$tk.State }
    $tasks = @(${PROTECTED_TASKS.map((t) => `'${t}'`).join(',')}) | ForEach-Object {
      $st = $taskMap[$_]
      [ordered]@{ name = $_; present = [bool]$st; enabled = ($st -and $st -ne 'Disabled') }
    }
    $procs = Get-CimInstance Win32_Process -Filter "Name='node.exe' OR Name='powershell.exe' OR Name='Runner.Listener.exe'" -ErrorAction SilentlyContinue
    $runners = @($procs | Where-Object { $_.Name -eq 'Runner.Listener.exe' }).Count
    $activeInstalls = @($procs | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'pc-controller-update|writer-b-source|install-once' }).Count
    $activeRecoveries = @($procs | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match 'controller-recovery|restore-controller' }).Count
    $wdPid = ${watchdogPid}
    $wdProc = if ($wdPid -gt 0) { $procs | Where-Object { $_.ProcessId -eq $wdPid } | Select-Object -First 1 } else { $null }
    $wdStartedAt = if ($wdProc -and $wdProc.CreationDate) { $wdProc.CreationDate.ToUniversalTime().ToString('o') } else { $null }
    [ordered]@{
      tasks = $tasks
      runnerListeners = $runners
      activeInstalls = $activeInstalls
      activeRecoveries = $activeRecoveries
      watchdogStartedAt = $wdStartedAt
    } | ConvertTo-Json -Compress -Depth 4
  `);
  const freeRamGB = Math.round((os.freemem() / (1024 ** 3)));
  const totalRamGB = Math.round((os.totalmem() / (1024 ** 3)) * 10) / 10;

  const controllerIntegrity = checkControllerIntegrity(hostJson);
  const coreReleaseExists = Boolean(coreSha && fs.existsSync(path.join(CORE_RELEASES_ROOT, coreSha)));
  const locks = listLockFiles([
    PC_CONTROL_ROOT,
    path.join(PC_CONTROL_ROOT, 'leases'),
    PC_MAINT_ROOT,
    PC_WRITER_ROOT,
  ]);
  const apiHealth = await getApiConnectionHealth();
  const [ollamaUp, routerUp] = await Promise.all([checkLocalPort(11434), checkLocalPort(4141)]);
  const ghVersion = getGhVersion();

  const skillIdxRes = ghApiJson(`repos/${REPO}/contents/skills/SKILL_INDEX.json?ref=${encodeURIComponent(pcMainSha || 'main')}`);
  let skillCount = null;
  let skillBlobSha = null;
  if (skillIdxRes.ok && skillIdxRes.data?.sha) {
    skillBlobSha = skillIdxRes.data.sha;
    try {
      const parsed = JSON.parse(Buffer.from(skillIdxRes.data.content, 'base64').toString('utf8'));
      skillCount = Array.isArray(parsed.skills) ? parsed.skills.length : null;
    } catch {}
  }

  const opsBlob = pcMainSha ? readBlobMeta(REPO, 'config/operations.json', pcMainSha) : null;
  const agentsBlob = pcMainSha ? readBlobMeta(REPO, 'AGENTS.md', pcMainSha) : null;
  const policyBlob = pcMainSha ? readBlobMeta(REPO, 'docs/PC_AUTOMATION_STANDARD.md', pcMainSha) : null;
  const runbookBlob = pcMainSha ? readBlobMeta(REPO, 'docs/operations/controller-operation-runbook.md', pcMainSha) : null;
  const opCount = opsCfg?.operations ? Object.keys(opsCfg.operations).length : null;

  const controllerMatch = Boolean(controllerSha && pcMainSha && controllerSha === pcMainSha);
  const coreMatch = Boolean(coreSha && zgMainSha && coreSha === zgMainSha);
  const receiverListening = receiverStatus?.status === 'LISTENING';
  const taskList = Array.isArray(psInfo?.tasks) ? psInfo.tasks : [];
  const watchdogMeta = buildWatchdogRuntimeMetadata({
    watchdogInstall,
    watchdogStatus,
    watchdogRecoveryStatus,
    watchdogStartedAt: psInfo?.watchdogStartedAt ?? null,
    controllerHostUpdatedAt,
  });

  const items = [
    {
      id: 1,
      title: '저장소 목록 및 접근 경로',
      status: 'VALID',
      source: 'pc-local-publisher',
      value: [
        { repository: ZGMINI_REPO, url: `https://github.com/${ZGMINI_REPO}` },
        { repository: REPO, url: `https://github.com/${REPO}` },
      ],
    },
    {
      id: 2,
      title: '최종 갱신 시각',
      status: 'VALID',
      source: 'pc-local-publisher',
      value: observedAt,
    },
    {
      id: 3,
      title: '정보 최신성 및 유효 상태',
      status: 'VALID',
      source: 'pc-local-publisher',
      value: 'VALID',
    },
    {
      id: 4,
      title: '저장소별 최종 Main SHA',
      status: zgMainSha && pcMainSha ? 'VALID' : 'UNKNOWN',
      source: 'github-api',
      value: { [ZGMINI_REPO]: zgMainSha, [REPO]: pcMainSha },
    },
    {
      id: 5,
      title: '최종 운영 Controller SHA',
      status: controllerSha ? 'VALID' : 'UNKNOWN',
      source: 'pc:host.json',
      value: { repository: REPO, installedSha: controllerSha, scope: 'INSTALLED' },
    },
    {
      id: 6,
      title: 'Writer A 인증 실행 소스 SHA',
      status: legacySourceSha && controllerSha ? 'VALID' : 'UNKNOWN',
      source: 'pc:config.json+host.json',
      value: { legacyConfigSource: legacySourceSha, controllerSourceSha: controllerSha },
    },
    {
      id: 7,
      title: 'Writer B 인증 실행 소스 SHA',
      status: writerCfg?.coreRelease?.requestId && receiverStatus ? 'VALID' : 'UNKNOWN',
      source: 'pc:config.json+RECEIVER_STATUS.json',
      value: {
        requestId: writerCfg?.coreRelease?.requestId ?? null,
        manifestSha256: writerCfg?.coreRelease?.manifestSha256 ?? null,
        receiverStatus: receiverStatus?.status ?? null,
      },
    },
    {
      id: 8,
      title: '최종 운영 Core SHA',
      status: coreSha ? 'VALID' : 'UNKNOWN',
      source: 'pc:config.json+local-core-completed-last-run.json+local-writer-last-run.json',
      value: {
        repository: ZGMINI_REPO,
        coreReleaseSha: coreSha,
        lastCompletedCheckoutSha: coreCompleted?.coreCheckoutSourceSha ?? null,
        lastCompletedStatus: coreCompleted?.status ?? null,
        lastCompletedAt: corePubSummary.lastCompletedAt,
        collectionStatus: corePubSummary.collectionStatus,
        publicationExit: corePubSummary.publicationExit,
        marketStatus: corePubSummary.marketStatus,
        marketValidationIssues: corePubSummary.marketValidationIssues,
        marketFailures: corePubSummary.marketFailures,
      },
    },
    {
      id: 9,
      title: 'Controller·Core 이전 운영 설치 SHA',
      status: previousCoreSha || previousControllerSha ? 'VALID' : 'UNKNOWN',
      source: 'pc:core-releases+maintenance-requests',
      value: { previousControllerSha, previousCoreSha },
    },
    {
      id: 10,
      title: 'Main과 운영 설치 SHA 일치 여부',
      status: controllerSha && coreSha && pcMainSha && zgMainSha ? 'VALID' : 'UNKNOWN',
      source: 'compare:github+pc',
      value: { controllerMatchesMain: controllerMatch, coreMatchesMain: coreMatch },
    },
    {
      id: 11,
      title: 'Main과 운영 설치 SHA의 커밋 계보',
      status: controllerSha && coreSha ? 'VALID' : 'UNKNOWN',
      source: 'github-compare',
      value: { controller: controllerCompare.status, core: coreCompare.status },
    },
    {
      id: 12,
      title: '운영 미반영 커밋 수',
      status: controllerSha && coreSha ? 'VALID' : 'UNKNOWN',
      source: 'github-compare',
      value: {
        controllerAheadBy: controllerCompare.comparable ? controllerCompare.aheadBy : 'OVERLAY_RELEASE_N_A',
        coreAheadBy: coreCompare.comparable ? coreCompare.aheadBy : 'OVERLAY_RELEASE_N_A',
      },
    },
    {
      id: 13,
      title: '운영 미반영 변경 파일 목록',
      status: controllerSha && coreSha ? 'VALID' : 'UNKNOWN',
      source: 'github-compare',
      value: {
        controllerChangedFileCount: controllerCompare.changedFileCount,
        controllerSampleFiles: controllerCompare.changedFiles,
        coreChangedFileCount: coreCompare.changedFileCount,
        coreSampleFiles: coreCompare.changedFiles,
      },
    },
    {
      id: 14,
      title: '운영 구성요소별 버전 차이',
      status: controllerSha && coreSha ? 'VALID' : 'UNKNOWN',
      source: 'compare:github+pc+watchdog',
      value: {
        Controller: { main: pcMainSha, installed: controllerSha, status: controllerCompare.status },
        Core: { main: zgMainSha, installed: coreSha, status: coreCompare.status },
        Watchdog: {
          installed: watchdogMeta.installedSha,
          upgradedAt: watchdogMeta.upgradedAt,
          recoveryLaneSha: watchdogMeta.recoveryLaneSha,
          pinnedControllerSha: watchdogMeta.pinnedControllerSha,
        },
      },
    },
    {
      id: 15,
      title: '최신 공통 운영 설치 검증 결과',
      status: latestMaint ? 'VALID' : 'UNKNOWN',
      source: 'pc:maintenance-requests',
      value: latestMaint,
    },
    {
      id: 16,
      title: '최신 공통 운영 사후검증 결과',
      status: latestPostcheck ? 'VALID' : 'UNKNOWN',
      source: 'github-issues',
      value: latestPostcheck,
    },
    {
      id: 17,
      title: '공통 보호 대상 및 보호 상태',
      status: taskList.length === PROTECTED_TASKS.length ? 'VALID' : 'UNKNOWN',
      source: 'pc:scheduled-tasks',
      value: taskList,
    },
    {
      id: 18,
      title: '공통 운영 구성요소 무결성',
      status: controllerIntegrity.state !== 'UNKNOWN' ? 'VALID' : 'UNKNOWN',
      source: 'pc:sha256-verify',
      value: {
        controller: controllerIntegrity,
        coreReleaseDirPresent: coreReleaseExists,
        receiverStatusPresent: Boolean(receiverStatus),
      },
    },
    {
      id: 19,
      title: '공통 운영 구성요소 호환성',
      status: ghVersion ? 'VALID' : 'UNKNOWN',
      source: 'pc:runtime-check',
      value: {
        nodeVersion: process.version,
        ghCli: ghVersion,
        hostSchema: hostJson?.schema ?? null,
        receiverListening,
        supervisorActive: Boolean(supervisorStatus),
        watchdogPid: watchdogMeta.pid,
        watchdogState: watchdogMeta.state,
        watchdogStartedAt: watchdogMeta.startedAt,
        controllerHostUpdatedAt: watchdogMeta.controllerHostUpdatedAt,
        watchdogPredatesControllerInstall: watchdogMeta.predatesControllerInstall,
      },
    },
    {
      id: 20,
      title: '진행 중인 공통 설치',
      status: psInfo ? 'VALID' : 'UNKNOWN',
      source: 'pc:processes',
      value: { activeInstallProcessCount: psInfo?.activeInstalls ?? 0 },
    },
    {
      id: 21,
      title: '진행 중인 공통 복구',
      status: psInfo ? 'VALID' : 'UNKNOWN',
      source: 'pc:processes',
      value: { activeRecoveryProcessCount: psInfo?.activeRecoveries ?? 0 },
    },
    {
      id: 22,
      title: '공통 설치 및 자원 잠금 상태',
      status: 'VALID',
      source: 'pc:locks',
      value: { lockCount: locks.length, locks: locks.map((l) => l.name) },
    },
    {
      id: 23,
      title: '공통 시스템 장애',
      status: 'VALID',
      source: 'live-api+pc',
      value: { apiConnectionHealth: apiHealth.status, alpacaPresent: apiHealth.alpacaPresent, receiverStatus: receiverStatus?.status ?? 'UNKNOWN' },
    },
    {
      id: 24,
      title: '공통 운영 제한 사항',
      status: opsCfg ? 'VALID' : 'UNKNOWN',
      source: 'pc:config/operations.json',
      value: {
        mutationsEnabled: Boolean(opsCfg?.mutationsEnabled),
        maxHeavyJobs: opsCfg?.maxHeavyJobs ?? null,
        minimumFreeMiBForHeavy: opsCfg?.minimumFreeMiBForHeavy ?? null,
        sharedOpsSinglePublisher: 'PC_LOCAL_TASK_ZGMINI-Shared-Ops-8074',
      },
    },
    {
      id: 25,
      title: '공통 실행 환경 가용 상태',
      status: psInfo ? 'VALID' : 'UNKNOWN',
      source: 'pc:os+ports',
      value: {
        freeRamBucketGB: freeRamGB,
        totalRamGB,
        ollamaUp,
        aiRouterUp: routerUp,
        runnerListeners: psInfo?.runnerListeners ?? null,
      },
    },
    {
      id: 26,
      title: '최신 공통 작업 지침 버전 및 경로',
      status: agentsBlob?.blobSha ? 'VALID' : 'UNKNOWN',
      source: 'github-api',
      value: agentsBlob,
    },
    {
      id: 27,
      title: '최신 공통 운영 정책 버전 및 경로',
      status: policyBlob?.blobSha ? 'VALID' : 'UNKNOWN',
      source: 'github-api',
      value: policyBlob,
    },
    {
      id: 28,
      title: '현재 사용 가능한 공식 Operation',
      status: opsBlob?.blobSha ? 'VALID' : 'UNKNOWN',
      source: 'github-api+pc',
      value: { ...opsBlob, operationCount: opCount },
    },
    {
      id: 29,
      title: '현재 사용 가능한 공통 스킬',
      status: skillBlobSha ? 'VALID' : 'UNKNOWN',
      source: 'github-api',
      value: { repository: REPO, path: 'skills/SKILL_INDEX.json', revision: pcMainSha, blobSha: skillBlobSha, skillCount },
    },
    {
      id: 30,
      title: '공식 실행 및 결과 회수 경로',
      status: runbookBlob?.blobSha ? 'VALID' : 'UNKNOWN',
      source: 'github-api',
      value: runbookBlob,
    },
    {
      id: 31,
      title: '공통 운영 원장 및 검증 증거 경로',
      status: 'VALID',
      source: 'pc-local-publisher',
      value: {
        ledgerRoot: `https://github.com/${REPO}/tree/main/results`,
        singlePublisherPath: SELF_INSTALLED_PATH,
        scheduledTask: 'ZGMINI-Shared-Ops-8074',
      },
    },
  ];

  // Update item #3 accurately if any item is not VALID.
  const allValid = items.every((i) => i.status === 'VALID');
  items[2].value = allValid ? 'VALID' : 'PARTIAL';
  return items;
}

export async function runLocalPublish({ dryRun = false } = {}) {
  const observedAt = new Date().toISOString();
  const items = await collectSharedOpsItems({ observedAt });
  const rendered = renderSharedOpsSnapshot(items, observedAt);

  const issueRes = ghApiJson(`repos/${REPO}/issues/${ISSUE_NUMBER}`);
  if (!issueRes.ok || !issueRes.data?.body) {
    throw new Error('FAILED_TO_READ_ISSUE_8074');
  }
  const currentBody = issueRes.data.body;
  const previousHash = extractMetaHash(currentBody);
  if (previousHash === rendered.hash) {
    return {
      status: 'UNCHANGED',
      writes: 0,
      hash: rendered.hash,
      overallStatus: rendered.overallStatus,
      validCount: rendered.validCount,
      staleCount: rendered.staleCount,
      unknownCount: rendered.unknownCount,
    };
  }

  if (dryRun) {
    return {
      status: 'DRY_RUN_WOULD_PUBLISH',
      writes: 0,
      hash: rendered.hash,
      overallStatus: rendered.overallStatus,
      validCount: rendered.validCount,
      staleCount: rendered.staleCount,
      unknownCount: rendered.unknownCount,
    };
  }

  const nextBody = replaceManagedBlock(currentBody, rendered.block);
  ghApiPatchIssueBody(nextBody);

  const verifyRes = ghApiJson(`repos/${REPO}/issues/${ISSUE_NUMBER}`);
  const verifiedHash = verifyRes.ok ? extractMetaHash(verifyRes.data?.body) : null;
  if (verifiedHash !== rendered.hash) {
    throw new Error('READBACK_HASH_MISMATCH');
  }

  return {
    status: 'PUBLISHED',
    writes: 1,
    hash: rendered.hash,
    overallStatus: rendered.overallStatus,
    validCount: rendered.validCount,
    staleCount: rendered.staleCount,
    unknownCount: rendered.unknownCount,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const dryRun = process.argv.includes('--dry-run');
  runLocalPublish({ dryRun })
    .then((result) => {
      console.log(JSON.stringify(result));
    })
    .catch((err) => {
      console.error(JSON.stringify({ status: 'FAILED', error: String(err?.message || err) }));
      process.exitCode = 1;
    });
}
