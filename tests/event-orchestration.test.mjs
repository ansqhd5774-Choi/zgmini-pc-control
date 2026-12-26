import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collectChangedFiles,verifyRelativeClosure} from '../orchestration/dependency-and-effect-builder.mjs';
test('A/M raw hashes preserve original bytes',()=>{
 const base='1'.repeat(40),target='2'.repeat(40);
 const gitBuffer=([cmd,...args])=>{
 if(cmd==='diff')return Buffer.from('A\0lib/a.mjs\0M\0lib/b.mjs\0');
 if(cmd==='ls-tree')return Buffer.from('100644 blob '+'3'.repeat(40)+'\t'+args[3]+'\0');
 if(cmd==='show')return Buffer.from(args[0].startsWith(base)?'old\r\n':'new\n');
 throw Error('unexpected git');
 };
 const rows=collectChangedFiles({base,target,gitBuffer});
 const h=s=>createHash('sha256').update(s).digest('hex');
 assert.deepEqual(rows,[{path:'lib/a.mjs',change:'A',beforeSha256:null,afterSha256:h('new\n')},{path:'lib/b.mjs',change:'M',beforeSha256:h('old\r\n'),afterSha256:h('new\n')}]);
});
const check=files=>verifyRelativeClosure({files:[{path:'lib/a.mjs'}],readTarget:p=>Object.hasOwn(files,p)?Buffer.from(files[p]):null});
test('valid circular imports and builtin exports link without evaluation',async()=>{
 const r=await check({'lib/a.mjs':"import {b} from './b.mjs'; import {createHash} from 'node:crypto'; export const a=1; throw Error('never evaluate');",'lib/b.mjs':"import {a} from './a.mjs'; export const b=2;"});
 assert.equal(r.checkedModules,2);assert.equal(r.executionAuthorized,false);
});
test('missing relative module fails',async()=>{await assert.rejects(check({'lib/a.mjs':"import './missing.mjs';"}),/IMPORT_MISSING/);});
test('missing named export fails',async()=>{await assert.rejects(check({'lib/a.mjs':"import {missing} from './b.mjs';",'lib/b.mjs':'export const b=1;'}),/export/);});
test('unknown external package fails closed',async()=>{await assert.rejects(check({'lib/a.mjs':"import 'unverified-package';"}),/EXTERNAL_IMPORT_UNVERIFIED/);});

import {buildPreimageCandidate,buildNativeEffectCandidate,verifyScheduledFixtureDelta,SCHEDULED_FIXTURE_PATH} from '../orchestration/dependency-and-effect-builder.mjs';
import {validatePreimageApproval} from '../controller/preimage-manifest-contract.mjs';
import {validateNativeCoreEffect} from '../writer-b/native-core-release.mjs';
const rows=[{path:'scripts/pc-writer/example.mjs',change:'A',afterSha256:'a'.repeat(64)}];
const manifestPath='approvals/writer-preimage/test-8656.json';
test('preimage candidate validates and altered bytes fail pinned digest',()=>{
 const p=buildPreimageCandidate({rows,manifestPath});
 assert.equal(p.executionAuthorized,false);
 assert.equal(validatePreimageApproval(p.bytes,{expectedSha256:p.sha256,manifestPath}).files.length,1);
 assert.throws(()=>validatePreimageApproval(Buffer.concat([p.bytes,Buffer.from(' ')]),{expectedSha256:p.sha256,manifestPath}),/PREIMAGE_STAGE_MANIFEST_HASH_STOP/);
});
test('native effect candidate validates and malformed hash fails schema',async()=>{
 const p=buildPreimageCandidate({rows,manifestPath});
 const e=await buildNativeEffectCandidate({rows,target:'b'.repeat(40),preimage:{issueNumber:123,requestId:'test-8656-request',manifestPath,manifestSha256:p.sha256,executionSha:'c'.repeat(40)}});
 assert.equal(e.executionAuthorized,false);
 const parsed=JSON.parse(e.bytes);
 assert.equal(validateNativeCoreEffect(parsed).files.length,1);
 parsed.files[0].afterSha256='bad';
 assert.throws(()=>validateNativeCoreEffect(parsed),/WRITER_NATIVE_FILE_SCOPE_STOP/);
});
test('new literal credential keys require scheduled fixture coverage',()=>{
 const file=rows[0].path;
 const run=(fixture)=>verifyScheduledFixtureDelta({rows:[{path:file,change:'M'}],readBase:()=>Buffer.from('env.FSC_API_KEY'),readTarget:p=>Buffer.from(p===SCHEDULED_FIXTURE_PATH?fixture:'env.FSC_API_KEY; env.BOK_API_KEY')});
 assert.equal(run("config.vars={FSC_API_KEY:'local-fixture-not-a-key',BOK_API_KEY:'local-fixture-not-a-key'};").checkedKeys,1);
 assert.throws(()=>run("config.vars={FSC_API_KEY:'local-fixture-not-a-key'};"),/FIXTURE_KEYS_MISSING/);
});

// Exact public fixture declaration from zgmini blob dab9a3e16fc94b2f412c20ba2a180cb129d853fd.
test('actual zgmini scheduled fixture declaration covers both provider keys',()=>{
 const fixture="config.name='zgmini-writer-r3-local';config.vars={FSC_API_KEY:'local-fixture-not-a-key',BOK_API_KEY:'local-fixture-not-a-key'};";
 const result=verifyScheduledFixtureDelta({rows:[{path:'scripts/pc-writer/example.mjs',change:'A'}],readTarget:p=>Buffer.from(p===SCHEDULED_FIXTURE_PATH?fixture:'env.FSC_API_KEY; env.BOK_API_KEY')});
 assert.equal(result.checkedKeys,2);
});

import {extractLiteralEnvironmentKeys} from '../orchestration/dependency-and-effect-builder.mjs';
test('environment destructuring and literal access are recognized',()=>{
 assert.deepEqual(extractLiteralEnvironmentKeys("const {FSC_API_KEY: key,BOK_API_KEY}=env; process.env['OTHER_KEY'];"),['BOK_API_KEY','FSC_API_KEY','OTHER_KEY']);
 assert.throws(()=>extractLiteralEnvironmentKeys('env[key]'),/ENV_COMPUTED_ACCESS_UNVERIFIED/);
});
test('explicit unverified package entry is rejected',async()=>{
 const files={'lib/a.mjs':"import {value} from 'example';",'node_modules/example/index.mjs':"export const value=1; throw Error('never evaluate');"};
 const run=()=>verifyRelativeClosure({files:[{path:'lib/a.mjs'}],readTarget:p=>Buffer.from(files[p]),readPackageEntry:s=>s==='example'?'node_modules/example/index.mjs':null});
 await assert.rejects(run(),/UNVERIFIED_PACKAGE_ENTRY_FORBIDDEN/);
});

import {gzipSync} from 'node:zlib';
function lockedFixture({meta={},source='export const value=1;',registered=true,tamper=false,version='1.0.0'}={}){
 const entries={'package.json':JSON.stringify({name:'example',version:'1.0.0',type:'module',exports:{import:'./index.js'},...meta}),'index.js':source};
 const chunks=[];
 for(const [name,value] of Object.entries(entries)){
  const bytes=Buffer.from(value),h=Buffer.alloc(512);
  h.write('package/'+name);h.write(bytes.length.toString(8).padStart(11,'0'),124);h[156]=48;
  chunks.push(h,bytes,Buffer.alloc((512-bytes.length%512)%512));
 }
 const archive=gzipSync(Buffer.concat([...chunks,Buffer.alloc(1024)]));
 return {packageJson:JSON.stringify({dependencies:registered?{example:'1.0.0'}:{}}),lockfile:JSON.stringify({lockfileVersion:3,packages:{'node_modules/example':{version,integrity:'sha512-'+createHash('sha512').update(archive).digest('base64')}}}),readArchive:()=>tamper?Buffer.concat([archive,Buffer.from('x')]):archive};
}
const lockedCheck=options=>verifyRelativeClosure({files:[{path:'lib/a.mjs'}],readTarget:p=>p==='lib/a.mjs'?Buffer.from("import {value} from 'example';"):null,lockedPackages:lockedFixture(options)});
test('locked exports and main resolve verified archive bytes',async()=>{
 assert.equal((await lockedCheck()).status,'PASS');
 assert.equal((await lockedCheck({meta:{exports:undefined,main:'index.js'}})).status,'PASS');
});
test('tampered package archive is rejected',async()=>{await assert.rejects(lockedCheck({tamper:true}),/PACKAGE_INTEGRITY_MISMATCH/);});
test('unregistered package is rejected',async()=>{await assert.rejects(lockedCheck({registered:false}),/PACKAGE_UNREGISTERED/);});
test('locked package missing named export is rejected',async()=>{await assert.rejects(lockedCheck({source:'export const other=1;'}),/export/);});
test('locked version and module type mismatch are rejected',async()=>{
 await assert.rejects(lockedCheck({version:'2.0.0'}),/PACKAGE_VERSION_MISMATCH/);
 await assert.rejects(lockedCheck({meta:{type:'commonjs'}}),/PACKAGE_TYPE_UNSUPPORTED/);
});

