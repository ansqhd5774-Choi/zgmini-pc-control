import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../tools/independent-cas-install.mjs',import.meta.url),'utf8');
test('refresh prewrite revalidates exact mode-selected prior bundle',()=>{
 assert.match(source,/const latest=readInstalledBundlePreimage\(load\(install\),prior\)/);
 assert.doesNotMatch(source,/readTenModuleUpgradePreimage\(/);
 assert.match(source,/samePinnedFiles\(latest.files,a.preimageBundleFiles,prior\)/);
});
test('existing local and read-only preflight admission remain intact',()=>{
 assert.match(source,/!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME/);
 assert.match(source,/operatorSession\|\|preflightContext!==null/);
 assert.match(source,/args\[0\]==='--prepare-writer-refresh'/);
});
