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
