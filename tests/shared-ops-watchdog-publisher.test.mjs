import test from 'node:test';
import assert from 'node:assert/strict';
import {createWatchdogSharedOpsPublisher} from '../tools/shared-ops-watchdog-publisher.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-19T17:00:00.000Z';
function fixture(){
 let body='<!-- shared-ops-snapshot:start -->\n31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n<!-- shared-ops-snapshot:end -->';
 const state={auth:true,exclusive:true,owner:{pid:7,nonce:'n'},writes:0,badRead:false};
 const publisher=createWatchdogSharedOpsPublisher({pid:7,nonce:'n',readOwner:()=>state.owner,authorize:()=>state.auth,exclusive:()=>state.exclusive,clock:()=>now,publicRepositories:[repo],reader:{repositorySnapshot:async()=>({[repo]:'a'.repeat(40)})},createInstallation:async()=>({collect:async()=>({observations:{5:{verified:true,observedAt:now,source:'sha256:'+'b'.repeat(64),value:{repository:repo,installedSha:'c'.repeat(40),scope:'INSTALLED'}}}})}),run:async args=>{
 if(args.includes('PATCH')){state.writes++;body=args.at(-1).slice(5);}
 return JSON.stringify({number:8074,repository_url:'https://api.github.com/repos/'+repo,user:{id:327938088},state:'open',body:state.badRead&&state.writes&&args.includes('GET')?'changed':body});
 }});
 return {state,publisher,body:()=>body};
}
test('publishes verified Controller projection and skips unchanged',async()=>{const f=fixture();assert.equal((await f.publisher.publish()).status,'PUBLISHED');assert.match(f.body(),/5\. 최종 운영 Controller SHA — VALID/);assert.equal((await f.publisher.publish()).status,'UNCHANGED');assert.equal(f.state.writes,1);});
test('authorization and exclusive ownership fail closed',async()=>{for(const key of ['auth','exclusive']){const f=fixture();f.state[key]=false;await assert.rejects(f.publisher.publish(),/UNVERIFIED/);assert.equal(f.state.writes,0);}});
test('owner mismatch blocks writes',async()=>{const f=fixture();f.state.owner.nonce='other';await assert.rejects(f.publisher.publish(),/UNVERIFIED/);assert.equal(f.state.writes,0);});
test('concurrent publication rejected',async()=>{const f=fixture();const first=f.publisher.publish();await assert.rejects(f.publisher.publish(),/BUSY/);await first;assert.equal(f.state.writes,1);});
test('readback mismatch never reports success',async()=>{const f=fixture();f.state.badRead=true;await assert.rejects(f.publisher.publish(),/READBACK_MISMATCH/);assert.equal(f.state.writes,1);});

test('owner changes during authorization before any API call',async()=>{
 const f=fixture();
 let reads=0,calls=0;
 const publisher=createWatchdogSharedOpsPublisher({pid:7,nonce:'n',readOwner:()=>({pid:7,nonce:++reads===1?'n':'changed'}),authorize:()=>true,exclusive:()=>true,run:async()=>{calls++;},createInstallation:async()=>null,reader:{repositorySnapshot:async()=>({})},publicRepositories:[repo]});
 await assert.rejects(publisher.publish(),/WATCHDOG_OWNER_CHANGED/);
 assert.equal(calls,0);
});
test('real Controller verifier rejects mismatched live SHA',async()=>{
 const {createControllerInstallationVerifier}=await import('../tools/shared-ops-installation-result-provider.mjs');
 const installed='a'.repeat(40),hash='b'.repeat(64),requestId='test';
 const ledger={schema:'ZGMINI_PC_UPDATE_RESULT_V1',requestId,status:'PASS',phase:'PASS',code:'APPROVED_UPDATE_AND_DIAGNOSTIC_VERIFIED',targetSha:installed,actualInstalledSha:installed,postcheck:{status:'PASS',actualExecutionSha:installed},evidenceSha256:hash};
 const host={repository:repo,actualControllerSha:installed,supervisorIdentityVerified:true,supervisorFresh:true,supervisorChildrenVerified:true,controllerFilesVerified:true,evidenceSha256:hash,observedAt:now};
 const verify=createControllerInstallationVerifier({readAuthenticatedMaintenanceLedger:async()=>ledger,readAuthenticatedControllerHost:async()=>host,authorizePublication:async()=>true});
 const raw={request:{route:'INDEPENDENT_B',issueNumber:1,receiptSha256:hash,resultSha256:hash},result:{route:'INDEPENDENT_B',issueNumber:1,receiptSha256:hash,evidenceSha256:hash,executionStatus:'SUCCEEDED',installationStatus:'SUCCEEDED',postcheckStatus:'PASS',transferStatus:'VERIFIED',evidenceStatus:'COMPLETE',details:{actualControllerSha:installed,postcheckEvidenceSha256:hash,requestId}}};
 assert.equal((await verify(raw)).installedSha,installed);
 host.actualControllerSha='c'.repeat(40);
 assert.equal(await verify(raw),null);
});
