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

test('current refresh rechecks external pins under shared lock before writes and release',async()=>{
 const {assertCurrentRefreshExternalPins}=await import('../tools/independent-cas-install.mjs');
 const pins={controller:{sourceSha:'a'.repeat(40),sha256:'b'.repeat(64)},
  maintenance:{sourceSha:'c'.repeat(40),sha256:'d'.repeat(64)}};
 const a={mode:'REFRESH_19_TO_19_CAS',independentControllerPolicy:{},externalRuntimeManifestPins:pins};
 assert.doesNotThrow(()=>assertCurrentRefreshExternalPins(a,()=>structuredClone(pins)));
 for(const name of ['controller','maintenance']){
  const changed=structuredClone(pins);changed[name].sha256='e'.repeat(64);
  assert.throws(()=>assertCurrentRefreshExternalPins(a,()=>changed),/INSTALL_EXTERNAL_RUNTIME_PREWRITE_MISMATCH/);
 }
 let reads=0;
 assertCurrentRefreshExternalPins({...a,mode:'UPGRADE_16_TO_19_CAS_WITH_WRITER_A'},()=>{reads++;throw Error('unrelated');});
 assert.equal(reads,0);
 const claim=source.indexOf("const lock=acquireMaintenanceLock(maint,'controller-install')");
 const prewrite=source.indexOf('assertCurrentRefreshExternalPins(a);',claim);
 const writes=source.indexOf('for(const d of destinations){',prewrite);
 const postcheck=source.indexOf('assertCurrentRefreshExternalPins(a);',prewrite+1);
 const release=source.indexOf('lock.release();lockReleased=true;',postcheck);
 assert.ok(claim>=0&&prewrite>claim&&writes>prewrite&&postcheck>writes&&release>postcheck);
});
