import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectPolicyCas,comparePolicyCas} from '../controller/policy-cas-readonly.mjs';

const policy={schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1',enabled:true,workflowId:123,workflowBlobSha:'a'.repeat(40),workflowPath:'.github/workflows/ci-approval-controller-b.yml'};
const validManifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'b'.repeat(40),startupSha256:'c'.repeat(64),files:Object.fromEntries(Array.from({length:7},(_,i)=>['file'+i,'d'.repeat(64)])),ciControllerBPolicy:policy};
function fixture({manifest=validManifest,links=1,alias=false,changed=false}={}){
 const bytes=Buffer.from(JSON.stringify(manifest));
 const stat={isFile:()=>true,isSymbolicLink:()=>false,nlink:links,size:bytes.length,dev:1,ino:2,mtimeMs:3,ctimeMs:4};
 let reads=0,closed=0;
 return {bytes,get closed(){return closed},lstatSync(p){return p.endsWith('.json')?stat:{isDirectory:()=>true,isSymbolicLink:()=>alias,dev:1,ino:3}},openSync(){return 7},fstatSync(){return {...stat,mtimeMs:changed&&++reads>1?9:3}},readFileSync(){return bytes},closeSync(){closed++}};
}
test('fixed observation returns only expected identifiers',()=>{
 const f=fixture(),r=inspectPolicyCas(f);
 assert.equal(r.status,'PASS');assert.equal(r.code,'CI_POLICY_CAS_READONLY_OBSERVED');
 assert.deepEqual(r.policyCas,{sourceSha:'b'.repeat(40),installedManifestSha256:createHash('sha256').update(f.bytes).digest('hex'),workflowId:123,workflowBlobSha:'a'.repeat(40)});
 assert.equal(r.executionAuthorized,false);assert.equal(r.operationalWrites,0);assert.equal(f.closed,1);
});
for(const [name,options] of Object.entries({badSchema:{manifest:{...validManifest,schema:'bad'}},badStartup:{manifest:{...validManifest,startupSha256:'bad'}},badFiles:{manifest:{...validManifest,files:{}}},hardlink:{links:2},alias:{alias:true},changed:{changed:true},badSource:{manifest:{...validManifest,sourceSha:'bad'}},extraPolicy:{manifest:{...validManifest,ciControllerBPolicy:{...policy,extra:true}}}})){
 test('reject '+name,()=>{const r=inspectPolicyCas(fixture(options));assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.code,'CI_POLICY_CAS_READONLY_UNAVAILABLE');assert.equal(r.policyCas,null);assert.equal(r.executionAuthorized,false);});
}