test('relative node_modules access cannot bypass lock verification',async()=>{
 await assert.rejects(check({'lib/a.mjs':"import '../node_modules/example/index.mjs';",'node_modules/example/index.mjs':'export const value=1;'}),/EXTERNAL_IMPORT_UNVERIFIED/);
});

import {readFileSync} from 'node:fs';
import {createLockedPackageReader} from '../orchestration/package-integrity.mjs';
test('real hyparquet archive matches zgmini lock and named exports', {skip:!process.env.HYPARQUET_TEST_ARCHIVE}, async()=>{
 const archive=readFileSync(process.env.HYPARQUET_TEST_ARCHIVE);
 // Exact dependency and lock entry from zgmini blobs b45162295d38683d9d8014b9db501ecc8d7a2614 / b837dd47e4f8cb210ce9e31b06c8662a12dd5ffa.
 const pin={"version":"1.31.2","resolved":"https://registry.npmjs.org/hyparquet/-/hyparquet-1.31.2.tgz","integrity":"sha512-dpVTCGkPPIdfDExa7YZGaJpuBTmLFDKGeZ6meHUj1mz/Q3qmaQHGLLqCyPBkQjfxrYNb08YTax682qeGO+zkVA==","license":"MIT"};
 assert.equal('sha512-'+createHash('sha512').update(archive).digest('base64'),pin.integrity);
 const lockedPackages={packageJson:JSON.stringify({dependencies:{hyparquet:"1.31.2"}}),lockfile:JSON.stringify({lockfileVersion:3,packages:{'node_modules/hyparquet':pin}}),readArchive:()=>archive};
 const reader=createLockedPackageReader(lockedPackages);
 assert.ok(reader.read(reader.resolve('hyparquet')).length>0);
 const run=name=>verifyRelativeClosure({files:[{path:'lib/a.mjs'}],readTarget:()=>Buffer.from('import {'+name+'} from "hyparquet";'),lockedPackages});
 assert.equal((await run('parquetRead')).status,'PASS');
 await assert.rejects(run('nonexistent8656Export'),/export/);
 console.log('PASS: real hyparquet 1.31.2 SHA512 and named export');
});

import {verifyControllerObservation,recoverInstallationReadback} from '../orchestration/installation-evidence.mjs';
function observationFixture(){
 const targetControllerSha='a'.repeat(40),coreSha='b'.repeat(40),requestId='test-8656-install',completedAt='2026-12-25T10:00:00Z',at='2026-12-25T10:01:00Z',code='APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED';
 const item=(id,value)=>({id,status:'VALID',value});
 return {expected:{targetControllerSha,coreSha,requestId,marketStatus:'PASS'},receipt:{status:'SUCCEEDED',requestId,completedAt,result:{actualControllerSha:targetControllerSha,code}},now:Date.parse(at),items:[
 item(2,at),item(5,{repository:'ansqhd5774-Choi/zgmini-pc-control',scope:'INSTALLED',installedSha:targetControllerSha}),
 item(15,{requestId,status:'SUCCEEDED',code,installedSha:targetControllerSha,completedAt}),
 item(18,{controller:{state:'VERIFIED',checked:3,matched:3,mismatched:0},coreReleaseDirPresent:true,receiverStatusPresent:true}),
 item(8,{repository:'ansqhd5774-Choi/zgmini',coreReleaseSha:coreSha,lastCompletedCheckoutSha:coreSha,lastCompletedAt:at,publicationExit:0,marketStatus:'PASS',marketValidationIssues:[],marketFailures:[]})]};
}
test('matching installation and fresh operational evidence are advisory only',()=>{
 const r=verifyControllerObservation(observationFixture());assert.equal(r.status,'CONTROLLER_OBSERVATION_VERIFIED');assert.equal(r.executionAuthorized,false);assert.equal(r.coreFileIntegrityVerified,false);
});
test('request readback and failed installation cannot prove success',()=>{
 for(const status of ['REQUEST_READBACK_VERIFIED','FAILED','BLOCKED']){const f=observationFixture();f.receipt.status=status;assert.throws(()=>verifyControllerObservation(f),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);}
});
test('tampered request ID or installed SHA is rejected',()=>{
 const f=observationFixture();f.receipt.requestId='foreign';assert.throws(()=>verifyControllerObservation(f),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);
 const g=observationFixture();g.items.find(x=>x.id===5).value.installedSha='c'.repeat(40);assert.throws(()=>verifyControllerObservation(g),/OBSERVATION_INSTALLED_SHA_MISMATCH/);
});
test('duplicate and stale observations are rejected',()=>{
 const f=observationFixture();f.items.push(f.items[0]);assert.throws(()=>verifyControllerObservation(f),/OBSERVATION_ITEM_INVALID/);
 const g=observationFixture();g.now+=900001;assert.throws(()=>verifyControllerObservation(g),/OBSERVATION_STALE/);
});
test('integrity and publication failures block observation',()=>{
 const f=observationFixture();f.items.find(x=>x.id===18).value.controller.mismatched=1;assert.throws(()=>verifyControllerObservation(f),/OBSERVATION_INTEGRITY_FAILED/);
 const g=observationFixture();g.items.find(x=>x.id===8).value.publicationExit=1;assert.throws(()=>verifyControllerObservation(g),/OBSERVATION_PUBLICATION_FAILED/);
});
test('foreign submission receipt is blocked before any recovery port',async()=>{
 await assert.rejects(recoverInstallationReadback({expected:{body:'a'},receipt:{expected:{body:'b'}},findIssues:()=>assert.fail('unexpected read')}),/INSTALLATION_RECEIPT_SCOPE_MISMATCH/);
});

