import test from 'node:test';
import assert from 'node:assert/strict';
import {createLedgerBackedInstallationCollector,createProtectedWatchdogInstallationCollector} from '../shared-ops-ledger-backed-installation-collector.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-19T00:00:00.000Z',installedSha='a'.repeat(40),h='b'.repeat(64);
const components=['Controller','WriterA','WriterB','Core'];
function fixture(mode){
 const calls=[];
 const ledger=c=>({component:c,complete:true,observedAt:now,evidenceSha256:h,entries:[{current:true,scope:{Controller:'CONTROLLER_INSTALLATION',WriterA:'WATCHDOG_CAS_BUNDLE',WriterB:'WRITER_B_RECEIVER_INSTALLATION',Core:'core-status'}[c],recordSha256:h,request:{route:c==='WriterA'?'INDEPENDENT_CAS_WRITER_A':c==='Core'?'INDEPENDENT_A':'INDEPENDENT_B',issueNumber:components.indexOf(c)+1,receiptSha256:h,revision:installedSha,resultSha256:h,requestId:'12345678-1234-4123-8123-123456789abc',requestBodySha256:h,operation:'writer-bundle-refresh-preimage-readonly'}}]});
 const read=kind=>async q=>{calls.push([kind,q.issueNumber]);if(q.issueNumber===2)return null;return {schema:'ZGMINI_SHARED_OFFICIAL_RESULT_V1',route:q.route,issueNumber:q.issueNumber,transferStatus:'VERIFIED',evidenceStatus:'COMPLETE',executionStatus:q.route==='INDEPENDENT_B'?'SUCCEEDED':'PASS',installationStatus:'SUCCEEDED',postcheckStatus:'PASS',details:{resultStatus:'SUCCEEDED'}};};
 const collector=createLedgerBackedInstallationCollector({officialReader:{read:read('legacy')},controllerOfficialReader:{read:read('controller')},publicRepositories:[repository],now:()=>now,maxAgeMs:1000,ledgerAuthority:{readLedger:async c=>ledger(c),authenticateLedger:async(c,raw)=>{if(c!=='Controller')return raw;if(mode==='unauthenticated')return null;if(mode==='ambiguous')return {...raw,entries:[...raw.entries,...raw.entries]};if(mode==='stale')return {...raw,observedAt:'2026-12-18T00:00:00.000Z'};return raw;},verifyCurrentInstallation:async c=>{if(c==='Controller'&&mode==='host-reject')return null;return {component:c,repository,installedSha,evidenceSha256:h,observedAt:now,installationVerified:true,scope:'LANE_INSTALLATION',lane:c,mode:'NATIVE',selectedVerified:true,selectedSha:installedSha,selectedManifestSha256:h};}}});
 return {calls,collector};
}
for(const mode of ['normal','unauthenticated','ambiguous','stale','host-reject'])test('ledger to installation '+mode,async()=>{
 const {calls,collector}=fixture(mode),out=await collector.collect({now,maxAgeMs:1000});
 assert.deepEqual(Object.keys(out.observations),mode==='normal'?['5','7','8']:['7','8']);
 assert.deepEqual(calls,[...(['normal','host-reject'].includes(mode)?[['controller',1]]:[]),['legacy',2],['legacy',3],['legacy',4]]);
});
test('protected entry rejects isolated test process',async()=>assert.rejects(createProtectedWatchdogInstallationCollector(),/PROTECTED_WATCHDOG_(?:REQUIRED|ENTRY_REQUIRED)/));
