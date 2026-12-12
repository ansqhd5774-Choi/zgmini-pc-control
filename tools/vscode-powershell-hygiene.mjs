// Read-only classification and safe selective-reclaim selection for idle VS Code
// integrated PowerShell sessions. Never uses bulk process-name termination and
// never selects protected operational automation or active child-bearing shells.

const CONSOLE_NAMES = new Set(['openconsole.exe', 'conhost.exe']);
const POWERSHELL_NAMES = new Set(['powershell.exe', 'pwsh.exe']);
const PROTECTED_CMD_RE = /(?:ZGMINI_PC_CONTROL|supervisor\.mjs|standby\.mjs|Runner\.Listener|local-cycle\.mjs|collect-local\.mjs|zg-ai-router\.mjs|zg-mcp\.mjs)/i;
const VSCODE_PTYHOST_RE = /(?:ptyHost|node\.mojom\.NodeService)/i;
const VSCODE_SHELL_INTEGRATION_RE = /shellIntegration\.ps1/i;

/**
 * Discover VS Code ptyHost / NodeService PIDs and WindowsTerminal PIDs from a process snapshot.
 */
export function discoverHostPids(processes) {
 const ptyHostPids = new Set();
 const terminalHostPids = new Set();
 const protectedPids = new Set();

 for (const proc of processes ?? []) {
  const pid = Number(proc?.pid);
  if (!Number.isInteger(pid) || pid <= 0) continue;
  const name = String(proc?.name ?? '');
  const cmd = String(proc?.commandLine ?? '');
  if (/^Code\.exe$/i.test(name) && VSCODE_PTYHOST_RE.test(cmd)) {
   ptyHostPids.add(pid);
  }
  if (/^WindowsTerminal\.exe$/i.test(name)) {
   terminalHostPids.add(pid);
  }
  if (PROTECTED_CMD_RE.test(cmd) || /^Runner\.Listener\.exe$/i.test(name)) {
   protectedPids.add(pid);
  }
 }
 return { ptyHostPids, terminalHostPids, protectedPids };
}

/**
 * Classify PowerShell processes into active, protected, reclaimableIdle, recentIdle, or other.
 */
export function classifyPowerShellProcesses(
 processes,
 {
  ptyHostPids = null,
  protectedPids = null,
  nowMs = Date.now(),
  minIdleMs = 5 * 60 * 1000,
 } = {},
) {
 const list = Array.isArray(processes) ? processes : [];
 const discovered = discoverHostPids(list);
 const effectivePtyHosts = ptyHostPids instanceof Set
  ? ptyHostPids
  : Array.isArray(ptyHostPids)
   ? new Set(ptyHostPids.map(Number))
   : discovered.ptyHostPids;
 const effectiveProtected = new Set([
  ...discovered.protectedPids,
  ...(protectedPids instanceof Set
   ? protectedPids
   : Array.isArray(protectedPids)
    ? protectedPids.map(Number)
    : []),
 ]);

 const childrenByParent = new Map();
 for (const proc of list) {
  const ppid = Number(proc?.parentPid);
  if (!Number.isInteger(ppid) || ppid <= 0) continue;
  if (!childrenByParent.has(ppid)) childrenByParent.set(ppid, []);
  childrenByParent.get(ppid).push(proc);
 }

 const groups = {
  active: [],
  protected: [],
  reclaimableIdle: [],
  recentIdle: [],
  other: [],
 };

 for (const proc of list) {
  const name = String(proc?.name ?? '').toLowerCase();
  if (!POWERSHELL_NAMES.has(name)) continue;

  const pid = Number(proc?.pid);
  const ppid = Number(proc?.parentPid);
  const cmd = String(proc?.commandLine ?? '');
  const children = childrenByParent.get(pid) ?? [];
  const nonConsoleChildren = children.filter(
   child => !CONSOLE_NAMES.has(String(child?.name ?? '').toLowerCase()),
  );

  if (effectiveProtected.has(pid) || PROTECTED_CMD_RE.test(cmd) || discovered.terminalHostPids.has(ppid)) {
   groups.protected.push(proc);
   continue;
  }

  if (nonConsoleChildren.length > 0) {
   groups.active.push(proc);
   continue;
  }

  const isVsCodeShell = effectivePtyHosts.has(ppid) &&
   /-noexit\b/i.test(cmd) &&
   VSCODE_SHELL_INTEGRATION_RE.test(cmd);

  if (!isVsCodeShell) {
   groups.other.push(proc);
   continue;
  }

  const createdMs = typeof proc?.createdAtMs === 'number'
   ? proc.createdAtMs
   : Date.parse(String(proc?.createdAt ?? ''));
  const ageMs = Number.isFinite(createdMs) ? nowMs - createdMs : 0;

  if (ageMs >= minIdleMs) {
   groups.reclaimableIdle.push(proc);
  } else {
   groups.recentIdle.push(proc);
  }
 }

 return groups;
}

/**
 * Return only verified idle VS Code ptyHost PowerShell PIDs eligible for selective reclaim.
 */
export function selectReclaimableIdleSessions(processes, options = {}) {
 return classifyPowerShellProcesses(processes, options).reclaimableIdle.map(proc => ({
  pid: Number(proc.pid),
  parentPid: Number(proc.parentPid),
  workingSetBytes: Number(proc.workingSetBytes ?? 0),
 }));
}
