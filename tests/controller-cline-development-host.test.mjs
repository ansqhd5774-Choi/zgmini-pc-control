import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';

import {
  NODE,
  CHILD,
  INPUT_LIMIT,
  OUTPUT_LIMIT,
  TIMEOUT_MS,
  CLOSE_GRACE_MS,
  filterEnvironment,
  runDevelopmentHost,
  executeBoundHost
} from '../controller/cline-development-host.mjs';

function fixture(options = {}) {
  const child = new EventEmitter();

  child.pid = 12345;
  child.stdout = new EventEmitter();
  child.stderr = new EventEmitter();
  child.stdin = new EventEmitter();

  const state = {
    spawnCalls: [],
    stdinWrites: [],
    killCalls: 0,
    cleanupCalls: [],
    createTempCalls: 0
  };

  child.stdin.end = data => {
    state.stdinWrites.push(Buffer.from(data));
  };

  child.kill = () => {
    state.killCalls++;

    if (options.killThrows) {
      throw new Error('synthetic kill error');
    }

    return true;
  };

  let sequence = 0;
  const pending = new Map();

  const timers = {
    setTimeout(fn, delay) {
      const id = ++sequence;
      pending.set(id, { fn, delay });
      return id;
    },

    clearTimeout(id) {
      pending.delete(id);
    }
  };

  function fire(delay) {
    const entry = [...pending.entries()]
      .find(([, value]) => value.delay === delay);

    assert.ok(entry, `Missing timer: ${delay}`);

    pending.delete(entry[0]);
    entry[1].fn();
  }

  const trusted = {
    spawn(executable, argv, config) {
      state.spawnCalls.push({
        executable,
        argv,
        config
      });

      if (options.spawnThrows) {
        throw new Error('synthetic spawn failure');
      }

      return child;
    },

    createTemp() {
      state.createTempCalls++;

      if (options.tempThrows) {
        throw new Error('synthetic temp failure');
      }

      return 'synthetic-isolated-temp';
    },

    cleanupTemp(cwd) {
      state.cleanupCalls.push(cwd);
    },

    env: {
      SystemRoot: 'C:\\Windows',
      PATH: 'untrusted-path',
      GH_TOKEN: 'synthetic',
      github_token: 'synthetic',
      NODE_OPTIONS: 'synthetic',
      OPENAI_API_KEY: 'synthetic',
      DO_NOT_TRACK: '0'
    },

    timers
  };

  function run(input = { requestId: 'synthetic' }) {
    return executeBoundHost(input, trusted);
  }

  function close(code = 0, signal = null) {
    child.emit('exit', code, signal);
    child.emit('close', code, signal);
  }

  return {
    child,
    state,
    trusted,
    pending,
    fire,
    run,
    close
  };
}

test('01 production entry without workspace is blocked', async () => {
  const result = await runDevelopmentHost();

  assert.equal(result.status, 'BLOCKED');
  assert.equal(result.code, 'DEV_HOST_WORKSPACE_INVALID');
});

test('02 trusted dependencies required', async () => {
  const result = await executeBoundHost({}, null);

  assert.equal(result.code, 'TRUSTED_BINDING_REQUIRED');
});

test('03 fixed executable and child argv', async () => {
  const f = fixture();
  const promise = f.run();

  assert.equal(f.state.spawnCalls.length, 1);

  const call = f.state.spawnCalls[0];

  assert.equal(call.executable, NODE);
  assert.deepEqual(call.argv, [CHILD]);
  assert.equal(call.config.shell, false);
  assert.equal(call.config.windowsHide, true);
  assert.equal(call.config.cwd, 'synthetic-isolated-temp');
  assert.deepEqual(call.config.stdio, ['pipe', 'pipe', 'pipe']);

  f.close();

  assert.equal((await promise).status, 'COMPLETED');
});

test('04 execution overrides rejected before spawn', async () => {
  for (const key of [
    'executable', 'execPath', 'args',
    'argv', 'cwd', 'env', 'timeout',
    'options', 'shell', 'spawn', 'command'
  ]) {
    const f = fixture();

    const result = await f.run({
      requestId: 'synthetic',
      [key]: 'synthetic'
    });

    assert.equal(result.code, 'EXECUTION_OVERRIDE', key);
    assert.equal(f.state.spawnCalls.length, 0);
    assert.equal(f.state.createTempCalls, 0);
  }
});

test('05 environment allowlist and fixed PATH', () => {
  const env = filterEnvironment({
    SYSTEMROOT: 'C:\\Windows',
    GH_TOKEN: 'synthetic',
    github_token: 'synthetic',
    NODE_OPTIONS: 'synthetic',
    OPENAI_API_KEY: 'synthetic',
    PATH: 'untrusted-path',
    DO_NOT_TRACK: '0',
    CLINE_TELEMETRY_DISABLED: '0'
  });

  assert.equal(env.SystemRoot, 'C:\\Windows');

  for (const key of [
    'GH_TOKEN',
    'github_token',
    'NODE_OPTIONS',
    'OPENAI_API_KEY'
  ]) {
    assert.equal(env[key], undefined);
  }

  assert.equal(env.DO_NOT_TRACK, '1');
  assert.equal(env.CLINE_TELEMETRY_DISABLED, '1');

  assert.equal(
    env.PATH,
    'E:\\ZGmini\\runtime;C:\\Windows\\System32;C:\\Windows'
  );
});

