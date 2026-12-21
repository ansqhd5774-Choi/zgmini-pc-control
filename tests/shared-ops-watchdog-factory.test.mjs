import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifySharedOpsAuthBeforeImport,loadProtectedSharedOpsAuth,createProtectedWatchdogInstallationCollector,independentCasBundleFiles} from '../tools/runner-watchdog.mjs';
import {sharedOpsAuthFiles} from '../tools/shared-ops-install-approval.mjs';
const source=readFileSync(new URL('../tools/runner-watchdog.mjs',import.meta.url),'utf8');
const digest=b=>createHash('sha256').update(b).digest('hex');
const bytes=Buffer.from('fixture');
function fixture(){
 const manifest={schema:'ZGMINI_SHARED_OPS_AUTH_V1',files:sharedOpsAuthFiles.map(path=>({path,sha256:digest(bytes)}))};
 return {sharedOpsAuthManifest:manifest,sharedOpsAuthManifestSha256:digest(JSON.stringify(manifest))};
}
function io({tamper=false,drift=false,link=false}={}){
 let n=0;
 return {lstatSync(p){const file=/\.mjs$/.test(p);return {isDirectory:()=>!file,isFile:()=>file,isSymbolicLink:()=>file&&link,nlink:1,size:bytes.length,mtimeMs:drift&&file?++n:1,ctimeMs:1,ino:1,dev:1}},readFileSync:()=>tamper?Buffer.from('changed'):bytes};
}
test('Watchdog manifest matches approval order and preserves separate CAS scope',()=>{
 assert.equal(sharedOpsAuthFiles.length,20);assert.equal(independentCasBundleFiles.length,19);
 assert.equal(new Set([...sharedOpsAuthFiles,...independentCasBundleFiles]).size,39);
 assert.deepEqual([...source.match(/const sharedOpsAuthFiles=Object.freeze\(\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]),sharedOpsAuthFiles);
 assert.ok(sharedOpsAuthFiles.includes('controller/report-upload-verified.mjs'));
});
test('Watchdog accepts exact pinned mock manifest',()=>assert.equal(verifySharedOpsAuthBeforeImport(fixture(),io()),true));
test('Watchdog rejects tampered protected bytes',()=>assert.equal(verifySharedOpsAuthBeforeImport(fixture(),io({tamper:true})),false));
test('Watchdog rejects protected file drift and symlink',()=>{assert.equal(verifySharedOpsAuthBeforeImport(fixture(),io({drift:true})),false);assert.equal(verifySharedOpsAuthBeforeImport(fixture(),io({link:true})),false)});
test('Watchdog rejects missing dependency even with recomputed manifest digest',()=>{const f=fixture();f.sharedOpsAuthManifest.files.pop();f.sharedOpsAuthManifestSha256=digest(JSON.stringify(f.sharedOpsAuthManifest));assert.equal(verifySharedOpsAuthBeforeImport(f,io()),false)});
test('non-installed process cannot create protected factory',async()=>{assert.equal(await loadProtectedSharedOpsAuth(),null);await assert.rejects(createProtectedWatchdogInstallationCollector(),/PROTECTED_SHARED_AUTH_UNVERIFIED/)});
test('Factory source binds policy to protected generation and both verifier paths',()=>{assert.match(source,/const authorizePublication=e=>guard\(async\(\)=>policy\(e\)\)/);assert.match(source,/createControllerInstallationVerifier\(\{\.\.\.controllerReadback,authorizePublication\}\)/);assert.match(source,/publicRepositories,now,maxAgeMs,authorizePublication,writerExecutionProviders\}\)/);assert.match(source,/p\.private===false&&p\.id===REPO_ID/);assert.match(source,/if\(await loadProtectedSharedOpsAuth\(\)!==auth\)throw Error\('SHARED_AUTH_GENERATION_DRIFT'\)/)});

test('Writer lane reads use the existing protected generation guard without granting installation',()=>{
 assert.match(source,/writerExecutionProviders\[component\]=input=>guard\(\(\)=>original\(input\)\)/);
 assert.match(source,/locate:input=>guard\(\(\)=>locate\(input\)\)/);
 assert.match(source,/createOfficialWriterExecutionReader:\s*publisher\?\.createOfficialWriterExecutionReader/);
 assert.match(source,/PROTECTED_WRITER_REPOSITORY_POLICY/);
 assert.match(source,/writerExecutionLocators=\{\}/);
});

test('protected Watchdog defaults to authenticated latest Writer locator without caller overrides',()=>{
 assert.match(source,/createOfficialWriterExecutionLocator:\s*publisher\?\.createOfficialWriterExecutionLocator/);
 assert.match(source,/typeof auth\.createOfficialWriterExecutionLocator==='function'\|\|Object\.keys\(writerExecutionLocators\)\.length/);
 assert.match(source,/auth\.createOfficialWriterExecutionLocator\(\{reader:writerReader,component\}\)/);
 assert.match(source,/locate:input=>guard\(\(\)=>locate\(input\)\)/);
 assert.match(source,/writerExecutionProviders\[component\]=input=>guard\(\(\)=>original\(input\)\)/);
});
