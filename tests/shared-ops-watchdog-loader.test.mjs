import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createSharedOpsPinnedModuleResolver,createSharedAuthGenerationGuard,independentCasBundleFiles} from '../tools/runner-watchdog.mjs';
import {sharedOpsAuthFiles,sharedOpsAuthFilesV2} from '../tools/shared-ops-install-approval.mjs';
const resolve=entries=>createSharedOpsPinnedModuleResolver(new Map(entries));
test('production resolver loads static and dynamic pinned dependencies',async()=>{
 const r=resolve([['tools/a.mjs',"import {x} from './b.mjs'; export const value=x; export const dynamic=()=>import('../c.mjs');"],['tools/b.mjs','export const x=42;'],['c.mjs','export const y=7;']]);
 const url=r('tools/a.mjs');assert.match(url,/^data:text\/javascript;base64,/);assert.equal(r('tools/a.mjs'),url);
 const m=await import(url);assert.equal(m.value,42);assert.equal((await m.dynamic()).y,7);
});
test('production resolver preserves Node builtin imports',async()=>{
 const r=resolve([['a.mjs',"import {createHash} from 'node:crypto'; export const value=createHash('sha256').update('x').digest('hex');"]]);
 assert.equal((await import(r('a.mjs'))).value.length,64);
});
test('production resolver rejects missing, cyclic and unsupported imports',()=>{
 for(const [entries,error] of [
  [[['a.mjs',"import './missing.mjs';"]],/SHARED_AUTH_IMPORT_CLOSURE/],
  [[['a.mjs',"import './b.mjs';"],['b.mjs',"import './a.mjs';"]],/SHARED_AUTH_IMPORT_CLOSURE/],
  [[['a.mjs',"import 'external-package';"]],/SHARED_AUTH_IMPORT_UNSUPPORTED/]
 ])assert.throws(()=>resolve(entries)('a.mjs'),error);
});
test('production resolver loads real protected authentication manifest exports',async()=>{
 const paths=[...sharedOpsAuthFiles,...independentCasBundleFiles];
 assert.equal(new Set(paths).size,39);
 const r=resolve(paths.map(p=>[p,readFileSync(new URL('../'+p,import.meta.url),'utf8')]));
 for(const p of sharedOpsAuthFiles)r(p);
 for(const [p,names] of [
 ['tools/shared-ops-approved-source-readers.mjs',['createProtectedApprovedSourceVerifier']],
 ['tools/shared-ops-install-approval.mjs',['createInstallApprovalContract']],
 ['tools/shared-ops-ledger-backed-installation-collector.mjs',['createLedgerBackedInstallationCollector']],
 ['tools/shared-ops-official-result-reader.mjs',['createOfficialResultReader']],
 ['tools/shared-ops-installation-result-provider.mjs',['createControllerInstallationVerifier','createInstallationPublicationPolicy']],
 ['tools/shared-ops-maintenance-origin.mjs',['createMaintenanceOriginReader']],
 ['tools/shared-ops-maintenance-delivery.mjs',['createMaintenanceDeliveryReader','loadVerifiedControllerNormalizer']]
 ]){const m=await import(r(p));for(const n of names)assert.equal(typeof m[n],'function',p+':'+n);}
});

test('all 39 manifest modules have closed literal import dependencies',()=>{
 const paths=[...sharedOpsAuthFiles,...independentCasBundleFiles];
 assert.equal(sharedOpsAuthFiles.length,20);
 assert.equal(independentCasBundleFiles.length,19);
 assert.equal(new Set(paths).size,39);
 const sources=new Map(paths.map(p=>[p,readFileSync(new URL('../'+p,import.meta.url),'utf8')]));
 const r=createSharedOpsPinnedModuleResolver(sources);
 for(const p of paths){
  assert.doesNotThrow(()=>r(p),p);
  assert.match(r(p),/^data:text\/javascript;base64,/,p);
 }
});

