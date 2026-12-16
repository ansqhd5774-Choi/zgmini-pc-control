import fs from 'node:fs';
import {CLINE_DEVELOPMENT_CAPABILITIES} from './cline-development-request-contract.mjs';
import {spawn as nativeSpawn} from 'node:child_process';
// ZGMINI #6568 - Development Host R3
// Development-only process boundary; not an OS sandbox.
// Production invocation remains disabled until trusted SDK binding.

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const NODE = 'E:\\ZGmini\\runtime\\node.exe';

export const CHILD = fileURLToPath(
  new URL('./cline-development-child.mjs', import.meta.url)
);

export const INPUT_LIMIT = CLINE_DEVELOPMENT_CAPABILITIES.hostInputBytes;
export const OUTPUT_LIMIT = CLINE_DEVELOPMENT_CAPABILITIES.hostOutputBytes;
export const TIMEOUT_MS = CLINE_DEVELOPMENT_CAPABILITIES.hostTimeoutMs;
export const CLOSE_GRACE_MS = 5000;
const STAGE_PREFIX = 'ZGMINI_CLINE_STAGE_V1 ';
const ALLOWED_CHILD_STAGES = new Set([
  'CHILD_INPUT_READ_STARTED',
  'CHILD_INPUT_READ_COMPLETED',
  'SDK_PIN_LOAD_STARTED',
  'SDK_PIN_LOAD_COMPLETED',
  'SDK_PIN_LOAD_FAILED',
  'SDK_INPUT_PREPARE_STARTED',
  'SDK_INPUT_PREPARE_COMPLETED',
  'SDK_RUN_ENTERED',
  'SDK_RUN_RETURNED',
  'SDK_INPUT_VALIDATION_STARTED',
  'SDK_INPUT_VALIDATION_COMPLETED',
  'SDK_PACKAGE_LOAD_STARTED',
  'SDK_PACKAGE_LOAD_COMPLETED',
  'SDK_PACKAGE_LOAD_FAILED',
  'SDK_GATEWAY_CREATE_STARTED',
  'SDK_GATEWAY_CREATE_COMPLETED',
  'SDK_GATEWAY_CREATE_FAILED',
  'SDK_MODEL_BINDING_COMPLETED',
  'SDK_MODEL_BINDING_FAILED',
  'SDK_AGENT_CONSTRUCTION_COMPLETED',
  'SDK_AGENT_CONSTRUCTION_FAILED',
  'SDK_AGENT_RUN_STARTED',
  'SDK_AGENT_RUN_COMPLETED',
  'SDK_AGENT_RUN_FAILED',
  'SDK_AGENT_ABORT_REQUESTED',
  'SDK_AGENT_ABORT_SETTLED',
  'SDK_AGENT_ABORT_UNCONFIRMED',
  'SDK_AGENT_ABORT_FAILED',
  'SDK_AGENT_ABORT_UNAVAILABLE',
  'SDK_RESULT_DECODED'
]);

export function filterEnvironment(env = {}) {
  const allowed = new Map([
    ['SYSTEMROOT', 'SystemRoot'],
    ['WINDIR', 'WINDIR'],
    ['TEMP', 'TEMP'],
    ['TMP', 'TMP'],
    ['USERPROFILE', 'USERPROFILE'],
    ['LOCALAPPDATA', 'LOCALAPPDATA'],
    ['APPDATA', 'APPDATA'],
    ['PROGRAMDATA', 'ProgramData'],
    ['OS', 'OS'],
    ['PROCESSOR_ARCHITECTURE', 'PROCESSOR_ARCHITECTURE']
  ]);

  const clean = Object.create(null);

  for (const [key, value] of Object.entries(env)) {
    const canonical = allowed.get(key.toUpperCase());

    if (canonical && typeof value === 'string') {
      clean[canonical] = value;
    }
  }

  clean.PATH = 'E:\\ZGmini\\runtime;C:\\Windows\\System32;C:\\Windows';
  clean.DO_NOT_TRACK = '1';
  clean.CLINE_TELEMETRY_DISABLED = '1';

  return clean;
}