import {readSharedObservation} from '../orchestration/installation-evidence.mjs';
const actualSnapshot="<!-- shared-ops-snapshot:start -->\n<!-- shared-ops-meta:8becbc5623ed7f39ae6838e0c1e6badc8ef7f8fd71259b24c482c0ccd6ebb229:2026-12-25T10:36:00.185Z -->\n**상태: VALID** (VALID 31 / STALE 0 / UNKNOWN 0 · 단일 게시자: 운영 PC 읽기 전용)\n\n1. 저장소 목록 및 접근 경로 — VALID — [{\"repository\":\"ansqhd5774-Choi/zgmini\",\"url\":\"https://github.com/ansqhd5774-Choi/zgmini\"},{\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"url\":\"https://github.com/ansqhd5774-Choi/zgmini-pc-control\"}] — 출처 \"pc-local-publisher\" — 관측 2026-12-25T10:36:00.185Z\n2. 최종 갱신 시각 — VALID — \"2026-12-25T10:36:00.185Z\" — 출처 \"pc-local-publisher\" — 관측 2026-12-25T10:36:00.185Z\n3. 정보 최신성 및 유효 상태 — VALID — \"VALID\" — 출처 \"pc-local-publisher\" — 관측 2026-12-25T10:36:00.185Z\n4. 저장소별 최종 Main SHA — VALID — {\"ansqhd5774-Choi/zgmini\":\"25ae09a0bdf867150e25d332f0cc78c049bd8817\",\"ansqhd5774-Choi/zgmini-pc-control\":\"c72fa76ad593be78016d91d07d4e23216292e745\"} — 출처 \"github-api\" — 관측 2026-12-25T10:36:00.185Z\n5. 최종 운영 Controller SHA — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"installedSha\":\"f688bcf688e3af342d73a62f24ea74494fdc5730\",\"scope\":\"INSTALLED\"} — 출처 \"pc:host.json\" — 관측 2026-12-25T10:36:00.185Z\n6. Writer A 인증 실행 소스 SHA — VALID — {\"legacyConfigSource\":\"72e78ff9fa311840b573973198db2a48fdda76ad\",\"controllerSourceSha\":\"f688bcf688e3af342d73a62f24ea74494fdc5730\"} — 출처 \"pc:config.json+host.json\" — 관측 2026-12-25T10:36:00.185Z\n7. Writer B 인증 실행 소스 SHA — VALID — {\"requestId\":\"25350000-2535-4e7c-9a51-202612250018\",\"manifestSha256\":\"564b5330f1b7a9ec839f60ec4621e11412f6c033c8be091ec18d18d33ea7a23f\",\"receiverStatus\":\"PUBLIC_SOURCE_ONLY\"} — 출처 \"pc:config.json+RECEIVER_STATUS.json\" — 관측 2026-12-25T10:36:00.185Z\n8. 최종 운영 Core SHA — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini\",\"coreReleaseSha\":\"7557450c7e22b6e688bd81d5430446a1855a248a\",\"lastCompletedCheckoutSha\":\"7557450c7e22b6e688bd81d5430446a1855a248a\",\"lastCompletedStatus\":\"COMPLETE\",\"lastCompletedAt\":\"2026-12-25T10:29:34.724Z\",\"collectionStatus\":\"COMPLETE\",\"publicationExit\":0,\"marketStatus\":\"VERIFIED\",\"marketValidationIssues\":[],\"marketFailures\":[]} — 출처 \"pc:config.json+local-core-completed-last-run.json+local-writer-last-run.json\" — 관측 2026-12-25T10:36:00.185Z\n9. Controller·Core 이전 운영 설치 SHA — VALID — {\"previousControllerSha\":null,\"previousCoreSha\":\"d964ee813301808944dc2fa004ce8e0fb55e50ff\"} — 출처 \"pc:core-releases+maintenance-requests\" — 관측 2026-12-25T10:36:00.185Z\n10. Main과 운영 설치 SHA 일치 여부 — VALID — {\"controllerMatchesMain\":false,\"coreMatchesMain\":false} — 출처 \"compare:github+pc\" — 관측 2026-12-25T10:36:00.185Z\n11. Main과 운영 설치 SHA의 커밋 계보 — VALID — {\"controller\":\"OVERLAY_RELEASE\",\"core\":\"OVERLAY_RELEASE\"} — 출처 \"github-compare\" — 관측 2026-12-25T10:36:00.185Z\n12. 운영 미반영 커밋 수 — VALID — {\"controllerAheadBy\":\"OVERLAY_RELEASE_N_A\",\"coreAheadBy\":\"OVERLAY_RELEASE_N_A\"} — 출처 \"github-compare\" — 관측 2026-12-25T10:36:00.185Z\n13. 운영 미반영 변경 파일 목록 — VALID — {\"controllerChangedFileCount\":null,\"controllerSampleFiles\":[],\"coreChangedFileCount\":null,\"coreSampleFiles\":[]} — 출처 \"github-compare\" — 관측 2026-12-25T10:36:00.185Z\n14. 운영 구성요소별 버전 차이 — VALID — {\"Controller\":{\"main\":\"c72fa76ad593be78016d91d07d4e23216292e745\",\"installed\":\"f688bcf688e3af342d73a62f24ea74494fdc5730\",\"status\":\"OVERLAY_RELEASE\"},\"Core\":{\"main\":\"25ae09a0bdf867150e25d332f0cc78c049bd8817\",\"installed\":\"7557450c7e22b6e688bd81d5430446a1855a248a\",\"status\":\"OVERLAY_RELEASE\"},\"Watchdog\":{\"installed\":\"62286ee32131964e403599dfcdec0991150ee2fb\",\"upgradedAt\":\"2026-12-24T03:00:51.946Z\",\"recoveryLaneSha\":\"0f8c6fd3be0dace3b2c27d24b1a761bc9adec55d\",\"pinnedControllerSha\":\"6cfc073616078b61c7bcc25e27aecae35e9f0a27\"}} — 출처 \"compare:github+pc+watchdog\" — 관측 2026-12-25T10:36:00.185Z\n15. 최신 공통 운영 설치 검증 결과 — VALID — {\"requestId\":\"pc-25350000-2535-4e7c-9a51-202612251925\",\"status\":\"SUCCEEDED\",\"code\":\"BUNDLE_REGISTERED\",\"installedSha\":\"f688bcf688e3af342d73a62f24ea74494fdc5730\",\"completedAt\":\"2026-12-25T10:33:27.544Z\"} — 출처 \"pc:maintenance-requests\" — 관측 2026-12-25T10:36:00.185Z\n16. 최신 공통 운영 사후검증 결과 — VALID — {\"issue\":8664,\"status\":\"PASS\",\"code\":\"CORE_READONLY_DIAGNOSIS\",\"observedAt\":\"2026-12-25T10:23:29Z\"} — 출처 \"github-issues\" — 관측 2026-12-25T10:36:00.185Z\n17. 공통 보호 대상 및 보호 상태 — VALID — [{\"name\":\"ZGMINI-PC-Local-Core\",\"present\":true,\"enabled\":true},{\"name\":\"ZGMINI-PC-Local-Korea\",\"present\":true,\"enabled\":false},{\"name\":\"ZGMINI-PC-CNN-Minute\",\"present\":true,\"enabled\":true},{\"name\":\"ZGMINI-PC-Configured-Themes\",\"present\":true,\"enabled\":true},{\"name\":\"ZGMINI-PC-US-Breadth-R1\",\"present\":true,\"enabled\":true}] — 출처 \"pc:scheduled-tasks\" — 관측 2026-12-25T10:36:00.185Z\n18. 공통 운영 구성요소 무결성 — VALID — {\"controller\":{\"key\":\"controller\",\"state\":\"VERIFIED\",\"checked\":167,\"matched\":167,\"mismatched\":0},\"coreReleaseDirPresent\":true,\"receiverStatusPresent\":true} — 출처 \"pc:sha256-verify\" — 관측 2026-12-25T10:36:00.185Z\n19. 공통 운영 구성요소 호환성 — VALID — {\"nodeVersion\":\"v24.19.0\",\"ghCli\":\"gh version 2.102.0 (2026-09-30)\",\"hostSchema\":\"ZGMINI_PC_HOST_V1\",\"receiverListening\":false,\"supervisorActive\":true,\"watchdogPid\":34040,\"watchdogState\":\"HEALTHY\",\"watchdogStartedAt\":\"2026-12-24T03:01:01.484Z\",\"controllerHostUpdatedAt\":\"2026-12-25T10:33:24.904Z\",\"watchdogPredatesControllerInstall\":true} — 출처 \"pc:runtime-check\" — 관측 2026-12-25T10:36:00.185Z\n20. 진행 중인 공통 설치 — VALID — {\"activeInstallProcessCount\":0} — 출처 \"pc:processes\" — 관측 2026-12-25T10:36:00.185Z\n21. 진행 중인 공통 복구 — VALID — {\"activeRecoveryProcessCount\":0} — 출처 \"pc:processes\" — 관측 2026-12-25T10:36:00.185Z\n22. 공통 설치 및 자원 잠금 상태 — VALID — {\"lockCount\":13,\"locks\":[\"cleanup-r10-lock-diagnostic.json\",\"local-cycle.lock.interrupted-1792113009856\",\"local-cycle.lock.interrupted-1792119303361\",\"local-cycle.lock.interrupted-1792126501919\",\"local-cycle.lock.interrupted-1792131908877\",\"local-cycle.lock.interrupted-1794538504298\",\"local-cycle.lock.interrupted-1794967520329\",\"local-cycle.lock.interrupted-1795214232581\",\"local-cycle.lock.interrupted-1796419759374\",\"local-cycle.lock.interrupted-1797400629811\",\"local-sector-fear-greed-r21346-prospective-lock-readiness.json\",\"local-sector-fear-greed-r21346-prospective-lock-readiness.txt\",\"ZGMINI-sector-fear-greed-r21346-prospective-lock-readiness-log.txt\"]} — 출처 \"pc:locks\" — 관측 2026-12-25T10:36:00.185Z\n23. 공통 시스템 장애 — VALID — {\"apiConnectionHealth\":\"unknown\",\"alpacaPresent\":false,\"receiverStatus\":\"PUBLIC_SOURCE_ONLY\"} — 출처 \"live-api+pc\" — 관측 2026-12-25T10:36:00.185Z\n24. 공통 운영 제한 사항 — VALID — {\"mutationsEnabled\":false,\"maxHeavyJobs\":1,\"minimumFreeMiBForHeavy\":1536,\"sharedOpsSinglePublisher\":\"PC_LOCAL_TASK_ZGMINI-Shared-Ops-8074\"} — 출처 \"pc:config/operations.json\" — 관측 2026-12-25T10:36:00.185Z\n25. 공통 실행 환경 가용 상태 — VALID — {\"freeRamBucketGB\":9,\"totalRamGB\":31.7,\"ollamaUp\":true,\"aiRouterUp\":true,\"runnerListeners\":7} — 출처 \"pc:os+ports\" — 관측 2026-12-25T10:36:00.185Z\n26. 최신 공통 작업 지침 버전 및 경로 — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"path\":\"AGENTS.md\",\"revision\":\"c72fa76ad593be78016d91d07d4e23216292e745\",\"blobSha\":\"aa8d551a2795402396dc5a33cdcfb1edbdeaf1c4\"} — 출처 \"github-api\" — 관측 2026-12-25T10:36:00.185Z\n27. 최신 공통 운영 정책 버전 및 경로 — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"path\":\"docs/PC_AUTOMATION_STANDARD.md\",\"revision\":\"c72fa76ad593be78016d91d07d4e23216292e745\",\"blobSha\":\"fe34f28d660d9ac4b93402c7301579b73497e026\"} — 출처 \"github-api\" — 관측 2026-12-25T10:36:00.185Z\n28. 현재 사용 가능한 공식 Operation — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"path\":\"config/operations.json\",\"revision\":\"c72fa76ad593be78016d91d07d4e23216292e745\",\"blobSha\":\"4b73eddd244fd0fd41ee0f5f37dd87eae48e4831\",\"operationCount\":91} — 출처 \"github-api+pc\" — 관측 2026-12-25T10:36:00.185Z\n29. 현재 사용 가능한 공통 스킬 — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"path\":\"skills/SKILL_INDEX.json\",\"revision\":\"c72fa76ad593be78016d91d07d4e23216292e745\",\"blobSha\":\"7d619991b68bc7284efd94e39ccfeb86bb2f1bef\",\"skillCount\":24} — 출처 \"github-api\" — 관측 2026-12-25T10:36:00.185Z\n30. 공식 실행 및 결과 회수 경로 — VALID — {\"repository\":\"ansqhd5774-Choi/zgmini-pc-control\",\"path\":\"docs/operations/controller-operation-runbook.md\",\"revision\":\"c72fa76ad593be78016d91d07d4e23216292e745\",\"blobSha\":\"c5fe5dc56c86c3bf08279e3d7bbffdf12225bb8e\"} — 출처 \"github-api\" — 관측 2026-12-25T10:36:00.185Z\n31. 공통 운영 원장 및 검증 증거 경로 — VALID — {\"ledgerRoot\":\"https://github.com/ansqhd5774-Choi/zgmini-pc-control/tree/main/results\",\"singlePublisherPath\":\"E:\\\\ZGmini\\\\automation\\\\shared-ops-8074\\\\shared-ops-pc-local-publisher.mjs\",\"scheduledTask\":\"ZGMINI-Shared-Ops-8074\"} — 출처 \"pc-local-publisher\" — 관측 2026-12-25T10:36:00.185Z\n<!-- shared-ops-snapshot:end -->";
test('actual shared issue snapshot hash and tamper rejection',async()=>{
 const read=body=>readSharedObservation(async()=>({number:8074,user:{id:327938088},body}));
 const result=await read(actualSnapshot);assert.equal(result.items.length,31);
 await assert.rejects(read(actualSnapshot.replace('최종 운영 Controller SHA','changed title')),/OBSERVATION_HASH_MISMATCH/);
});

