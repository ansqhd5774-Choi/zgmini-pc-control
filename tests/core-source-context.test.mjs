import test from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createHash} from 'node:crypto';
import {classifyCoreSourceContext,nativeOwnerObservation,projectCoreSourcePublicSummary,coreRecordSourceBinding} from '../controller/core-source-context.mjs';
import {projectNativeCoreDiagnostic} from '../tools/independent-cas-watchdog-runtime.mjs';
import {nativeCoreForDataRoot} from '../controller/core-native-readonly.mjs';
import {publicPcReportProjection} from '../controller/common.mjs';
import {inspectAssetR10SourceBytes,R10_SOURCE_FILES} from '../controller/asset-r10-source-readonly.mjs';
import {inspectReleaseCalendarRuntime} from '../controller/release-calendar-runtime-readonly.mjs';
import {classifySharedResourceSamples} from '../controller/shared-resource-release-readonly.mjs';
import {inspectInflationEvent129Once} from '../controller/inflation-event129-evidence-readonly.mjs';
const a='a'.repeat(40),b='b'.repeat(40),h='c'.repeat(64),uuid='12345678-1234-4234-8234-123456789abc';
const hash=x=>createHash('sha256').update(x).digest('hex');
test('standalone process inventory may omit dataRoot without probing or throwing',()=>{for(const x of [undefined,null,42,{}])assert.equal(nativeCoreForDataRoot(x),null);});
function snapshot(){return {nativeCore:{status:'PASS',mode:'NATIVE',selected:{status:'VERIFIED',sourceSha:a,manifestSha256:h,requestId:uuid},active:{status:'VERIFIED',verified:true,sourceSha:b,manifestSha256:h,pid:42,createdAtMs:1796500000000,nativeRunId:uuid,taskOriginVerified:true},completed:{status:'VERIFIED',lineageVerified:true,sourceSha:b,manifestSha256:h}},identities:Object.fromEntries([a,b].map(sourceSha=>[sourceSha,{status:'VERIFIED',sourceSha,manifestSha256:h,files:[]}]))};}
test('one context separates next selection, running pin and completed source',()=>{
 const c=classifyCoreSourceContext(snapshot());assert.equal(c.selected.sourceSha,a);assert.equal(c.operational.sourceSha,b);assert.equal(c.recordSource.sourceSha,b);assert.equal(c.completed.sourceSha,b);assert.equal(nativeOwnerObservation(c).lockOwner.pid,42);
});
test('idle Native reports use authenticated completion for record counters; source bytes use selection',()=>{
 const s=snapshot();s.nativeCore.active={status:'IDLE',verified:false};const c=classifyCoreSourceContext(s);assert.equal(c.operational.sourceSha,a);assert.equal(c.recordSource.sourceSha,b);assert.equal(nativeOwnerObservation(c).status,'STATE_UNKNOWN');
 assert.deepEqual(coreRecordSourceBinding(c,a),{sourceSha:b,scope:'COMPLETED_NATIVE_RELEASE',verified:true});
});
test('mismatched manifest and unverified source never fall back to Legacy',()=>{
 const s=snapshot();s.identities={};const c=classifyCoreSourceContext(s);assert.equal(c.mode,'NATIVE');assert.equal(c.operational,null);assert.equal(c.recordSource,null);assert.equal(nativeOwnerObservation(c).runtimeSourceVerified,false);
});
test('restore Legacy retains Native history without redirecting Legacy/Korea inspection',()=>{
 const s=snapshot();s.nativeCore.mode='LEGACY_WITH_NATIVE_HISTORY';s.nativeCore.active={status:'OTHER_LANE',verified:false};s.nativeCore.selected=null;const c=classifyCoreSourceContext(s);assert.equal(c.mode,'LEGACY');assert.equal(c.operational,null);assert.equal(c.recordSource,null);assert.equal(nativeOwnerObservation(c),null);assert.ok(c.completed);
});
test('Native owner route uses common manifest/Task/pin proof and never fabricates Event129',async()=>{
 const c=classifyCoreSourceContext(snapshot());const r=await inspectInflationEvent129Once({sourceContext:()=>c,execute:()=>{throw Error('Legacy probe must not execute')}});assert.equal(r.status,'PASS');assert.equal(r.runtimeSourceVerified,true);assert.equal(r.event129Verified,false);assert.equal(r.authorizesB,false);
});
test('Native pointer change is detected even with unchanged Legacy config.source',()=>{
 const task={ok:true,enabled:true,state:3,instances:0,relatedProcesses:0,unknownProcessLines:0},first={task,taskXmlSha256:h,configSourceSha:a,coreLock:false,writerLock:false,observedAtMs:10000,nativeSelection:{sourceSha:a,manifestSha256:h,activationId:uuid}},second={...first,observedAtMs:11500,nativeSelection:{...first.nativeSelection,sourceSha:b}};
 const r=classifySharedResourceSamples(first,second);assert.equal(r.sourceStable,false);assert.equal(r.resources['writer-source'].state,'UNVERIFIED');assert.equal(r.releaseVerified,false);
});
function sourceFixture(t){const temp=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'native-source-context-'))),root=path.join(temp,'ZGmini'),data=path.join(root,'data'),native=path.join(root,'projects','core-releases',a);t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));fs.mkdirSync(path.join(data,'pc-writer'),{recursive:true});fs.writeFileSync(path.join(data,'pc-writer','config.json'),JSON.stringify({source:b}));fs.mkdirSync(native,{recursive:true});const files=[];const write=(p,text)=>{const full=path.join(native,...p.split('/'));fs.mkdirSync(path.dirname(full),{recursive:true});fs.writeFileSync(full,text);files.push({path:p,sha256:hash(Buffer.from(text))});};const identity={status:'VERIFIED',sourceSha:a,root:native,manifestSha256:h,scope:'EXECUTING_NATIVE_RELEASE',files};const context={mode:'NATIVE',operational:identity,active:identity,identities:{[a]:identity}};return {data,native,write,context};}
test('R10 reads Native actual bytes rather than Legacy; changed bytes cannot certify identity',t=>{
 const f=sourceFixture(t);R10_SOURCE_FILES.forEach(p=>f.write(p,'native evidence'));const inspect=()=>inspectAssetR10SourceBytes(f.data,{strictPlatform:false,sourceContext:()=>f.context,inspectSource:()=>{throw Error('Legacy trace')}});const r=inspect();assert.equal(r.status,'PASS');assert.equal(r.pcOperationalApprovedSha,a);assert.equal(r.runtimeSourceVerified,true);fs.appendFileSync(path.join(f.native,...R10_SOURCE_FILES[0].split('/')),'changed');assert.equal(inspect().status,'BLOCKED');
});
test('release calendar discovers only authenticated Native directories without following external Git pointers',t=>{
 const f=sourceFixture(t);f.write('scripts/pc-writer/collect-local.mjs',"import {collectReleaseCalendar} from './release-calendar.mjs'; collectReleaseCalendar();");f.write('scripts/pc-writer/release-calendar.mjs','export const x=1;');f.write('lib/release-calendar.mjs',"export const RELEASE_SOURCES=Object.freeze({\n bls:{url:'a'}\n});");const r=inspectReleaseCalendarRuntime(f.data,{sourceContext:()=>f.context,gitHead:()=>{throw Error('Native identity must come from manifest')}});assert.equal(r.configuredSourceSha,a);assert.equal(r.configuredLegacySourceSha,b);assert.equal(r.runtimeSourceVerified,true);assert.equal(r.candidates[0].nativeSourceVerified,true);assert.equal(r.candidates[0].head,a);
});
test('public JSON/TXT projection and independent comment agree and omit raw paths/config',()=>{
 const n=snapshot().nativeCore;n.secret='DO_NOT_PUBLISH';n.active.command='DO_NOT_PUBLISH';const p=projectCoreSourcePublicSummary(n);assert.deepEqual(p,projectNativeCoreDiagnostic(n));const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-906001-1-seat-1',requestId:'pc-native-source-fixture',operation:'core-status',seat:1,status:'PASS',actualExecutionSha:a,result:{core:{nativeCore:n}}};const out=publicPcReportProjection(report);assert.deepEqual(out.nativeCore,p);assert.doesNotMatch(JSON.stringify(out),/DO_NOT_PUBLISH|E:\\|E:\//);assert.equal(publicPcReportProjection({...report,operation:'writer-install-preimage-readonly'}).nativeCore,undefined);
});

