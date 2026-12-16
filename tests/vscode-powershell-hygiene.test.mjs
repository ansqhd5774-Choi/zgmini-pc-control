import test from 'node:test';
import assert from 'node:assert/strict';
import {
 classifyPowerShellProcesses,
 selectReclaimableIdleSessions,
} from '../tools/vscode-powershell-hygiene.mjs';

const NOW = Date.parse('2026-12-12T08:40:00.000Z');
const OLD = NOW - 10 * 60 * 1000;
const FRESH = NOW - 60 * 1000;

function fixtureProcesses() {
 return [
  {
   pid: 36116,
   parentPid: 14068,
   name: 'Code.exe',
   commandLine: '"C:\\Program Files\\Microsoft VS Code\\Code.exe" --type=utility --utility-sub-type=node.mojom.NodeService',
   createdAtMs: OLD,
  },
  {
   pid: 32748,
   parentPid: 1000,
   name: 'WindowsTerminal.exe',
   commandLine: '"C:\\Program Files\\WindowsApps\\WindowsTerminal.exe"',
   createdAtMs: OLD,
  },
  // 1) Reclaimable idle VS Code ptyHost PowerShell + OpenConsole pair
  {
   pid: 10001,
   parentPid: 36116,
   name: 'powershell.exe',
   commandLine: 'powershell.exe -noexit -command "try { . \\"shellIntegration.ps1\\" } catch {}"',
   createdAtMs: OLD,
   workingSetBytes: 35_000_000,
  },
  {
   pid: 10002,
   parentPid: 10001,
   name: 'OpenConsole.exe',
   commandLine: 'OpenConsole.exe',
   createdAtMs: OLD,
  },
  // 2) Active VS Code PowerShell running git child (must NOT be reclaimed)
  {
   pid: 20001,
   parentPid: 36116,
   name: 'powershell.exe',
   commandLine: 'powershell.exe -noexit -command "try { . \\"shellIntegration.ps1\\" } catch {}"',
   createdAtMs: OLD,
   workingSetBytes: 40_000_000,
  },
  {
   pid: 20002,
   parentPid: 20001,
   name: 'git.exe',
   commandLine: 'git.exe status',
   createdAtMs: OLD,
  },
  // 3) Recent idle VS Code PowerShell (< 5m, must NOT be reclaimed)
  {
   pid: 30001,
   parentPid: 36116,
   name: 'powershell.exe',
   commandLine: 'powershell.exe -noexit -command "try { . \\"shellIntegration.ps1\\" } catch {}"',
   createdAtMs: FRESH,
   workingSetBytes: 30_000_000,
  },
  // 4) Interactive WindowsTerminal PowerShell (must stay protected)
  {
   pid: 40001,
   parentPid: 32748,
   name: 'powershell.exe',
   commandLine: 'C:\\WINDOWS\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',
   createdAtMs: OLD,
   workingSetBytes: 170_000_000,
  },
  // 5) Automation-tagged or explicit protected PID (must stay protected)
  {
   pid: 50001,
   parentPid: 36116,
   name: 'powershell.exe',
   commandLine: 'powershell.exe -noexit -command "supervisor.mjs"',
   createdAtMs: OLD,
   workingSetBytes: 50_000_000,
  },
 ];
}

test('classifies idle VS Code ptyHost PowerShells separately from active and protected shells', () => {
 const groups = classifyPowerShellProcesses(fixtureProcesses(), {
  ptyHostPids: [36116],
  nowMs: NOW,
 });
 assert.deepEqual(groups.reclaimableIdle.map(p => p.pid), [10001]);
 assert.deepEqual(groups.active.map(p => p.pid), [20001]);
 assert.deepEqual(groups.recentIdle.map(p => p.pid), [30001]);
 assert.deepEqual(groups.protected.map(p => p.pid), [40001, 50001]);
});

test('selectReclaimableIdleSessions returns only verified idle PIDs and honors protectedPids', () => {
 const procs = fixtureProcesses();
 const selected = selectReclaimableIdleSessions(procs, { ptyHostPids: [36116], nowMs: NOW });
 assert.deepEqual(selected, [
  { pid: 10001, parentPid: 36116, workingSetBytes: 35_000_000 },
 ]);

 const excluded = selectReclaimableIdleSessions(procs, {
  ptyHostPids: [36116],
  protectedPids: [10001],
  nowMs: NOW,
 });
 assert.deepEqual(excluded, []);
});
