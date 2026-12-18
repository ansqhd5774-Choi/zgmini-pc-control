import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficialInstallationCollector as create} from '../tools/shared-ops-installation-result-provider.mjs';
const repository='owner/repo',now='2026-12-19T00:00:00.000Z',request={route:'GENERAL_PAGED',issueNumber:123};
function fixture(patch={},verified=true,selected=request){let calls=0;const collector=create({publicRepositories:[repository],selectRequest:async c=>c==='Controller'?selected:null,officialReader:{read:async()=>({schema:'ZGMINI_SHARED_OFFICIAL_RESULT_V1',...selected,transferStatus:'VERIFIED',evidenceStatus:'COMPLETE',executionStatus:'PASS',...patch})},verifyCurrentInstallation:async()=>{calls++;return verified?{component:'Controller',repository,observedAt:now,evidenceSha256:'a'.repeat(64),installedSha:'b'.repeat(40),installationVerified:true}:null;}});return {collector,calls:()=>calls};}
test('verified current evidence reaches collector',async()=>{const f=fixture();const x=await f.collector.collect({now,maxAgeMs:1000});assert.equal(x.observations[5].value.installedSha,'b'.repeat(40));});
for(const patch of [{transferStatus:'SUMMARY_ONLY'},{evidenceStatus:'INCOMPLETE'},{executionStatus:'FAIL'},{issueNumber:124},{route:'INDEPENDENT_B_COMMENT'}])test('reject '+JSON.stringify(patch),async()=>{const f=fixture(patch);assert.deepEqual((await f.collector.collect({now,maxAgeMs:1000})).installations,[]);assert.equal(f.calls(),0);});
test('historical report alone insufficient',async()=>{const f=fixture({},false);assert.deepEqual((await f.collector.collect({now,maxAgeMs:1000})).installations,[]);});

const bRequest={route:'INDEPENDENT_B',issueNumber:123};
const bSuccess={executionStatus:'SUCCEEDED',installationStatus:'SUCCEEDED',details:{resultStatus:'SUCCEEDED'}};
test('B complete successful original reaches current verifier',async()=>{const f=fixture(bSuccess,true,bRequest);assert.equal((await f.collector.collect({now,maxAgeMs:1000})).installations.length,1);assert.equal(f.calls(),1);});
for(const patch of [{evidenceStatus:'UNKNOWN'},{evidenceStatus:'INCOMPLETE'},{executionStatus:'PASS'},{installationStatus:'UNKNOWN'},{details:{resultStatus:'FAILED'}},{transferStatus:'SUMMARY_ONLY'}])test('B rejects '+JSON.stringify(patch),async()=>{const f=fixture({...bSuccess,...patch},true,bRequest);assert.deepEqual((await f.collector.collect({now,maxAgeMs:1000})).installations,[]);assert.equal(f.calls(),0);});