test('W05 public report carries only bounded deployment verdict, never current Main attestation',()=>{
 const fixture={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-906002-1-seat-1',
  requestId:'pc-cloudflare-safe-fixture',operation:'w05-cloudflare-deployment-readonly',
  seat:1,status:'PASS',actualExecutionSha:a,
  result:{status:'PASS',code:'CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED',
   deploymentIdentityVerified:true,domainVerified:true,
   expectedBuildVersionActive:true,sourceShaVerified:false,
   activeDeploymentId:'DO_NOT_PUBLISH_DEPLOYMENT',
   activeVersions:[{versionId:'DO_NOT_PUBLISH_VERSION',percentage:100}],
   token:'DO_NOT_PUBLISH_TOKEN'}};
 const p=publicPcReportProjection(fixture);
 assert.deepEqual(p.cloudflareDeployment,{
  activeDeployment:'VERIFIED',domainBinding:'VERIFIED',
  pinnedHistoricalBuildVersion:'ACTIVE',currentMainSourceMatch:'UNKNOWN',
  cloudflareSourceShaAttested:false
 });
 assert.doesNotMatch(JSON.stringify(p),/DO_NOT_PUBLISH/);
 assert.equal(p.result.code,'CF_ACTIVE_DEPLOYMENT_READONLY_VERIFIED');
 assert.equal(publicPcReportProjection({...fixture,status:'STATE_UNKNOWN'}).cloudflareDeployment.activeDeployment,'UNKNOWN');
 assert.equal(publicPcReportProjection({...fixture,result:{...fixture.result,domainVerified:false}}).cloudflareDeployment.activeDeployment,'UNKNOWN');
 assert.equal(publicPcReportProjection({...fixture,result:{...fixture.result,expectedBuildVersionActive:false}}).cloudflareDeployment.pinnedHistoricalBuildVersion,'NOT_ACTIVE');
 assert.equal(publicPcReportProjection({...fixture,operation:'core-status'}).cloudflareDeployment,undefined);
});