function result(status, code, extra = {}) {
  return {
    status,
    code,
    exitCode: null,
    signal: null,
    terminationVerified: false,
    ...extra
  };
}

// Explicitly unavailable until trusted approval and SDK binding exist.
export async function runDevelopmentHost(input,workspace,controllerApproved=false) {
  if(typeof workspace!=='string'||
     !path.isAbsolute(workspace)){
    return result(
      'BLOCKED','DEV_HOST_WORKSPACE_INVALID'
    );
  }

  let root;

  try{
    const stat=fs.lstatSync(workspace);

    if(!stat.isDirectory()||stat.isSymbolicLink()){
      return result(
        'BLOCKED','DEV_HOST_WORKSPACE_INVALID'
      );
    }

    root=fs.realpathSync(workspace);

  }catch{
    return result(
      'BLOCKED','DEV_HOST_WORKSPACE_INVALID'
    );
  }

  return executeBoundHost(input,{
    spawn:nativeSpawn,
    controllerApproved:controllerApproved===true,

    createTemp:()=>fs.mkdtempSync(
      path.join(root,'cline-development-')
    ),

    cleanupTemp:directory=>{
      const relative=path.relative(root,directory);

      if(!/^cline-development-[A-Za-z0-9]+$/
        .test(relative)){
        throw Error('DEV_HOST_TEMP_OWNERSHIP');
      }

      fs.rmSync(directory,{
        recursive:true,
        force:false
      });
    },

    env:{
      SystemRoot:process.env.SystemRoot,
      WINDIR:process.env.SystemRoot,
      TEMP:root,
      TMP:root
    }
  });
}

