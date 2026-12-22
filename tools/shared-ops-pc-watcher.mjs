import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runLocalPublish } from './shared-ops-pc-local-publisher.mjs';

const GH_EXE = 'C:\\Program Files\\GitHub CLI\\gh.exe';
const INSTALL_ROOT = 'E:\\ZGmini\\automation\\shared-ops-8074';
const PID_FILE = path.join(INSTALL_ROOT, 'watcher.pid');
const STATUS_FILE = path.join(INSTALL_ROOT, 'watcher-status.json');
const POLL_INTERVAL_MS = 20000;
const DEBOUNCE_MS = 4000;
const MIN_INTERVAL_MS = 5000;

const WATCH_REPOS = [
  'ansqhd5774-Choi/zgmini',
  'ansqhd5774-Choi/zgmini-pc-control',
];

const WATCH_TARGETS = [
  { key: 'pc-control', dir: 'E:\\ZGmini\\automation\\pc-control' },
  { key: 'pc-control-leases', dir: 'E:\\ZGmini\\automation\\pc-control\\leases' },
  { key: 'pc-control-config', dir: 'E:\\ZGmini\\automation\\pc-control\\config' },
  { key: 'pc-maintenance', dir: 'E:\\ZGmini\\automation\\pc-maintenance' },
  { key: 'pc-maintenance-requests', dir: 'E:\\ZGmini\\automation\\pc-maintenance\\requests' },
  { key: 'pc-writer', dir: 'E:\\ZGmini\\data\\pc-writer' },
];

export function isRelevantLocalEvent(dirKey, filename) {
  const raw = String(filename ?? '').trim();
  if (!raw) return false;
  const base = path.basename(raw);
  const lower = base.toLowerCase();
  const hasLock = /lock/i.test(base);

  switch (dirKey) {
    case 'pc-control':
      return lower === 'host.json' || hasLock;
    case 'pc-control-leases':
      return true;
    case 'pc-control-config':
      return lower === 'operations.json';
    case 'pc-maintenance':
      return hasLock;
    case 'pc-maintenance-requests':
      return lower.endsWith('.json');
    case 'pc-writer':
      if (lower === 'quota-ledger-reservation.lock') return false;
      return lower === 'config.json' || lower === 'local-core-completed-last-run.json' || hasLock;
    default:
      return false;
  }
}

export function evaluateGithubRefResponse({ status, etag, sha, prevState }) {
  const prev = prevState && typeof prevState === 'object'
    ? { etag: prevState.etag ?? null, sha: prevState.sha ?? null }
    : { etag: null, sha: null };

  if (status === 304) {
    return { changed: false, notModified: true, nextState: prev };
  }

  if (status === 200) {
    const nextSha = sha ?? prev.sha;
    const nextEtag = etag ?? prev.etag;
    const changed = Boolean(prev.sha && nextSha && prev.sha !== nextSha);
    return {
      changed,
      notModified: false,
      nextState: { etag: nextEtag, sha: nextSha },
    };
  }

  return { changed: false, notModified: false, nextState: prev };
}

export function createPublishScheduler({
  debounceMs = DEBOUNCE_MS,
  minIntervalMs = MIN_INTERVAL_MS,
  runPublish,
  onResult = () => {},
  onError = () => {},
}) {
  let timer = null;
  let inFlight = false;
  let pendingReason = null;
  let queuedFollowUp = false;

  const scheduleRun = (reason, delayMs) => {
    pendingReason = reason;
    if (inFlight) {
      queuedFollowUp = true;
      return;
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      timer = null;
      const runReason = pendingReason || reason;
      pendingReason = null;
      queuedFollowUp = false;
      inFlight = true;
      try {
        const result = await runPublish(runReason);
        onResult(result, runReason);
      } catch (err) {
        onError(err, runReason);
      } finally {
        inFlight = false;
        if (queuedFollowUp) {
          const nextReason = pendingReason || 'followup';
          queuedFollowUp = false;
          scheduleRun(nextReason, minIntervalMs);
        }
      }
    }, delayMs);
    if (typeof timer.unref === 'function') timer.unref();
  };

  return {
    trigger(reason) {
      scheduleRun(reason, debounceMs);
    },
    cancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      pendingReason = null;
      queuedFollowUp = false;
    },
  };
}

