import test from 'node:test';
import assert from 'node:assert/strict';
import {createOfficialInstallationCollector} from '../shared-ops-installation-result-provider.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-19T00:00:00.000Z',installedSha='a'.repeat(40),evidenceSha256='b'.repeat(64);
const components=['Controller','WriterA','WriterB','Core'];
function fixture(mode){
 const calls=[];
 const selectRequest=async c=>({route:c==='WriterA'?'INDEPENDENT_CAS_WRITER_A':c==='Core'?'INDEPENDENT_A':'INDEPENDENT_B',issueNumber:components.indexOf(c)+1,receiptSha256:evidenceSha256,requestBodySha256:evidenceSha256,requestId:'fixture',operation:'writer-bundle-refresh-preimage-readonly'});
 const read=kind=>async q=>{
  calls.push([kind,q.issueNumber]);
  if(kind==='controller'&&mode==='reject')throw Error('rejected');
  assert.equal(kind,q.issueNumber===1&&mode!=='legacy'?'controller':'legacy');
  const a=q.route==='INDEPENDENT_CAS_WRITER_A',b=q.route==='INDEPENDENT_B';
  return {schema:'ZGMINI_SHARED_OFFICIAL_RESULT_V1',route:q.route,issueNumber:q.issueNumber,transferStatus:'VERIFIED',evidenceStatus:'COMPLETE',executionStatus:b?'SUCCEEDED':'PASS',installationStatus:'SUCCEEDED',postcheckStatus:'PASS',receiptSha256:evidenceSha256,evidenceSha256,details:a?{requestBodySha256:evidenceSha256,request:{requestId:q.requestId,operation:q.operation}}:{resultStatus:'SUCCEEDED'}};
 };
 const collector=createOfficialInstallationCollector({officialReader:{read:read('legacy')},...(mode==='legacy'?{}:{controllerOfficialReader:{read:read('controller')}}),selectRequest,publicRepositories:[repository],verifyCurrentInstallation:async component=>({component,repository,installedSha,evidenceSha256,observedAt:now,installationVerified:true,scope:'LANE_INSTALLATION',lane:component,mode:'NATIVE',selectedVerified:true,selectedSha:installedSha,selectedManifestSha256:evidenceSha256})});
 return {calls,collector};
}
for(const mode of ['split','reject','legacy'])test('component routing '+mode,async()=>{
 const {calls,collector}=fixture(mode),out=await collector.collect({now,maxAgeMs:1000});
 assert.deepEqual(calls,[[mode==='legacy'?'legacy':'controller',1],['legacy',2],['legacy',3],['legacy',4]]);
 assert.deepEqual(Object.keys(out.observations),mode==='reject'?['6','7','8']:['5','6','7','8']);
});
