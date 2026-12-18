import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createApprovedSourceVerifier} from '../shared-ops-approved-source.mjs';
import {sharedOpsAuthFilesV2 as auth} from '../shared-ops-install-approval.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'),raw=p=>Buffer.from(p),json=o=>Buffer.from(JSON.stringify(o));
function fixture(){
 const cas=Array.from({length:19},(_,i)=>'cas/'+i),paths=[...cas,'tools/runner-watchdog.mjs','watchdog-b/guardian-rotate.vbs',...auth],requestId='12345678-1234-4234-8234-123456789abc',sourceSha='a'.repeat(40),at='2020-01-01T00:00:00Z';
 const a={requestId,sourceSha,sharedOpsAuthSchema:'ZGMINI_SHARED_OPS_AUTH_V2',receiptPathAclSha256:hash('acl'),files:Object.fromEntries(paths.map(p=>[p,hash(raw(p))]))};
 const bundleManifest={schema:'ZGMINI_INDEPENDENT_CAS_BUNDLE_V1',files:cas.map(path=>({path,sha256:a.files[path]}))};
 const manifest={schema:'ZGMINI_SHARED_OPS_AUTH_V2',files:auth.map(path=>({path,sha256:a.files[path]}))};
 const m={approvedTargetSourceSha:sourceSha,sha256:a.files['tools/runner-watchdog.mjs'],upgradedAt:at,independentCasPolicy:{bundleManifest,bundleManifestSha256:hash(json(bundleManifest)),receiptPathAclSha256:a.receiptPathAclSha256},sharedOpsAuthManifest:manifest,sharedOpsAuthManifestSha256:hash(json(manifest))};
 const f={a,m,paths,seen:[],read:p=>raw(p)};
 f.run=()=>{const approvalBytes=json(a),snapshotBytes=json({approval:a}),installBytes=json(m),transitionOwnerBytes=json({schema:'ZGMINI_WATCHDOG_CAS_TRANSITION_V1',requestId,targetSourceSha:sourceSha,approvalSha256:hash(approvalBytes),at}),checkpointBytes=json({schema:'ZGMINI_WATCHDOG_CAS_POSTCHECK_V1',requestId,sourceSha,transitionOwnerSha256:hash(transitionOwnerBytes),snapshotSha256:hash(snapshotBytes),manifestSha256:hash(installBytes),at}),journalBytes=json({schema:'ZGMINI_INDEPENDENT_CAS_INSTALL_RESULT_V1',requestId,sourceSha,status:'PASS',stage:'HEALTHY_AFTER_RELEASE',code:'INDEPENDENT_CAS_INSTALLED_AND_GUARDIAN_ATTESTED',at});
 const g={requestId,mainSha:sourceSha,approvalBytes,snapshotBytes,installBytes,transitionOwnerBytes,checkpointBytes,journalBytes};
 return createApprovedSourceVerifier({independentCasFiles:cas,validateInstallApproval:x=>x,readAuthenticatedGeneration:()=>g,readAuthenticatedSourceFile:({path})=>{f.seen.push(path);return f.read(path);}})({repository:'ansqhd5774-Choi/zgmini-pc-control',sourceSha,installManifestSha256:hash(installBytes),bundleManifestSha256:m.independentCasPolicy.bundleManifestSha256,watchdogSourceSha256:m.sha256});};return f;
}
test('V2 verifies all 44 approved source files',async()=>{const f=fixture();assert.equal(await f.run(),true);assert.deepEqual(f.seen,f.paths);});
test('V2 rejects changed native source',async()=>{const f=fixture();f.read=p=>p===auth.at(-1)?raw('changed'):raw(p);assert.equal(await f.run(),false);});
test('V2 rejects missing source',async()=>{const f=fixture();f.read=p=>p===auth.at(-1)?null:raw(p);assert.equal(await f.run(),false);});
test('V2 rejects manifest digest drift',async()=>{const f=fixture();f.m.sharedOpsAuthManifestSha256=hash('changed');assert.equal(await f.run(),false);});
test('V2 rejects approval pin mismatch',async()=>{const f=fixture();f.a.files[auth.at(-1)]=hash('changed');assert.equal(await f.run(),false);});
test('V2 rejects missing manifest entry with recomputed digest',async()=>{const f=fixture();f.m.sharedOpsAuthManifest.files.pop();f.m.sharedOpsAuthManifestSha256=hash(json(f.m.sharedOpsAuthManifest));assert.equal(await f.run(),false);});
test('V2 rejects absent approval schema',async()=>{const f=fixture();delete f.a.sharedOpsAuthSchema;assert.equal(await f.run(),false);});