import {readInstallationSuccessReceipt} from '../orchestration/installation-evidence.mjs';
import {createHash as receiptHash} from 'node:crypto';
function receiptFixture(status='SUCCEEDED'){
 const expected={requestId:'test-8656-install',targetControllerSha:'a'.repeat(40)};
 const receipt={requestId:expected.requestId,status,completedAt:'2026-12-25T10:00:00Z',result:{actualControllerSha:expected.targetControllerSha,code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED'}};
 const bytes=Buffer.from(JSON.stringify(receipt));
 const location={repository:'ansqhd5774-Choi/zgmini-pc-control',path:'results/maintenance-test-8656-install.json',commitSha:'b'.repeat(40),sha256:receiptHash('sha256').update(bytes).digest('hex')};
 return {expected,location,readBytes:async(repo,path,ref)=>{assert.deepEqual([repo,path,ref],[location.repository,location.path,location.commitSha]);return bytes;}};
}
test('installation receipt reader binds immutable location and original bytes',async()=>{
 const f=receiptFixture();assert.equal((await readInstallationSuccessReceipt(f)).requestId,f.expected.requestId);
});
test('installation receipt reader rejects changed bytes and invalid location',async()=>{
 const f=receiptFixture();f.location.sha256='c'.repeat(64);await assert.rejects(readInstallationSuccessReceipt(f),/INSTALLATION_RECEIPT_HASH_MISMATCH/);
 const g=receiptFixture();g.location.commitSha='main';await assert.rejects(readInstallationSuccessReceipt(g),/INSTALLATION_RECEIPT_LOCATION_INVALID/);
});
test('installation receipt reader rejects failed or foreign success receipt',async()=>{
 await assert.rejects(readInstallationSuccessReceipt(receiptFixture('FAILED')),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);
 const f=receiptFixture();f.expected.targetControllerSha='c'.repeat(40);await assert.rejects(readInstallationSuccessReceipt(f),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);
});

import {verifyInstalledCoreFiles} from '../orchestration/installation-evidence.mjs';
function coreIntegrityFixture(){
 const bytes=Buffer.from('export const value=1;\n'),installedCoreSha='b'.repeat(40);
 const effect={schema:'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1',mode:'ACTIVATE',sourceRepository:'ansqhd5774-Choi/zgmini',candidateSourceSha:installedCoreSha,preimageIssueNumber:123,preimageRequestId:'test-8656-request',preimageManifestPath:'approvals/writer-preimage/test-8656.json',preimageManifestSha256:'a'.repeat(64),preimageExecutionSha:'c'.repeat(40),files:[{path:'lib/test-8656.mjs',change:'A',afterSha256:receiptHash('sha256').update(bytes).digest('hex')}]};
 const effectBytes=Buffer.from(JSON.stringify(effect));
 return {effectBytes,approvedEffectSha256:receiptHash('sha256').update(effectBytes).digest('hex'),installedCoreSha,readInstalledBytes:async(path,ref)=>{assert.equal(path,effect.files[0].path);assert.equal(ref,installedCoreSha);return bytes;}};
}
test('installed Core bytes match pinned approved effect',async()=>{
 const result=await verifyInstalledCoreFiles(coreIntegrityFixture());assert.equal(result.checked,1);assert.equal(result.executionAuthorized,false);
});
test('changed or missing installed Core bytes fail closed',async()=>{
 for(const bytes of [Buffer.from('changed'),null]){const f=coreIntegrityFixture();f.readInstalledBytes=async()=>bytes;await assert.rejects(verifyInstalledCoreFiles(f),/CORE_INSTALLED_FILE_HASH_MISMATCH/);}
});
test('tampered effect digest or installed source fails before file read',async()=>{
 const f=coreIntegrityFixture();f.approvedEffectSha256='d'.repeat(64);f.readInstalledBytes=()=>assert.fail('unexpected read');await assert.rejects(verifyInstalledCoreFiles(f),/CORE_EFFECT_HASH_MISMATCH/);
 const g=coreIntegrityFixture();g.installedCoreSha='d'.repeat(40);g.readInstalledBytes=()=>assert.fail('unexpected read');await assert.rejects(verifyInstalledCoreFiles(g),/CORE_EFFECT_SCOPE_MISMATCH/);
});

import {recoverInstallationReadback as recoverExistingInstallation} from '../orchestration/installation-evidence.mjs';
function recoveryFixture(){
 const expected={repository_full_name:'ansqhd5774-Choi/zgmini-pc-control',title:'pc-controller-update',labels:['pc-maintenance'],body:JSON.stringify({schema:'ZGMINI_PC_MAINTENANCE_REQUEST_V1',requestId:'pc-update-86560000-8656-4e7c-9a51-202612250001',chatId:'chat-86560000-8656-4e7c-9a51-202612250001',operation:'controller-update',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',targetControllerSha:'b'.repeat(40),approvalManifestSha256:'a'.repeat(64)})};
 const receipt={schema:'ZGMINI_MAINTENANCE_SUBMISSION_V1',phase:'CREATING',expected,issueNumber:null};
 const issue={number:123,title:expected.title,body:expected.body,user:{login:'ansqhd5774-Choi'},state:'closed',labels:[{name:'pc-maintenance'}]};
 return {expected,receipt,issue};
}
test('uncertain submission recovers original request without repost',async()=>{
 const f=recoveryFixture();let saved;
 const result=await recoverExistingInstallation({...f,findIssues:async()=>[f.issue],readIssue:async()=>f.issue,saveReceipt:async r=>{saved=r;},createIssue:()=>assert.fail('repost forbidden')});
 assert.equal(result.status,'REQUEST_READBACK_VERIFIED');assert.equal(result.issueNumber,123);assert.equal(saved.issueNumber,123);assert.equal(result.executionAuthorized,false);
});
test('duplicate matching requests stop without repost',async()=>{
 const f=recoveryFixture();const result=await recoverExistingInstallation({...f,findIssues:async()=>[f.issue,{...f.issue,number:124}],readIssue:()=>assert.fail('ambiguous read'),saveReceipt:async()=>{},createIssue:()=>assert.fail('repost forbidden')});
 assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.executionAuthorized,false);
});
test('missing original request stops without repost',async()=>{
 const f=recoveryFixture();const result=await recoverExistingInstallation({...f,findIssues:async()=>[],readIssue:()=>assert.fail('missing read'),saveReceipt:async()=>{},createIssue:()=>assert.fail('repost forbidden')});
 assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.executionAuthorized,false);
});

import {readInstallationSuccessReceipt as readPublishedReceipt} from '../orchestration/installation-evidence.mjs';
test('actual published maintenance result 8398 preserves missing completion time',async()=>{
 const bytes=Buffer.from("{\n  \"schema\": \"ZGMINI_PC_MAINTENANCE_RESULT_V1\",\n  \"requestId\": \"pc-update-24900000-2490-4e7c-9a51-202612230007\",\n  \"targetControllerSha\": \"0e880de6a37722ebdc57e24eed42e983b575194c\",\n  \"status\": \"SUCCEEDED\",\n  \"code\": \"APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED\",\n  \"lastPass\": \"PASS\",\n  \"firstFail\": \"NONE\",\n  \"actualControllerSha\": \"0e880de6a37722ebdc57e24eed42e983b575194c\",\n  \"recoverySha\": null,\n  \"protectedStateUnchanged\": true,\n  \"workflowEnabled\": true,\n  \"supervisorIdleWait\": {\n    \"retryCount\": 0,\n    \"elapsedMs\": 5185,\n    \"observedBusy\": false\n  }\n}\n");
 const raw=JSON.parse(bytes);
 const expected={requestId:raw.requestId,targetControllerSha:raw.targetControllerSha};
 const location={repository:'ansqhd5774-Choi/zgmini-pc-control',path:'results/maintenance-pc-update-24900000-2490-4e7c-9a51-202612230007.json',commitSha:'a'.repeat(40),sha256:receiptHash('sha256').update(bytes).digest('hex')};
 const result=await readPublishedReceipt({expected,location,readBytes:async()=>bytes});
 assert.equal(result.result.actualControllerSha,expected.targetControllerSha);
 assert.equal(result.completedAt,null);
 for(const patch of [{protectedStateUnchanged:false},{workflowEnabled:false},{targetControllerSha:'b'.repeat(40)}]){
  const changed=Buffer.from(JSON.stringify({...raw,...patch}));
  await assert.rejects(readPublishedReceipt({expected,location:{...location,sha256:receiptHash('sha256').update(changed).digest('hex')},readBytes:async()=>changed}),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);
 }
});

import {verifySelectedCoreEffect} from '../orchestration/installation-evidence.mjs';
function selectedInventoryFixture(){
 const f=coreIntegrityFixture(),effect=JSON.parse(f.effectBytes.toString()),manifestSha256='e'.repeat(64);
 const files=effect.files.map(x=>({path:x.path,sha256:x.afterSha256,size:22}));
 const local={status:'PASS',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha:f.installedCoreSha,manifestSha256,files,fileCount:files.length};
 const rehash=()=>{local.fileCount=local.files.length;local.inventorySha256=receiptHash('sha256').update(JSON.stringify(local.files)).digest('hex');};
 rehash();
 const selected={status:'VERIFIED',sourceSha:f.installedCoreSha,manifestSha256};
 return {args:{...f,readSnapshot:opts=>{assert.deepEqual(opts,{includeInventory:true});return {nativeCore:{status:'PASS',selected},selectedReleaseInventory:local};}},local,selected,rehash};
}
test('selected Core inventory matches approved Effect without active-process claim',()=>{
 const f=selectedInventoryFixture(),result=verifySelectedCoreEffect(f.args);
 assert.equal(result.checked,1);assert.equal(result.selectionScope,'SELECTED_NOT_ACTIVE_PROCESS');assert.equal(result.executionAuthorized,false);
});
test('selected Core inventory rejects tampered digest and mismatching file hash',()=>{
 const f=selectedInventoryFixture();f.local.files[0].sha256='f'.repeat(64);
 assert.throws(()=>verifySelectedCoreEffect(f.args),/CORE_SELECTED_INVENTORY_UNVERIFIED/);
 f.rehash();assert.throws(()=>verifySelectedCoreEffect(f.args),/CORE_INSTALLED_FILE_HASH_MISMATCH/);
});
test('selected Core inventory rejects missing Effect file and duplicate path',()=>{
 const f=selectedInventoryFixture();f.local.files=[];f.rehash();assert.throws(()=>verifySelectedCoreEffect(f.args),/CORE_INSTALLED_FILE_HASH_MISMATCH/);
 const g=selectedInventoryFixture();g.local.files.push({...g.local.files[0],path:g.local.files[0].path.toUpperCase()});g.rehash();assert.throws(()=>verifySelectedCoreEffect(g.args),/CORE_SELECTED_INVENTORY_INVALID/);
});
test('selected Core inventory rejects manifest or source identity mismatch',()=>{
 const f=selectedInventoryFixture();f.selected.manifestSha256='f'.repeat(64);assert.throws(()=>verifySelectedCoreEffect(f.args),/CORE_SELECTED_INVENTORY_UNVERIFIED/);
 const g=selectedInventoryFixture();g.selected.sourceSha='f'.repeat(40);assert.throws(()=>verifySelectedCoreEffect(g.args),/CORE_SELECTED_INVENTORY_UNVERIFIED/);
});

import {verifyOperationalInstallation,verifyPublishedInstallationObservation} from '../orchestration/installation-evidence.mjs';
function operationalFixture(){
 const f=selectedInventoryFixture(),coreSha=f.args.installedCoreSha,targetControllerSha='a'.repeat(40),requestId='pc-update-86560000-8656-4e7c-9a51-202612250001';
 const completedAt='2026-12-25T10:00:00Z',observedAt='2026-12-25T10:05:00Z';
 const raw={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId,targetControllerSha,actualControllerSha:targetControllerSha,status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',lastPass:'PASS',firstFail:'NONE',protectedStateUnchanged:true,workflowEnabled:true};
 const bytes=Buffer.from(JSON.stringify(raw)),items=Array.from({length:31},(_,i)=>({id:i+1,title:'fixture '+(i+1),status:'VALID',value:null}));
 const set=(id,value)=>{items[id-1].value=value;};
 set(2,observedAt);set(5,{repository:'ansqhd5774-Choi/zgmini-pc-control',scope:'INSTALLED',installedSha:targetControllerSha});
 set(8,{repository:'ansqhd5774-Choi/zgmini',coreReleaseSha:coreSha,lastCompletedCheckoutSha:coreSha,lastCompletedAt:completedAt,publicationExit:0,marketStatus:'VERIFIED',marketValidationIssues:[],marketFailures:[]});
 set(15,{requestId,status:'SUCCEEDED',code:raw.code,installedSha:targetControllerSha,completedAt});
 set(18,{controller:{state:'VERIFIED',checked:1,matched:1,mismatched:0},coreReleaseDirPresent:true,receiverStatusPresent:true});
 const readIssue=async()=>{const digest=receiptHash('sha256').update(JSON.stringify(items.filter(x=>x.id!==2))).digest('hex');return {number:8074,user:{id:327938088},body:'<!-- shared-ops-snapshot:start -->\n<!-- shared-ops-meta:'+digest+':'+observedAt+' -->\n'+items.map(x=>x.id+'. '+x.title+' — '+x.status+' — '+JSON.stringify(x.value)+' — 출처 "pc-local-publisher" — 관측 '+observedAt).join('\n')+'\n<!-- shared-ops-snapshot:end -->'};};
 const snapshot=f.args.readSnapshot({includeInventory:true});snapshot.nativeCore.active={verified:true,sourceSha:coreSha};snapshot.nativeCore.selectedDiffersFromActive=false;
 return {items,snapshot,args:{...f.args,expected:{requestId,targetControllerSha,coreSha,marketStatus:'VERIFIED'},location:{repository:'ansqhd5774-Choi/zgmini-pc-control',commitSha:'c'.repeat(40),path:'results/maintenance-fixture.json',sha256:receiptHash('sha256').update(bytes).digest('hex')},readBytes:async()=>bytes,readIssue,now:Date.parse(observedAt),readSnapshot:()=>snapshot}};
}
test('published receipt completion binds to existing observation and verified active Core',async()=>{
 const f=operationalFixture(),result=await verifyOperationalInstallation(f.args);
 assert.equal(result.completedAt,f.items[14].value.completedAt);assert.equal(result.coreFileIntegrityVerified,true);assert.equal(result.activeCoreSha,f.args.expected.coreSha);assert.equal(result.executionAuthorized,false);
});
test('receipt observation rejects foreign request and invalid completion timestamp',async()=>{
 const f=operationalFixture();f.items[14].value.requestId='foreign';await assert.rejects(verifyPublishedInstallationObservation(f.args),/OBSERVATION_RECEIPT_MISMATCH/);
 const g=operationalFixture();g.items[14].value.completedAt='invalid';await assert.rejects(verifyPublishedInstallationObservation(g.args),/OBSERVATION_RECEIPT_MISMATCH/);
});
test('operational verification rejects mismatching or unverified active Core',async()=>{
 const f=operationalFixture();f.snapshot.nativeCore.active.sourceSha='f'.repeat(40);await assert.rejects(verifyOperationalInstallation(f.args),/CORE_ACTIVE_SOURCE_UNVERIFIED/);
 const g=operationalFixture();g.snapshot.nativeCore.active.verified=false;await assert.rejects(verifyOperationalInstallation(g.args),/CORE_ACTIVE_SOURCE_UNVERIFIED/);
});

import {main as maintenanceMain} from '../tools/maintenance-request.mjs';
test('operational CLI rejects missing evidence and write-mode arguments before API calls',async()=>{
 const githubApi=()=>{assert.fail('unexpected API call');};
 await assert.rejects(maintenanceMain(['verify-operation'],{githubApi}),/MAINTENANCE_REQUEST_USAGE/);
 await assert.rejects(maintenanceMain(['verify-operation','--evidence-file','fixture.json','--receipt-file','receipt.json'],{githubApi}),/MAINTENANCE_REQUEST_USAGE/);
});

import {readIndependentWriterEvidence,readIndependentWriterRequest,SINGLE_PC_WRITER,ACTOR,INDEPENDENT_WRITER_REQUEST_SCHEMA} from '../writer-b/contract.mjs';
test('historical Writer evidence accepts open and closed requests without execution authority',()=>{
 const identity={id:SINGLE_PC_WRITER.ownerId,login:ACTOR};
 const repository={id:SINGLE_PC_WRITER.repositoryId,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:identity};
 const request={schema:INDEPENDENT_WRITER_REQUEST_SCHEMA,requestId:'86560000-8656-4e7c-9a51-202612250001',chatId:'86560000-8656-4e7c-9a51-202612250002',operation:'pc-writer-source-install',controlRepository:repository.full_name,preimageIssueNumber:8657,effectSha256:'a'.repeat(64)};
 const issue={number:8658,user:identity,title:'pc-writer-source-install',labels:['pc-maintenance','pc-independent','pc-writer-b-install'].map(name=>({name})),body:JSON.stringify(request)};
 const context={repository,identity,controlSha:'b'.repeat(40),issue:{...issue,state:'open'}};
 assert.deepEqual(readIndependentWriterEvidence(context),{request,executionAuthorized:false});
 assert.deepEqual(readIndependentWriterRequest(context),request);
 const closed={...context,issue:{...issue,state:'closed'}};
 assert.deepEqual(readIndependentWriterEvidence(closed),{request,executionAuthorized:false});
 assert.throws(()=>readIndependentWriterRequest(closed),/WRITER_B_INDEPENDENT_OWNER_STOP/);
 assert.throws(()=>readIndependentWriterEvidence({...closed,issue:{...closed.issue,user:{id:0,login:ACTOR}}}),/WRITER_B_INDEPENDENT_OWNER_STOP/);
});

import * as cliFs from 'node:fs';
import * as cliOs from 'node:os';
import * as cliPath from 'node:path';
test('operational CLI verifies closed Writer evidence using only authenticated reads',async()=>{
 const f=operationalFixture(),a=f.args,identity={id:SINGLE_PC_WRITER.ownerId,login:ACTOR};
 const repository={id:SINGLE_PC_WRITER.repositoryId,full_name:a.location.repository,private:false,owner:identity};
 const effect=JSON.parse(a.effectBytes);
 const request={schema:INDEPENDENT_WRITER_REQUEST_SCHEMA,requestId:'86560000-8656-4e7c-9a51-202612250001',chatId:'86560000-8656-4e7c-9a51-202612250002',operation:'pc-writer-source-install',controlRepository:repository.full_name,preimageIssueNumber:effect.preimageIssueNumber,effectSha256:a.approvedEffectSha256};
 const issue={number:8658,user:identity,state:'closed',title:'pc-writer-source-install',labels:['pc-maintenance','pc-independent','pc-writer-b-install'].map(name=>({name})),body:JSON.stringify(request)};
 const routes=new Map([['user',identity],['repos/'+repository.full_name,repository],['repos/'+repository.full_name+'/issues/8658',issue],['repos/'+repository.full_name+'/issues/8074',await a.readIssue()],['repos/'+repository.full_name+'/contents/'+a.location.path+'?ref='+a.location.commitSha,{encoding:'base64',content:(await a.readBytes()).toString('base64')}]]);
 const dir=cliFs.mkdtempSync(cliPath.join(cliOs.tmpdir(),'8656-cli-'));
 try{
  const file=cliPath.join(dir,'evidence.json');
  cliFs.writeFileSync(file,JSON.stringify({expected:a.expected,location:a.location,writerIssueNumber:8658,approvedEffectSha256:a.approvedEffectSha256,effectBase64:a.effectBytes.toString('base64')}));
  const result=await maintenanceMain(['verify-operation','--evidence-file',file],{githubApi:(route,...rest)=>{assert.equal(rest.length,0);assert.ok(routes.has(route),route);return routes.get(route);},readOperationalSnapshot:a.readSnapshot,operationalNow:()=>a.now});
  assert.equal(result.status,'OPERATIONAL_INSTALLATION_VERIFIED');assert.equal(result.executionAuthorized,false);
 }finally{cliFs.rmSync(dir,{recursive:true,force:true});}
});

test('8653 registration receipt distinguishes candidate and installed source',async()=>{
 const raw={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:'25350000-2535-4e7c-9a51-202612250018',status:'SUCCEEDED',code:'WRITER_NATIVE_CORE_REGISTERED',writerStatus:'WRITER_NATIVE_CORE_REGISTERED',coreReleaseMode:'ACTIVATE',nativeRegistrationVerified:true,runtimeVerified:false,firstFail:'NONE',lastPass:'REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED',writerSourceSha:'7557450c7e22b6e688bd81d5430446a1855a248a',writerCandidateSourceSha:'757f9176e7a60b9f11ba014ff7fe4e257f1d1ea7',writerEffectSha256:'9a331403e5b3c343af2586ffb398a5e6360dc4ee572246f5ee2ff7ece1d080b4',writerManifestSha256:'564b5330f1b7a9ec839f60ec4621e11412f6c033c8be091ec18d18d33ea7a23f'};
 raw.writerExecutionIdentity={schema:'ZGMINI_WRITER_EXECUTION_IDENTITY_V1',requestId:raw.requestId,effectSha256:raw.writerEffectSha256,lane:'WriterB',executionVerified:true,executionRepository:'ansqhd5774-Choi/zgmini-pc-control',executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER',executionSha:'2a49ac3784d9dc04299b741b157854e9c37fa2af'};
 const expected={requestId:raw.requestId,coreSha:raw.writerSourceSha,candidateSourceSha:raw.writerCandidateSourceSha,approvedEffectSha256:raw.writerEffectSha256,targetControllerSha:raw.writerExecutionIdentity.executionSha};
 const run=async value=>{const bytes=Buffer.from(JSON.stringify(value));return readPublishedReceipt({expected,location:{repository:raw.writerExecutionIdentity.executionRepository,path:'results/maintenance-'+raw.requestId+'.json',commitSha:'a'.repeat(40),sha256:receiptHash('sha256').update(bytes).digest('hex')},readBytes:async()=>bytes});};
 const result=await run(raw);assert.equal(result.runtimeVerified,false);assert.equal(result.completedAt,null);
 for(const patch of [{writerCandidateSourceSha:raw.writerSourceSha},{writerSourceSha:raw.writerCandidateSourceSha},{nativeRegistrationVerified:false},{writerEffectSha256:'f'.repeat(64)}])await assert.rejects(run({...raw,...patch}),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);
});
test('8673 completed lineage fields permit idle Core and reject tampering',async()=>{
 const f=operationalFixture();
 f.snapshot.nativeCore.active={status:'IDLE',verified:false};
 f.snapshot.nativeCore.completed={status:'VERIFIED',code:'NATIVE_CORE_COMPLETED_LINEAGE_VERIFIED',lineageVerified:true,sourceSha:f.args.expected.coreSha,manifestSha256:f.snapshot.nativeCore.selected.manifestSha256,collectionExit:0,publicationExit:0,allBusinessDataVerified:true,finalReportAt:f.items[14].value.completedAt};
 const result=await verifyOperationalInstallation(f.args);assert.equal(result.completedCoreSha,f.args.expected.coreSha);assert.equal(result.activeCoreSha,null);
 f.snapshot.nativeCore.completed.lineageVerified=false;await assert.rejects(verifyOperationalInstallation(f.args),/CORE_ACTIVE_SOURCE_UNVERIFIED/);
});

test('8653 native observation survives subsequent 2727 Controller install and rejects changed pins',async()=>{
 const raw={schema:'ZGMINI_PC_MAINTENANCE_RESULT_V1',requestId:'25350000-2535-4e7c-9a51-202612250018',status:'SUCCEEDED',code:'WRITER_NATIVE_CORE_REGISTERED',writerStatus:'WRITER_NATIVE_CORE_REGISTERED',coreReleaseMode:'ACTIVATE',nativeRegistrationVerified:true,firstFail:'NONE',lastPass:'REQUEST_MANIFEST_AND_UNIQUE_CLAIM_VALIDATED',writerSourceSha:'7557450c7e22b6e688bd81d5430446a1855a248a',writerCandidateSourceSha:'757f9176e7a60b9f11ba014ff7fe4e257f1d1ea7',writerEffectSha256:'9a331403e5b3c343af2586ffb398a5e6360dc4ee572246f5ee2ff7ece1d080b4',writerManifestSha256:'564b5330f1b7a9ec839f60ec4621e11412f6c033c8be091ec18d18d33ea7a23f'};
 raw.writerExecutionIdentity={schema:'ZGMINI_WRITER_EXECUTION_IDENTITY_V1',requestId:raw.requestId,effectSha256:raw.writerEffectSha256,lane:'WriterB',executionVerified:true,executionRepository:'ansqhd5774-Choi/zgmini-pc-control',executionRoute:'INDEPENDENT_MAINTENANCE_RECEIVER',executionSha:'2a49ac3784d9dc04299b741b157854e9c37fa2af',observedAt:'2026-12-25T02:17:57.026Z'};
 const f=operationalFixture(),observedAt='2026-12-25T12:24:46.984Z',completedAt='2026-12-25T10:29:34.724Z',current='7e3f753229330c6fd9075cfa5f834a167c953978';
 const set=(id,value)=>{f.items[id-1].value=value;};
 set(2,observedAt);set(5,{repository:raw.writerExecutionIdentity.executionRepository,installedSha:current,scope:'INSTALLED'});
 set(7,{requestId:raw.requestId,manifestSha256:raw.writerManifestSha256,receiverStatus:'PUBLIC_SOURCE_ONLY'});
 set(8,{repository:'ansqhd5774-Choi/zgmini',coreReleaseSha:raw.writerSourceSha,lastCompletedCheckoutSha:raw.writerSourceSha,lastCompletedStatus:'COMPLETE',lastCompletedAt:completedAt,collectionStatus:'COMPLETE',publicationExit:0,marketStatus:'VERIFIED',marketValidationIssues:[],marketFailures:[]});
 set(15,{requestId:'pc-update-27270000-2727-4e7c-9a51-202612252215',status:'SUCCEEDED',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',installedSha:current,completedAt:'2026-12-25T12:22:28.827Z'});
 set(18,{controller:{state:'VERIFIED',checked:171,matched:171,mismatched:0},coreReleaseDirPresent:true,receiverStatusPresent:true});
 const bytes=Buffer.from(JSON.stringify(raw));
 const args={...f.args,expected:{requestId:raw.requestId,coreSha:raw.writerSourceSha,candidateSourceSha:raw.writerCandidateSourceSha,approvedEffectSha256:raw.writerEffectSha256,targetControllerSha:raw.writerExecutionIdentity.executionSha,marketStatus:'VERIFIED'},location:{...f.args.location,sha256:receiptHash('sha256').update(bytes).digest('hex')},readBytes:async()=>bytes,now:Date.parse(observedAt),readIssue:async()=>{const digest=receiptHash('sha256').update(JSON.stringify(f.items.filter(x=>x.id!==2))).digest('hex');return {number:8074,user:{id:327938088},body:'<!-- shared-ops-snapshot:start -->\n<!-- shared-ops-meta:'+digest+':'+observedAt+' -->\n'+f.items.map(x=>x.id+'. '+x.title+' — '+x.status+' — '+JSON.stringify(x.value)+' — 출처 "pc-local-publisher" — 관측 '+observedAt).join('\n')+'\n<!-- shared-ops-snapshot:end -->'};}};
 const result=await verifyPublishedInstallationObservation(args);assert.equal(result.status,'NATIVE_CORE_OBSERVATION_VERIFIED');assert.equal(result.completedAt,completedAt);assert.equal(result.executionAuthorized,false);assert.equal(result.coreFileIntegrityVerified,false);
 const writer=f.items[6].value;
 for(const patch of [{requestId:'foreign'},{manifestSha256:'f'.repeat(64)}]){set(7,{...writer,...patch});await assert.rejects(verifyPublishedInstallationObservation(args),/OBSERVATION_RECEIPT_MISMATCH/);}
 set(7,writer);
 await assert.rejects(verifyPublishedInstallationObservation({...args,expected:{...args.expected,approvedEffectSha256:'f'.repeat(64)}}),/INSTALLATION_SUCCESS_RECEIPT_REQUIRED/);
});


import {projectApprovedCoreFileEvidence} from '../orchestration/installation-evidence.mjs';
test('approved projection returns only matching Effect file evidence',()=>{
 const f=selectedInventoryFixture(),r=projectApprovedCoreFileEvidence(f.args);
 assert.deepEqual(r.files,f.local.files.map(x=>({path:x.path,afterSha256:x.sha256,status:'MATCH'})));
 assert.equal(r.operationalWrites,0);
});
test('approved projection rejects modified Effect bytes',()=>{
 const f=selectedInventoryFixture();
 assert.throws(()=>projectApprovedCoreFileEvidence({...f.args,effectBytes:Buffer.concat([f.args.effectBytes,Buffer.from(' ')])}));
});
test('approved projection rejects unapproved candidate',()=>{
 const f=selectedInventoryFixture();
 assert.throws(()=>projectApprovedCoreFileEvidence({...f.args,candidateSourceSha:'f'.repeat(40)}));
});
test('approved projection rejects mismatching installed file even with recomputed inventory digest',()=>{
 const f=selectedInventoryFixture();f.local.files[0].sha256='f'.repeat(64);f.rehash();
 assert.throws(()=>projectApprovedCoreFileEvidence(f.args),/CORE_INSTALLED_FILE_HASH_MISMATCH/);
});


import {projectApprovedCoreFileEvidence as controllerProjection,decodeIndependentWriterApprovalBlob as controllerDecode} from '../controller/core-8653-effect-readonly.mjs';
test('8653 Controller fixed approval projection and import boundary',()=>{
 const raw="{\"schema\":\"ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1\",\"mode\":\"ACTIVATE\",\"sourceRepository\":\"ansqhd5774-Choi/zgmini\",\"candidateSourceSha\":\"757f9176e7a60b9f11ba014ff7fe4e257f1d1ea7\",\"preimageIssueNumber\":8651,\"preimageRequestId\":\"25350000-2535-4e7c-9a51-202612250017\",\"preimageManifestPath\":\"approvals/writer-preimage/korea-kofia-migration-2535-20261225.json\",\"preimageManifestSha256\":\"5105895fa6b4a717d4c308a1afce8894b286052752c66b72b9d7b721f4c5df99\",\"preimageExecutionSha\":\"6cfc073616078b61c7bcc25e27aecae35e9f0a27\",\"files\":[{\"path\":\"worker/korea-rev7-fsc-store.mjs\",\"change\":\"M\",\"afterSha256\":\"8bc5dacfcc51dffdbd4aae175720a3b66a2d4715859c0f5806a2ea023505c067\"},{\"path\":\"scripts/pc-writer/run-local.mjs\",\"change\":\"M\",\"afterSha256\":\"a8b8a5cda8282cb197c6a74a5226da49fbdab62dde78710610e93daabea78388\"}]}";
 const bytes=Buffer.from(raw);
 const effect=JSON.parse(raw),installedCoreSha='7557450c7e22b6e688bd81d5430446a1855a248a',manifestSha256='e'.repeat(64);
 const files=effect.files.map(x=>({path:x.path,sha256:x.afterSha256,size:22}));
 const local={status:'PASS',scope:'NATIVE_RELEASE_MANIFEST_ONLY',sourceSha:installedCoreSha,manifestSha256,files,fileCount:files.length};
 const rehash=()=>{local.inventorySha256=receiptHash('sha256').update(JSON.stringify(files)).digest('hex');};rehash();
 const args={effectBytes:bytes,approvedEffectSha256:receiptHash('sha256').update(bytes).digest('hex'),installedCoreSha,candidateSourceSha:effect.candidateSourceSha,readSnapshot:()=>({nativeCore:{status:'PASS',selected:{status:'VERIFIED',sourceSha:installedCoreSha,manifestSha256}},selectedReleaseInventory:local})};
 assert.equal(controllerProjection(args).files.length,2);
 assert.throws(()=>controllerProjection({...args,candidateSourceSha:'f'.repeat(40)}),/CORE_EFFECT_SCOPE_MISMATCH/);
 assert.throws(()=>controllerProjection({...args,effectBytes:Buffer.concat([bytes,Buffer.from(' ')])}),/CORE_EFFECT_HASH_MISMATCH/);
 files[0].sha256='f'.repeat(64);rehash();assert.throws(()=>controllerProjection(args),/CORE_INSTALLED_FILE_HASH_MISMATCH/);
 const relative='approvals/writer-effects/korea-kofia-migration-2535-20261225.json';
 const blob={path:relative,type:'file',encoding:'base64',content:bytes.toString('base64'),sha:receiptHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex')};
 assert.deepEqual(controllerDecode(blob,relative),bytes);
 assert.throws(()=>controllerDecode({...blob,sha:'f'.repeat(40)},relative),/WRITER_B_APPROVAL_BLOB_STOP/);
});


import {validateContinuousJob as validateSelectiveJob} from '../orchestration/continuous-job.mjs';
function selectiveScopeFixture(){
 const row={path:'controller/a.mjs',change:'M',beforeSha256:'a'.repeat(64),afterSha256:'b'.repeat(64)};
 const targetSha='3'.repeat(40);
 return {schema:'ZGMINI_EVENT_ORCHESTRATION_JOB_V1',issue:1,approvalPr:2,source:{repository:'ansqhd5774-Choi/zgmini-pc-control',pr:3,headSha:'1'.repeat(40),baseSha:'2'.repeat(40),workflowId:4,files:[row]},installation:{issue:5,installedSha:'4'.repeat(40),targetSha,manifestSha256:'c'.repeat(64),manifestPath:'approvals/controller-updates/'+targetSha+'.json',requestId:'pc-update-test',files:[{...row},{path:'controller/b.mjs',change:'A',beforeSha256:null,afterSha256:'d'.repeat(64)}]},workflowBlobSha:'5'.repeat(40),verification:{coreSha:'6'.repeat(40),marketStatus:'VERIFIED'},closeOnSuccess:true};
}
test('selective scope and legacy policy both validate',()=>{
 const j=selectiveScopeFixture();assert.equal(validateSelectiveJob(j),j);
 delete j.installation.files;assert.equal(validateSelectiveJob(j),j);
});
test('selective scope rejects missing source and altered source digest',()=>{
 const j=selectiveScopeFixture();j.installation.files.shift();assert.throws(()=>validateSelectiveJob(j),/INSTALLATION_SOURCE_BINDING_INVALID/);
 const k=selectiveScopeFixture();k.installation.files[0].afterSha256='e'.repeat(64);assert.throws(()=>validateSelectiveJob(k),/INSTALLATION_SOURCE_BINDING_INVALID/);
});
test('selective scope rejects duplicate, foreign and oversized paths',()=>{
 for(const change of [j=>j.installation.files.push(j.installation.files[0]),j=>j.installation.files[1].path='config/operations.json',j=>j.installation.files.push(...Array.from({length:31},(_,i)=>({...j.installation.files[1],path:'controller/x-'+i+'.mjs'})))]){
  const j=selectiveScopeFixture();change(j);assert.throws(()=>validateSelectiveJob(j),/INSTALLATION_FILES_INVALID/);
 }
});
test('selective scope rejects malformed hashes and installation pins',()=>{
 const j=selectiveScopeFixture();j.installation.files[1].afterSha256='bad';assert.throws(()=>validateSelectiveJob(j),/INSTALLATION_FILES_INVALID/);
 const k=selectiveScopeFixture();k.installation.targetSha='bad';assert.throws(()=>validateSelectiveJob(k),/INSTALLATION_SCOPE_INVALID/);
});


import {createGithubOrchestrationPorts as selectivePorts} from '../tools/event-orchestration.mjs';
function selectiveBuildFixture(mode='normal'){
 const j=selectiveScopeFixture(),a='controller/a.mjs',b='controller/b.mjs',c='controller/c.mjs';
 const old='export const a=0;',next="import {b} from './b.mjs'; export const a=b;",dep='export const b=1;';
 const trees={
 [j.source.baseSha]:{[a]:old,[b]:dep,[c]:dep},
 [j.source.headSha]:{[a]:next,[b]:dep,[c]:dep},
 [j.installation.installedSha]:{[a]:old},
 [j.installation.targetSha]:{[a]:next,[b]:dep}};
 if(mode==='missing')delete trees[j.installation.targetSha][b];
 if(mode==='tamper')trees[j.installation.targetSha][b]='export const b=2;';
 if(mode==='unrelated')trees[j.installation.targetSha][c]=dep;
 if(mode==='existing')trees[j.installation.installedSha][b]='export const b=0;';
 const run=(_cmd,args)=>{
  const i=args.indexOf('--no-optional-locks'),[cmd,...p]=args.slice(i+1);
  if(cmd==='fetch')return Buffer.alloc(0);
  if(cmd==='diff'){
   const [base,target]=p.slice(p.indexOf('-z')+1,p.indexOf('--'));
   const before=trees[base],after=trees[target];
   return Buffer.from(Object.keys(after).filter(k=>before[k]!==after[k]).map(k=>(Object.hasOwn(before,k)?'M':'A')+'\0'+k+'\0').join(''));
  }
  if(cmd==='ls-tree'){
   const ref=p[p.indexOf('--')-1],file=p.at(-1);
   return Buffer.from(Object.hasOwn(trees[ref],file)?'100644 blob '+'3'.repeat(40)+'\t'+file+'\0':'');
  }
  if(cmd==='show'){
   const [ref,file]=p[0].split(':');if(!Object.hasOwn(trees[ref],file))throw Error('fixture missing');
   return Buffer.from(trees[ref][file]);
  }
  throw Error('unexpected git '+cmd);
 };
 return ()=>selectivePorts({run}).buildSource(j);
}
test('actual selective buildSource validates reachable absent dependency',async()=>{
 const result=await selectiveBuildFixture()();assert.equal(result.installation.dependenciesVerified,true);assert.equal(result.installation.files.length,2);
});
test('actual selective buildSource rejects missing, tampered, unrelated and existing dependencies',async()=>{
 for(const [mode,pattern] of [['missing',/fixture missing|IMPORT_MISSING/],['tamper',/INSTALLATION_SOURCE_BYTES_MISMATCH/],['unrelated',/INSTALLATION_DEPENDENCY_UNRELATED/],['existing',/INSTALLATION_DEPENDENCY_NOT_ABSENT/]])await assert.rejects(selectiveBuildFixture(mode)(),pattern);
});