test('06 input limit prevents spawn', async () => {
  const f = fixture();

  const result = await f.run({
    data: 'x'.repeat(INPUT_LIMIT)
  });

  assert.equal(result.status, 'REJECTED');
  assert.equal(result.code, 'INPUT_LIMIT');
  assert.equal(f.state.spawnCalls.length, 0);
  assert.equal(f.state.createTempCalls, 0);
});

test('07 invalid and circular inputs rejected', async () => {
  const f = fixture();

  assert.equal((await f.run(null)).code, 'INVALID_INPUT');
  assert.equal((await f.run([])).code, 'INVALID_INPUT');

  const circular = {};
  circular.self = circular;

  assert.equal(
    (await f.run(circular)).code,
    'INPUT_SERIALIZATION_FAILED'
  );

  assert.equal(f.state.spawnCalls.length, 0);
});

test('08 stdin sent exactly once', async () => {
  const f = fixture();
  const input = { requestId: 'synthetic', value: 42 };

  const promise = f.run(input);

  assert.equal(f.state.stdinWrites.length, 1);

  assert.deepEqual(
    JSON.parse(f.state.stdinWrites[0].toString('utf8')),
    input
  );

  f.close();
  await promise;
});

test('09 stdin stream error handled', async () => {
  const f = fixture();
  const promise = f.run();

  f.child.stdin.emit('error', new Error('synthetic'));

  assert.equal(f.state.killCalls, 1);

  f.close(null, 'SIGTERM');

  const result = await promise;

  assert.equal(result.code, 'STDIN_ERROR');
  assert.equal(result.status, 'FAILED');
  assert.equal(result.terminationVerified, true);
});

test('10 output limit handled', async () => {
  const f = fixture();
  const promise = f.run();

  f.child.stdout.emit('data', Buffer.alloc(OUTPUT_LIMIT));
  f.child.stdout.emit('data', Buffer.from('x'));

  assert.equal(f.state.killCalls, 1);

  f.close(null, 'SIGTERM');

  const result = await promise;

  assert.equal(result.status, 'FAILED');
  assert.equal(result.code, 'OUTPUT_LIMIT');
  assert.equal(result.terminationVerified, true);
  assert.equal(result.stdout, undefined);
});

test('11 synchronous spawn failure', async () => {
  const f = fixture({ spawnThrows: true });

  const result = await f.run();

  assert.equal(result.code, 'SPAWN_FAILED');
  assert.equal(f.state.cleanupCalls.length, 1);
  assert.equal(f.pending.size, 0);
});

test('12 asynchronous spawn failure', async () => {
  const f = fixture();

  const promise = f.run();

  delete f.child.pid;
  f.child.emit('error', new Error('synthetic'));

  const result = await promise;

  assert.equal(result.code, 'SPAWN_FAILED');
  assert.equal(f.state.cleanupCalls.length, 1);
  assert.equal(f.pending.size, 0);
});

test('13 normal exit and close preserve stdout', async () => {
  const f = fixture();
  const promise = f.run();

  f.child.stdout.emit('data', Buffer.from('first'));
  f.child.emit('exit', 0, null);
  f.child.stdout.emit('data', Buffer.from('-last'));
  f.child.emit('close', 0, null);

  const result = await promise;

  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, 'first-last');
  assert.equal(result.terminationVerified, true);
  assert.equal(f.state.killCalls, 0);
  assert.equal(f.pending.size, 0);
  assert.equal(f.state.cleanupCalls.length, 1);
});

test('14 abnormal exit code preserved', async () => {
  const f = fixture();
  const promise = f.run();

  f.close(42);

  const result = await promise;

  assert.equal(result.status, 'FAILED');
  assert.equal(result.code, 'CHILD_EXIT_NONZERO');
  assert.equal(result.exitCode, 42);
  assert.equal(result.terminationVerified, true);
});

test('15 timeout requests termination', async () => {
  const f = fixture();
  const promise = f.run();

  f.fire(TIMEOUT_MS);

  assert.equal(f.state.killCalls, 1);

  f.close(null, 'SIGTERM');

  const result = await promise;

  assert.equal(result.status, 'FAILED');
  assert.equal(result.code, 'TIMEOUT');
  assert.equal(result.terminationVerified, true);
  assert.equal(f.pending.size, 0);
});