function writeFileAtomic(filePath, content) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

function readExistingPid() {
  try {
    if (!fs.existsSync(PID_FILE)) return null;
    const raw = fs.readFileSync(PID_FILE, 'utf8').trim();
    const pid = Number.parseInt(raw, 10);
    return Number.isInteger(pid) && pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

function isPidAlive(pid) {
  if (!pid || pid === process.pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function cleanupPidFile() {
  try {
    if (readExistingPid() === process.pid && fs.existsSync(PID_FILE)) {
      fs.unlinkSync(PID_FILE);
    }
  } catch {}
}

function readGhTokenInMemory() {
  try {
    const token = execFileSync(GH_EXE, ['auth', 'token'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
    return token || null;
  } catch {
    return null;
  }
}

export function evaluatePostInstallCoreTrigger({ prevCoreSha, nextCoreSha, lastTriggeredSha, taskState }) {
  const isSha = (s) => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
  if (!isSha(nextCoreSha)) return { shouldStart: false, reason: 'INVALID_NEXT_SHA' };
  if (!isSha(prevCoreSha)) return { shouldStart: false, reason: 'INITIAL_SEED' };
  if (prevCoreSha === nextCoreSha) return { shouldStart: false, reason: 'SHA_UNCHANGED' };
  if (nextCoreSha === lastTriggeredSha) return { shouldStart: false, reason: 'ALREADY_TRIGGERED' };
  if (taskState !== 'Ready') return { shouldStart: false, reason: 'TASK_NOT_READY' };
  return { shouldStart: true, reason: 'NEW_CORE_SHA_IDLE' };
}

export function evaluatePendingCoreTrigger({ pendingCoreSha, lastTriggeredSha, taskState }) {
  const isSha = (s) => typeof s === 'string' && /^[a-f0-9]{40}$/.test(s);
  if (!isSha(pendingCoreSha)) return { shouldStart: false, reason: 'NO_PENDING_SHA' };
  if (pendingCoreSha === lastTriggeredSha) return { shouldStart: false, reason: 'ALREADY_TRIGGERED' };
  if (taskState !== 'Ready') return { shouldStart: false, reason: 'TASK_NOT_READY' };
  return { shouldStart: true, reason: 'PENDING_CORE_SHA_IDLE' };
}

function readCoreReleaseSha() {
  try {
    const file = 'E:\\ZGmini\\data\\pc-writer\\config.json';
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    const sha = parsed?.coreRelease?.source;
    return typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha) ? sha : null;
  } catch {
    return null;
  }
}

function getCoreTaskState() {
  try {
    const out = execFileSync('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      "(Get-ScheduledTask -TaskName 'ZGMINI-PC-Local-Core' -ErrorAction SilentlyContinue).State.ToString()",
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 }).trim();
    return out || null;
  } catch {
    return null;
  }
}

function startCoreTaskOnce() {
  try {
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      "Start-ScheduledTask -TaskName 'ZGMINI-PC-Local-Core' -ErrorAction Stop",
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 10000 });
    return true;
  } catch {
    return false;
  }
}

function readReceiverStatus() {
  try {
    const file = 'E:\\ZGmini\\automation\\pc-maintenance\\RECEIVER_STATUS.json';
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    return typeof parsed?.status === 'string' ? parsed.status : null;
  } catch {
    return null;
  }
}

export async function startWatcher() {
  if (!fs.existsSync(INSTALL_ROOT)) {
    fs.mkdirSync(INSTALL_ROOT, { recursive: true });
  }

  const existingPid = readExistingPid();
  if (existingPid && isPidAlive(existingPid)) {
    console.log(JSON.stringify({ status: 'ALREADY_RUNNING', pid: existingPid }));
    return { status: 'ALREADY_RUNNING', pid: existingPid };
  }

  fs.writeFileSync(PID_FILE, `${process.pid}\n`, 'utf8');

  const state = {
    pid: process.pid,
    startedAt: new Date().toISOString(),
    lastPollAt: null,
    lastTriggerReason: null,
    lastRunAt: null,
    lastResult: null,
    etagChecks: 0,
    notModifiedCount: 0,
    changeTriggerCount: 0,
    watchedDirs: [],
    postInstallCoreTrigger: {
      lastCoreReleaseSha: readCoreReleaseSha(),
      lastTriggeredSha: null,
      pendingCoreSha: null,
      lastTriggerAt: null,
      lastTriggerOutcome: null,
    },
  };

  const persistStatus = () => {
    try {
      writeFileAtomic(STATUS_FILE, `${JSON.stringify(state, null, 2)}\n`);
    } catch {}
  };

  const refStates = new Map();
  let ghToken = readGhTokenInMemory();
  const watchers = [];
  let pollTimer = null;
  let stopped = false;

  const scheduler = createPublishScheduler({
    debounceMs: DEBOUNCE_MS,
    minIntervalMs: MIN_INTERVAL_MS,
    runPublish: async (reason) => {
      state.lastTriggerReason = reason;
      persistStatus();
      return runLocalPublish();
    },
    onResult: (result) => {
      state.lastRunAt = new Date().toISOString();
      state.lastResult = result;
      persistStatus();
    },
    onError: (err) => {
      state.lastRunAt = new Date().toISOString();
      state.lastResult = { status: 'FAILED', error: String(err?.message || err) };
      persistStatus();
    },
  });

  const recordTrigger = (reason) => {
    state.changeTriggerCount += 1;
    state.lastTriggerReason = reason;
    persistStatus();
    scheduler.trigger(reason);
  };

  let lastReceiverStatus = readReceiverStatus();

  const tryStartPendingCore = () => {
    const pendingSha = state.postInstallCoreTrigger.pendingCoreSha;
    if (!pendingSha) return;
    const taskState = getCoreTaskState();
    const decision = evaluatePendingCoreTrigger({
      pendingCoreSha: pendingSha,
      lastTriggeredSha: state.postInstallCoreTrigger.lastTriggeredSha,
      taskState,
    });
    if (decision.shouldStart) {
      state.postInstallCoreTrigger.lastTriggerAt = new Date().toISOString();
      const started = startCoreTaskOnce();
      state.postInstallCoreTrigger.pendingCoreSha = null;
      if (started) {
        state.postInstallCoreTrigger.lastTriggeredSha = pendingSha;
        state.postInstallCoreTrigger.lastTriggerOutcome = 'STARTED_AFTER_IDLE';
      } else {
        state.postInstallCoreTrigger.lastTriggerOutcome = 'START_FAILED_AFTER_IDLE';
      }
      persistStatus();
    } else if (decision.reason === 'ALREADY_TRIGGERED' || decision.reason === 'NO_PENDING_SHA') {
      state.postInstallCoreTrigger.pendingCoreSha = null;
      persistStatus();
    }
  };

  for (const target of WATCH_TARGETS) {
    try {
      if (!fs.existsSync(target.dir)) continue;
      const w = fs.watch(target.dir, { persistent: true }, (_eventType, filename) => {
        const name = String(filename ?? '').trim();
        if (!name) return;
        if (target.key === 'pc-maintenance' && path.basename(name).toLowerCase() === 'receiver_status.json') {
          const nextStatus = readReceiverStatus();
          if (nextStatus !== lastReceiverStatus) {
            lastReceiverStatus = nextStatus;
            recordTrigger(`fs:pc-maintenance:RECEIVER_STATUS.json:${nextStatus ?? 'null'}`);
          }
          return;
        }
        if (!isRelevantLocalEvent(target.key, name)) return;
        if (target.key === 'pc-writer' && path.basename(name).toLowerCase() === 'config.json') {
          const nextCoreSha = readCoreReleaseSha();
          const prevCoreSha = state.postInstallCoreTrigger.lastCoreReleaseSha;
          if (nextCoreSha && nextCoreSha !== prevCoreSha) {
            const taskState = getCoreTaskState();
            const decision = evaluatePostInstallCoreTrigger({
              prevCoreSha,
              nextCoreSha,
              lastTriggeredSha: state.postInstallCoreTrigger.lastTriggeredSha,
              taskState,
            });
            state.postInstallCoreTrigger.lastCoreReleaseSha = nextCoreSha;
            state.postInstallCoreTrigger.lastTriggerAt = new Date().toISOString();
            if (decision.shouldStart) {
              state.postInstallCoreTrigger.pendingCoreSha = null;
              const started = startCoreTaskOnce();
              if (started) {
                state.postInstallCoreTrigger.lastTriggeredSha = nextCoreSha;
                state.postInstallCoreTrigger.lastTriggerOutcome = 'STARTED';
              } else {
                state.postInstallCoreTrigger.lastTriggerOutcome = 'START_FAILED';
              }
            } else if (decision.reason === 'TASK_NOT_READY') {
              state.postInstallCoreTrigger.pendingCoreSha = nextCoreSha;
              state.postInstallCoreTrigger.lastTriggerOutcome = 'PENDING_TASK_NOT_READY';
            } else {
              if (nextCoreSha === state.postInstallCoreTrigger.lastTriggeredSha) {
                state.postInstallCoreTrigger.pendingCoreSha = null;
              }
              state.postInstallCoreTrigger.lastTriggerOutcome = `SKIPPED_${decision.reason}`;
            }
            persistStatus();
          }
        }
        if (target.key === 'pc-writer' && path.basename(name).toLowerCase() === 'local-core-completed-last-run.json') {
          tryStartPendingCore();
        }
        recordTrigger(`fs:${target.key}:${name}`);
      });
      w.on('error', () => {});
      watchers.push(w);
      state.watchedDirs.push(target.key);
    } catch {}
  }

  const fetchRepoRef = async (repo, retried = false) => {
    const prevState = refStates.get(repo) ?? { etag: null, sha: null };
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'zgmini-shared-ops-8074-watcher',
    };
    if (ghToken) headers.Authorization = `Bearer ${ghToken}`;
    if (prevState.etag) headers['If-None-Match'] = prevState.etag;

    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/git/ref/heads/main`, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(10000),
      });

      if ((res.status === 401 || res.status === 403) && !retried) {
        const refreshed = readGhTokenInMemory();
        if (refreshed) {
          ghToken = refreshed;
          return fetchRepoRef(repo, true);
        }
      }

      state.etagChecks += 1;
      let sha = null;
      if (res.status === 200) {
        const data = await res.json();
        sha = data?.object?.sha ?? null;
      }
      const etag = res.headers.get('etag');
      const evalResult = evaluateGithubRefResponse({
        status: res.status,
        etag,
        sha,
        prevState,
      });
      refStates.set(repo, evalResult.nextState);
      if (evalResult.notModified) {
        state.notModifiedCount += 1;
      } else if (evalResult.changed) {
        recordTrigger(`github:main:${repo}`);
      }
    } catch {
      // Transient network errors are ignored; next poll will retry.
    }
  };

  let polling = false;
  const pollAllRepos = async () => {
    if (stopped || polling) return;
    polling = true;
    try {
      for (const repo of WATCH_REPOS) {
        if (stopped) break;
        await fetchRepoRef(repo);
      }
      tryStartPendingCore();
      state.lastPollAt = new Date().toISOString();
      persistStatus();
    } finally {
      polling = false;
    }
  };

  const shutdown = () => {
    if (stopped) return;
    stopped = true;
    if (pollTimer) clearInterval(pollTimer);
    scheduler.cancel();
    for (const w of watchers) {
      try { w.close(); } catch {}
    }
    cleanupPidFile();
  };

  process.on('SIGINT', () => {
    shutdown();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    shutdown();
    process.exit(0);
  });
  process.on('exit', cleanupPidFile);

  persistStatus();
  await pollAllRepos();
  pollTimer = setInterval(pollAllRepos, POLL_INTERVAL_MS);

  return { status: 'RUNNING', pid: process.pid, watchedDirs: state.watchedDirs };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  startWatcher().catch((err) => {
    cleanupPidFile();
    console.error(JSON.stringify({ status: 'FAILED', error: String(err?.message || err) }));
    process.exitCode = 1;
  });
}