test('protected resolver blocks computed external imports at runtime',async()=>{
 const r=resolve([['a.mjs',"export const dynamic=x=>import(x);"]]);
 const m=await import(r('a.mjs'));
 for(const target of ['data:text/javascript,export default 1','file:///tmp/unpinned.mjs','./missing.mjs','external-package'])
  await assert.rejects(m.dynamic(target),/SHARED_AUTH_IMPORT_UNSUPPORTED/);
});
test('pinned Writer A runtime exposes both restored readonly functions',async()=>{
 const paths=[...sharedOpsAuthFiles,...independentCasBundleFiles];
 const r=resolve(paths.map(p=>[p,readFileSync(new URL('../'+p,import.meta.url),'utf8')]));
 const m=await import(r('tools/independent-cas-watchdog-runtime.mjs'));
 assert.equal(typeof m.readWriterBundleLedgerCandidate,'function');
 assert.equal(typeof m.readAuthenticatedWriterBundleReceiptReadonly,'function');
 assert.equal(m.readWriterBundleLedgerCandidate({run(){throw Error('unavailable')}}),null);
 assert.equal(m.readAuthenticatedWriterBundleReceiptReadonly({}).executionAuthorized,false);
});
test('established generation early failures invoke permanent rejection',()=>{
 const source=readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
 assert.match(source,/const reject=\(\)=>sharedAuthGuard\.reject\(\)/);
 assert.match(source,/if\(!acl\)return reject\(\)/);
 assert.match(source,/if\(!verified\(\)\)return reject\(\)/);
 assert.match(source,/!owner\.nonce\)return reject\(\)/);
 assert.match(source,/const q=auth\.readWriterBundleLedgerCandidate\(\{installed\}\)/);
});

test('production generation latch permits initial unavailable then permanently denies observed drift',()=>{
 const g=createSharedAuthGenerationGuard();
 assert.equal(g.reject(),null);assert.equal(g.poisoned,false);
 assert.equal(g.admit('manifest:nonce:acl'),true);
 assert.equal(g.admit('manifest:nonce:acl'),true);
 assert.equal(g.reject(),null);assert.equal(g.poisoned,true);
 assert.equal(g.admit('manifest:nonce:acl'),false);
});
test('production generation latch rejects each generation component change and ABA restoration',()=>{
 for(const next of ['changed:nonce:acl','manifest:changed:acl','manifest:nonce:changed']){
  const g=createSharedAuthGenerationGuard();assert.equal(g.admit('manifest:nonce:acl'),true);
  assert.equal(g.admit(next),false);assert.equal(g.poisoned,true);
  assert.equal(g.admit('manifest:nonce:acl'),false);
 }
});
test('production generation latch permanently rejects import failure',()=>{
 const g=createSharedAuthGenerationGuard();g.admit('manifest:nonce:acl');
 assert.equal(g.poison(),null);assert.equal(g.admit('manifest:nonce:acl'),false);
});

test('production generation guard denies all in-flight imports after concurrent poison',async()=>{
 const g=createSharedAuthGenerationGuard();assert.equal(g.admit('a'),true);
 let release;const pending=new Promise(r=>{release=r});
 const a=g.complete(pending),b=g.complete(pending);
 assert.equal(g.admit('b'),false);release(Object.freeze({authenticated:true}));
 assert.deepEqual(await Promise.all([a,b]),[null,null]);
 assert.equal(await g.complete(Promise.resolve({authenticated:true})),null);
});
test('production generation guard completes healthy imports and poisons rejected imports',async()=>{
 const g=createSharedAuthGenerationGuard();g.admit('a');
 const value=Object.freeze({authenticated:true});
 assert.equal(await g.complete(Promise.resolve(value)),value);
 assert.equal(await g.complete(Promise.reject(Error('import failure'))),null);
 assert.equal(g.poisoned,true);
 assert.equal(await g.complete(Promise.resolve(value)),null);
});

test('V2 protected closure contains 50 distinct modules and loads publisher export',async()=>{
 const paths=[...sharedOpsAuthFilesV2,...independentCasBundleFiles];
 assert.equal(sharedOpsAuthFilesV2.length,31);
 assert.equal(new Set(paths).size,50);
 const r=resolve(paths.map(p=>[p,readFileSync(new URL('../'+p,import.meta.url),'utf8')]));
 for(const p of paths)assert.doesNotThrow(()=>r(p),p);
 const m=await import(r('tools/shared-ops-watchdog-publisher.mjs'));
 assert.equal(typeof m.createWatchdogSharedOpsPublisher,'function');
 assert.equal(typeof m.createOfficialWriterExecutionReader,'function');
 assert.equal(typeof m.createOfficialWriterExecutionLocator,'function');
});
