import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {attachProtectedOperatingAudit,executeIndependentJob} from '../independent-cas-watchdog-runtime.mjs';
import {createInstallationCollector} from '../shared-ops-installation-collector.mjs';
const operation='controller-operating-audit-readonly',request={operation};
const output=()=>({report:{schema:'ZGMINI_PC_RESULT_V1',operation,status:'PASS',code:'OPERATING_AUDIT_READONLY_VERIFIED',result:{status:'PASS',operationalWrites:0}}});
test('owner callback attaches without changing original report',async()=>{
 const raw=output();let calls=0;
 const out=await attachProtectedOperatingAudit(request,raw,async()=>{calls++;return {status:'INCOMPLETE'};});
 assert.equal(calls,1);assert.equal(out.report.status,'PASS');assert.equal(out.report.result.protectedInstallationAudit.status,'INCOMPLETE');assert.equal(raw.report.result.protectedInstallationAudit,undefined);
});
for(const mode of ['other','failed','mismatch','schema'])test('audit rejects '+mode,async()=>{
 const raw=output(),q={...request};
 if(mode==='other')q.operation='core-status';
 if(mode==='failed')raw.report.status='FAIL';
 if(mode==='mismatch')raw.report.operation='core-status';
 if(mode==='schema')raw.report.schema='OTHER';
 assert.equal(await attachProtectedOperatingAudit(q,raw,()=>assert.fail('unexpected callback')),raw);
});
test('callback failure isolated',async()=>{
 const out=await attachProtectedOperatingAudit(request,output(),async()=>{throw Error('private');});
 assert.equal(out.report.status,'PASS');assert.deepEqual(out.report.result.protectedInstallationAudit,{status:'UNKNOWN'});
});
test('technical envelope preserved',async()=>{
 const raw=output();raw.report.result={value:{status:'PASS'},returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status:'INCOMPLETE',missingFields:['/prior']}};
 const out=await attachProtectedOperatingAudit(request,raw,async()=>({status:'UNKNOWN'}));
 assert.deepEqual(out.report.result.returnContract,raw.report.result.returnContract);assert.equal(out.report.result.value.status,'PASS');assert.equal(out.report.result.value.protectedInstallationAudit.status,'UNKNOWN');
});
test('live clock accepts fresh observation and rejects future observation',async()=>{
 const start='2026-12-19T00:00:00.000Z',later='2026-12-19T00:00:01.000Z',future='2026-12-19T00:00:02.000Z';let clock=start;
 const collector=createInstallationCollector({publicRepositories:['a/b'],providers:{Controller:async()=>{clock=later;return later;},WriterB:async()=>future},verifyEvidence:async(component,observedAt)=>({component,repository:'a/b',observedAt,installedSha:'a'.repeat(40),evidenceSha256:'b'.repeat(64),installationVerified:true,scope:'LANE_INSTALLATION',lane:component})});
 const out=await collector.collect({now:()=>clock,maxAgeMs:1000});assert.deepEqual(Object.keys(out.observations),['5']);
});
test('owner callback wiring source contract',()=>{
 const runner=readFileSync(new URL('../runner-watchdog.mjs',import.meta.url),'utf8'),runtime=readFileSync(new URL('../independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
 assert.ok(runner.includes('pollIndependentController({installed:runtimePolicy,readProtectedOperatingAudit:async()=>'));
 assert.ok(runtime.includes('return attachProtectedOperatingAudit(request,output,readProtectedOperatingAudit);'));
 assert.ok(runner.includes('await createProtectedWatchdogInstallationCollector({token,'));
});
