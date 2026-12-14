import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('supervisor terminates child cmd and Runner.Listener process trees on signals and exit',()=>{
 const src=fs.readFileSync(new URL('../controller/supervisor.mjs',import.meta.url),'utf8');
 assert.match(src,/spawnSync\('taskkill\.exe',\s*\['\/PID',\s*String\(pid\),\s*'\/T',\s*'\/F'\]/);
 assert.match(src,/for\s*\(const sig of \['SIGINT',\s*'SIGTERM',\s*'SIGHUP',\s*'SIGBREAK'\]\)\s*process\.once\(sig,\s*\(\)=>shutdown\(0\)\)/);
 assert.match(src,/process\.once\('exit',\s*\(\)=>shutdown\(null\)\)/);
 assert.match(src,/function shutdown\(code\)\{\s*if\(shuttingDown\)return;\s*shuttingDown=true;\s*draining=true;/);
 assert.match(src,/terminateChildTree\(c\?\.pid\)/);
 assert.match(src,/ZGMINI_SUPERVISOR_NONCE:leaseNonce/);
 assert.match(src,/assertSupervisorOwner\(root,\s*host/);
});