// Internal process boundary for trusted integration and isolated tests.
// Dependencies must never originate from a Controller request.
export async function executeBoundHost(input, trusted) {
  if (!trusted || typeof trusted.spawn !== 'function' ||
      typeof trusted.createTemp !== 'function' ||
      typeof trusted.cleanupTemp !== 'function') {
    return result('BLOCKED', 'TRUSTED_BINDING_REQUIRED');
  }

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return result('REJECTED', 'INVALID_INPUT');
  }

  const forbidden = new Set([
    'executable', 'execpath', 'args', 'argv',
    'cwd', 'env', 'timeout', 'options',
    'shell', 'spawn', 'command'
  ]);

  if (Object.keys(input).some(
    key => forbidden.has(key.toLowerCase())
  )) {
    return result('REJECTED', 'EXECUTION_OVERRIDE');
  }

  let payload;

  try {
    payload = Buffer.from(JSON.stringify(input), 'utf8');
  } catch {
    return result('REJECTED', 'INPUT_SERIALIZATION_FAILED');
  }

  if (payload.length > INPUT_LIMIT) {
    return result('REJECTED', 'INPUT_LIMIT');
  }

  const timers = trusted.timers || {
    setTimeout,
    clearTimeout
  };

  const started=process.hrtime.bigint();
  const elapsed=()=>Number((process.hrtime.bigint()-started)/1000000n);
  const hostTiming={};
  let cwd;

  try {
    cwd = trusted.createTemp();
    hostTiming.tempReadyMs=elapsed();
  } catch {
    return result('FAILED', 'TEMP_CREATION_FAILED');
  }

  return new Promise(resolve => {
    let child;
    let settled = false;
    let reason = null;
    let executionTimer = null;
    let closeTimer = null;
    let observedExit = null;
    let stdoutBytes = 0;
    let stderrBytes = 0;
    let stderrPending = '';
    let stageCaptureDisabled = false;
    let lastStage = null;
    const chunks = [];
    function captureStageLine(line) {
      if (!line.startsWith(STAGE_PREFIX) || line.length > 256) return;
      try {
        const event = JSON.parse(line.slice(STAGE_PREFIX.length));
        if (event && typeof event === 'object' && !Array.isArray(event) &&
            Object.keys(event).length === 1 && typeof event.stage === 'string' &&
            ALLOWED_CHILD_STAGES.has(event.stage)) lastStage = event.stage;
      } catch {}
    }
    function consumeStderr(data) {
      if (stageCaptureDisabled) return;
      const chunk = Buffer.isBuffer(data) ? data : Buffer.from(data);
      stderrBytes += chunk.length;
      if (stderrBytes > 16384) { stageCaptureDisabled = true; stderrPending = ''; return; }
      const text = stderrPending + chunk.toString('utf8');
      const lines = text.split('\n');
      stderrPending = lines.pop() ?? '';
      if (stderrPending.length > 256) { stageCaptureDisabled = true; stderrPending = ''; return; }
      for (const line of lines) captureStageLine(line.replace(/\r$/, ''));
    }

    function finish(value, cleanup = false) {
      if (settled) return;
      settled = true;

      if (executionTimer !== null) {
        timers.clearTimeout(executionTimer);
      }

      if (closeTimer !== null) {
        timers.clearTimeout(closeTimer);
      }

      executionTimer = null;
      closeTimer = null;

      if (cleanup) {
        try {
          trusted.cleanupTemp(cwd);
        } catch {
          value.cleanupFailed = true;
        }
      }

      hostTiming.hostFinishedMs=elapsed();
      resolve({...value,hostTiming:{...hostTiming}});
    }

    function requestStop(code) {
      if (settled || reason) return;

      reason = code;

      closeTimer = timers.setTimeout(() => {
        finish(result('STATE_UNKNOWN', reason, {
          exitObserved: observedExit !== null,
          hostPid:Number.isSafeInteger(child?.pid)
            ?child.pid:null,
          ...(lastStage ? {lastStage} : {})
        }));
      }, CLOSE_GRACE_MS);

      try {
        child.kill();
      } catch {
        // A failed kill request is not proof of termination.
      }
    }

    try {
      const argv=trusted.controllerApproved===true
        ? [CHILD,'--controller-approved']
        : [CHILD];
      child = trusted.spawn(NODE, argv, {
        shell: false,
        windowsHide: true,
        cwd,
        env: filterEnvironment(trusted.env || {}),
        stdio: ['pipe', 'pipe', 'pipe']
      });
      hostTiming.spawnReturnedMs=elapsed();
    } catch {
      finish(result('FAILED', 'SPAWN_FAILED'), true);
      return;
    }

    child.on('error', () => {
      if (settled) return;

      if (!child.pid) {
        finish(result('FAILED', 'SPAWN_FAILED'), true);
      } else {
        requestStop('CHILD_ERROR');
      }
    });

    child.on('exit', (code, signal) => {
      if (settled) return;
      observedExit = { code, signal };
      hostTiming.exitObservedMs=elapsed();
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      hostTiming.closeObservedMs=elapsed();

      const details = {
        exitCode: code ?? null,
        signal: signal ?? null,
        terminationVerified: true,
        ...(reason && lastStage ? {lastStage} : {})
      };

      if (reason) {
        finish(result('FAILED', reason, details), true);
      } else if (code === 0 && !signal) {
        finish(result('COMPLETED', 'HOST_PROCESS_EXITED', {
          ...details,
          stdout: Buffer.concat(chunks).toString('utf8')
        }), true);
      } else {
        finish(result('FAILED', 'CHILD_EXIT_NONZERO', details), true);
      }
    });

    child.stdout.on('data', data => {
      if (settled || reason) return;
      if(!Object.hasOwn(hostTiming,'firstOutputMs'))hostTiming.firstOutputMs=elapsed();

      const chunk = Buffer.isBuffer(data)
        ? data
        : Buffer.from(data);

      if (stdoutBytes + chunk.length > OUTPUT_LIMIT) {
        requestStop('OUTPUT_LIMIT');
        return;
      }

      stdoutBytes += chunk.length;
      chunks.push(chunk);
    });

    child.stderr.on('data', consumeStderr);

    child.stdout.on('error', () => requestStop('STDOUT_ERROR'));
    child.stderr.on('error', () => requestStop('STDERR_ERROR'));
    child.stdin.on('error', () => requestStop('STDIN_ERROR'));

    executionTimer = timers.setTimeout(
      () => requestStop('TIMEOUT'),
      TIMEOUT_MS
    );

    try {
      child.stdin.end(payload);
    } catch {
      requestStop('STDIN_ERROR');
    }
  });
}