test('timeout captures only an allowlisted final child stage', async () => {
  const f = fixture();
  const promise = f.run();
  f.child.stderr.emit('data', Buffer.from('ZGMINI_CLINE_STAGE_V1 {"stage":"SDK_AGENT_RUN_STARTED"}\n'));
  f.child.stderr.emit('data', Buffer.from('PRIVATE_TOKEN=do-not-return\n'));
  f.fire(TIMEOUT_MS);
  f.close(null, 'SIGTERM');
  const result = await promise;
  assert.equal(result.code, 'TIMEOUT');
  assert.equal(result.lastStage, 'SDK_AGENT_RUN_STARTED');
  assert.equal(JSON.stringify(result).includes('PRIVATE_TOKEN'), false);
});

test('unrecognized child stage is never surfaced', async () => {
  const f = fixture();
  const promise = f.run();
  f.child.stderr.emit('data', Buffer.from('ZGMINI_CLINE_STAGE_V1 {"stage":"PRIVATE_TOKEN"}\n'));
  f.fire(TIMEOUT_MS);
  f.close(null, 'SIGTERM');
  const result = await promise;
  assert.equal(result.lastStage, undefined);
});

test('16 unverified termination returns STATE_UNKNOWN', async () => {
  const f = fixture();
  const promise = f.run();

  f.fire(TIMEOUT_MS);
  f.fire(CLOSE_GRACE_MS);

  const result = await promise;

  assert.equal(result.status, 'STATE_UNKNOWN');
  assert.equal(result.code, 'TIMEOUT');
  assert.equal(result.terminationVerified, false);
  assert.equal(f.state.cleanupCalls.length, 0);
  assert.equal(f.state.spawnCalls.length, 1);
  assert.equal(f.pending.size, 0);
});

test('17 kill failure is not termination evidence', async () => {
  const f = fixture({ killThrows: true });
  const promise = f.run();

  f.fire(TIMEOUT_MS);
  f.fire(CLOSE_GRACE_MS);

  const result = await promise;

  assert.equal(result.status, 'STATE_UNKNOWN');
  assert.equal(result.terminationVerified, false);
  assert.equal(f.state.killCalls, 1);
  assert.equal(f.state.cleanupCalls.length, 0);
});

test('18 duplicate events cannot repeat final cleanup', async () => {
  const f = fixture();
  const promise = f.run();

  f.close();
  f.close();
  f.child.emit('error', new Error('synthetic'));

  const result = await promise;

  assert.equal(result.status, 'COMPLETED');
  assert.equal(f.state.cleanupCalls.length, 1);
  assert.equal(f.state.killCalls, 0);
  assert.equal(f.pending.size, 0);
});

test('19 temporary directory creation failure', async () => {
  const f = fixture({ tempThrows: true });

  const result = await f.run();

  assert.equal(result.code, 'TEMP_CREATION_FAILED');
  assert.equal(f.state.spawnCalls.length, 0);
  assert.equal(f.pending.size, 0);
});

test('20 stderr consumed without disclosure', async () => {
  const f = fixture();
  const promise = f.run();

  f.child.stderr.emit(
    'data',
    Buffer.from('synthetic-sensitive-value')
  );

  f.close();

  const result = await promise;

  assert.equal(result.status, 'COMPLETED');
  assert.equal(result.stderr, undefined);

  assert.equal(
    JSON.stringify(result).includes('synthetic-sensitive-value'),
    false
  );
});

test('21 SDK abort lifecycle stage is retained when Host enforces the final deadline',async()=>{
  const f=fixture();
  const promise=f.run();
  f.fire(TIMEOUT_MS);
  f.child.stderr.emit('data',Buffer.from('ZGMINI_CLINE_STAGE_V1 {"stage":"SDK_AGENT_ABORT_UNCONFIRMED"}\n'));
  f.close(null,'SIGTERM');
  const result=await promise;
  assert.equal(result.status,'FAILED');
  assert.equal(result.code,'TIMEOUT');
  assert.equal(result.lastStage,'SDK_AGENT_ABORT_UNCONFIRMED');
});


test('22 lifecycle timing milestones are monotonic on normal close', async () => {
  const f=fixture();
  const pending=f.run();
  f.child.stdout.emit('data',Buffer.from('ok'));
  f.child.emit('exit',0,null);
  f.close();
  const out=await pending;
  const names=['tempReadyMs','spawnReturnedMs','firstOutputMs','exitObservedMs','closeObservedMs','hostFinishedMs'];
  const ms=names.map(n=>out.hostTiming[n]);
  assert.ok(ms.every(n=>Number.isSafeInteger(n)&&n>=0));
  assert.deepEqual(ms,[...ms].sort((a,b)=>a-b));
  assert.equal(out.status,'COMPLETED');
});

test('23 timeout without close never invents exit or close observation', async () => {
  const f=fixture();
  const pending=f.run();
  f.fire(TIMEOUT_MS);
  f.fire(CLOSE_GRACE_MS);
  const out=await pending;
  assert.equal(out.status,'STATE_UNKNOWN');
  assert.equal(out.hostTiming.exitObservedMs,undefined);
  assert.equal(out.hostTiming.closeObservedMs,undefined);
  assert.ok(out.hostTiming.hostFinishedMs>=out.hostTiming.tempReadyMs);
  assert.equal(f.state.cleanupCalls.length,0);
});
