import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOfficialControllerInventoryReader} from '../tools/shared-ops-controller-inventory-reader.mjs';
import {createRepositorySnapshotCollector} from '../tools/shared-ops-integrated-collector.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',pin='a'.repeat(40),installed='b'.repeat(40),now='2026-12-19T00:00:00.000Z';
const record={schema:'ZGMINI_PC_PROCESS_INVENTORY_RESULT_V1',requestId:'inventory-1',role:'operating',status:'PASS',code:'PROCESS_INVENTORY_COLLECTED',operationalWrites:0,providerCalls:0,d1Writes:0,maintenance:{status:'PASS',code:'MAINTENANCE_SOURCE_READONLY',localRuntimeObservation:'OBSERVED',integrityState:'VERIFIED',runtimeSignals:{controllerFilesVerified:true},actualControllerSha:installed,observedAtUtc:now,installLockReadbackVerified:true,installLockHeld:false,installLockRecoveryRequired:false}};
const bytes=Buffer.from(JSON.stringify(record));
const blobSha=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex');
const base={authenticated:true,publicationAllowed:true,latestVerified:true,role:'operating',revision:pin,observedAt:now,requestId:'inventory-1',path:'results/pc-process-inventory-123-1-operating.json'};
function setup(ref=base,file={bytes,blobSha,revision:pin}){
 const reader={repositorySnapshot:async()=>({[repository]:pin}),snapshotFile:async()=>file};
 return createOfficialControllerInventoryReader({reader,locate:async()=>ref})({now,maxAgeMs:300000});
}
test('authenticated pinned operating inventory projects controller SHA',async()=>{
 const result=await setup();assert.equal(result.record.maintenance.actualControllerSha,installed);assert.equal(result.authenticated,true);
});
test('rejects unverified, stale, wrong pin, wrong role, and wrong artifact',async()=>{
 for(const change of [{authenticated:false},{latestVerified:false},{revision:'c'.repeat(40)},{role:'handoff'},{observedAt:'2026-12-18T00:00:00.000Z'},{path:'results/maintenance-inventory-1.json'}])
  assert.equal(await setup({...base,...change}),null);
});
test('rejects corrupt blob and invalid runtime evidence',async()=>{
 assert.equal(await setup(base,{bytes,blobSha:'c'.repeat(40),revision:pin}),null);
 const broken=Buffer.from(JSON.stringify({...record,maintenance:{...record.maintenance,installLockHeld:true}}));
 const hash=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+broken.length+'\0'),broken])).digest('hex');
 assert.equal(await setup(base,{bytes:broken,blobSha:hash,revision:pin}),null);
});

test('repository collector wires authenticated inventory locator and rejects conflicting sources',async()=>{
 const repositories=[{name:repository,private:false,id:1442936296}];
 assert.throws(()=>createRepositorySnapshotCollector({token:'fixture',repositories,controllerInventoryReader:async()=>null,controllerInventoryLocator:async()=>base}),/CONTROLLER_SOURCE_CONFLICT/);
 const collector=createRepositorySnapshotCollector({token:'fixture',repositories,controllerInventoryLocator:async()=>({...base,authenticated:false})});
 assert.equal(typeof collector.collect,'function');
});

test('historical evidence cannot be promoted even when fresh and authenticated',async()=>{
 assert.equal(await setup({...base,historicalOnly:true}),null);
});
test('live inventory rejects future and expired observations and changed revision',async()=>{
 for(const change of [{observedAt:'2026-12-19T00:00:00.001Z'},{observedAt:'2026-12-18T23:54:59.999Z'},{revision:'d'.repeat(40)},{publicationAllowed:false}])assert.equal(await setup({...base,...change}),null);
});