test('CAS observer agrees with canonical installed policy validator',async()=>{
 const {installedControllerBPolicy}=await import('../tools/maintenance-contract.mjs');
 const v2={...policy,schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',repositoryVisibility:'public',installedSha:'e'.repeat(40),targetSha:'f'.repeat(40),manifestSha256:'1'.repeat(64)};
 const cases=[validManifest,{...validManifest,ciControllerBPolicy:v2},{...validManifest,ciControllerBPolicy:{...v2,targetSha:v2.installedSha}},{...validManifest,ciControllerBPolicy:{...v2,repositoryVisibility:'private'}},{...validManifest,ciControllerBPolicy:{...policy,enabled:false}},{...validManifest,ciControllerBPolicy:{...policy,workflowId:0}},{...validManifest,ciControllerBPolicy:{...policy,workflowPath:'other'}},{...validManifest,ciControllerBPolicy:undefined},{...validManifest,files:[]},{...validManifest,startupSha256:'bad'}];
 // Keep the Controller deployment independent of the seven-file maintenance
 // package. Differential tests enforce the shared eligibility contract.
 for(const key of Object.keys(policy)){
  const missing={...policy};delete missing[key];
  cases.push({...validManifest,ciControllerBPolicy:missing});
 }
 for(const key of Object.keys(v2)){
  const missing={...v2};delete missing[key];
  cases.push({...validManifest,ciControllerBPolicy:missing});
 }
 for(const value of [null,false,[],{},'invalid'])cases.push({...validManifest,ciControllerBPolicy:value});
 for(const value of [-1,1.5,Number.MAX_SAFE_INTEGER+1,'123'])cases.push({...validManifest,ciControllerBPolicy:{...policy,workflowId:value}});
 cases.push({...validManifest,ciControllerBPolicy:{...v2,extra:true}}, {...validManifest,ciControllerBPolicy:{...v2,manifestSha256:'bad'}});
 for(const manifest of cases){
  let expected=false;
  try{expected=installedControllerBPolicy(manifest)!==null;}catch{}
  assert.equal(inspectPolicyCas(fixture({manifest})).status==='PASS',expected,JSON.stringify(manifest));
 }
});

test('CAS operation is registered as fixed light grade A',async()=>{
 const {readFileSync}=await import('node:fs');
 const config=JSON.parse(readFileSync(new URL('../config/operations.json',import.meta.url)));
 assert.deepEqual(config.operations['ci-controller-b-policy-cas-readonly'],{grade:'A',timeoutSeconds:60,resource:'light'});
});

test('local CAS comparison never grants authority or returns raw identifiers',()=>{
 const observed=inspectPolicyCas(fixture()),expected=observed.policyCas;
 const result=comparePolicyCas(observed,expected);
 assert.deepEqual(result,{schema:'ZGMINI_CI_POLICY_CAS_COMPARISON_V1',comparison:'MATCH',executionAuthorized:false,operationalWrites:0});
 for(const [k,v] of Object.entries({sourceSha:'e'.repeat(40),installedManifestSha256:'f'.repeat(64),workflowId:456,workflowBlobSha:'e'.repeat(40)}))
  assert.equal(comparePolicyCas(observed,{...expected,[k]:v}).comparison,'MISMATCH');
 for(const invalid of [null,{}, {...expected,extra:true},{...expected,workflowId:0}])
  assert.equal(comparePolicyCas(observed,invalid).comparison,'STATE_UNKNOWN');
 assert.equal(comparePolicyCas({...observed,status:'STATE_UNKNOWN'},expected).comparison,'STATE_UNKNOWN');
 assert.equal(comparePolicyCas({...observed,executionAuthorized:true},expected).comparison,'STATE_UNKNOWN');
});

test('public report projection never publishes CAS identifiers or comparison',async()=>{
 const {publicPcReportProjection}=await import('../controller/common.mjs');
 const observed=inspectPolicyCas(fixture());
 const comparison=comparePolicyCas(observed,observed.policyCas);
 const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-123-1-seat-1',requestId:'cas-test-123',operation:'ci-controller-b-policy-cas-readonly',seat:1,status:'PASS',code:observed.code,actualExecutionSha:'9'.repeat(40),result:{...observed,comparison}};
 const projected=publicPcReportProjection(report);
 assert.equal(projected.status,'PASS');
 assert.equal(projected.code,'PUBLIC_RESULT_CODE_REDACTED');
 assert.equal(projected.reportTransfer.status,'SUMMARY_ONLY');
 assert.equal(Object.hasOwn(projected,'result'),false);
 for(const value of Object.values(observed.policyCas))assert.equal(JSON.stringify(projected).includes(String(value).length>3?String(value):JSON.stringify({workflowId:value})),false);
 assert.equal(Object.hasOwn(projected,'comparison'),false);
});

test('CAS registration satisfies existing maintenance transition and import closure',async()=>{
 const {readFileSync, readdirSync}=await import('node:fs');
 const {validateControllerConfigTransition,validateControllerImportClosure,validateControllerOnlyInstallDelta}=await import('../tools/maintenance-contract.mjs');
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const next=JSON.parse(read('config/operations.json')),previous=structuredClone(next);
 delete previous.operations['ci-controller-b-policy-cas-readonly'];
 assert.equal(validateControllerConfigTransition(previous,next),true);
 const bad=structuredClone(next);bad.operations['ci-controller-b-policy-cas-readonly'].grade='B';
 assert.throws(()=>validateControllerConfigTransition(previous,bad),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
 const paths=readdirSync(new URL('../controller/',import.meta.url),{recursive:true}).map(p=>'controller/'+p.replaceAll('\\','/'));
 const changed=['controller/operations.mjs','controller/policy-cas-readonly.mjs','config/operations.json','tests/policy-cas-readonly.test.mjs','tests/ci-controller-b-activation-readonly.test.mjs'];
 assert.equal(validateControllerImportClosure(paths,changed,read).status,'VERIFIED');
 assert.equal(validateControllerOnlyInstallDelta(changed,changed.slice(0,3).map(path=>({path}))),true);
});

test('CAS install candidate fingerprint is deterministic and has no approval authority',async()=>{
 const {readFileSync}=await import('node:fs');
 const {manifestFingerprint}=await import('../tools/maintenance-contract.mjs');
 const paths=['controller/operations.mjs','controller/policy-cas-readonly.mjs','config/operations.json'];
 const files=paths.map(path=>({path,sha256:createHash('sha256').update(readFileSync(new URL('../'+path,import.meta.url))).digest('hex')}));
 const fingerprint=manifestFingerprint(files);
 assert.deepEqual(fingerprint,manifestFingerprint([...files].reverse()));
 assert.notEqual(fingerprint.sha256,manifestFingerprint(files.map((f,i)=>i===0?{...f,sha256:'0'.repeat(64)}:f)).sha256);
 assert.throws(()=>manifestFingerprint([...files,files[0]]),/UPDATE_FILE_PATH_NOT_ALLOWED/);
 console.log('CAS_INSTALL_CANDIDATE_UNAPPROVED '+JSON.stringify(fingerprint));
});

test('reject post-read file identity, link count and ancestor replacement',()=>{
 for(const key of ['ino','dev','nlink']){
  const f=fixture(),original=f.fstatSync;let calls=0;
  f.fstatSync=()=>{const s=original();return ++calls===2?{...s,[key]:99}:s;};
  assert.equal(inspectPolicyCas(f).status,'STATE_UNKNOWN',key);assert.equal(f.closed,1);
 }
 for(const target of ['file','ancestor']){
  const f=fixture(),original=f.lstatSync;let calls=0;
  f.lstatSync=p=>{const s=original(p);calls++;return calls>5&&((target==='file')===p.endsWith('.json'))?{...s,ino:99}:s;};
  assert.equal(inspectPolicyCas(f).status,'STATE_UNKNOWN',target);assert.equal(f.closed,1);
 }
});

test('diagnose invalid policy without granting CAS match or exposing policy bytes',()=>{
 const cases=[[{...validManifest,ciControllerBPolicy:{...policy,enabled:false}},'POLICY_DISABLED'],[{...validManifest,files:{}},'MANIFEST_FILE_INVENTORY_MISMATCH'],[{...validManifest,ciControllerBPolicy:{...policy,schema:'future'}},'POLICY_SCHEMA_UNSUPPORTED'],[{...validManifest,ciControllerBPolicy:{...policy,extra:true}},'POLICY_FIELDS_MISMATCH'],[{...validManifest,ciControllerBPolicy:null},'POLICY_MISSING_OR_INVALID']];
 for(const [manifest,diagnostic] of cases){const r=inspectPolicyCas(fixture({manifest}));assert.equal(r.diagnostic,diagnostic);assert.equal(r.policyCas,null);assert.equal(r.executionAuthorized,false);assert.equal(comparePolicyCas(r,inspectPolicyCas(fixture()).policyCas).comparison,'STATE_UNKNOWN');}
});
