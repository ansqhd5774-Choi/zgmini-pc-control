import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSnapshot} from '../tools/shared-ops-snapshot.mjs';
import {authenticateRestoredSnapshot,renderManagedSnapshot,restoreManagedSnapshot} from '../tools/shared-ops-publisher.mjs';
const now='2026-12-21T00:00:00.000Z';
const snapshot=buildSnapshot({now,maxAgeMs:300000});
const proof=async x=>({...x,authenticated:true,complete:true});
test('restart roundtrip requires independent authority',async()=>{
 const restored=restoreManagedSnapshot(renderManagedSnapshot(snapshot));
 assert.equal(await authenticateRestoredSnapshot(restored),null);
 assert.deepEqual(await authenticateRestoredSnapshot(restored,proof),restored);
});
test('forged snapshot rejected before authority call',async()=>{
 const forged=structuredClone(snapshot);forged.hash='0'.repeat(64);
 let called=false;
 assert.equal(await authenticateRestoredSnapshot(forged,async x=>{called=true;return proof(x);}),null);
 assert.equal(called,false);
});
for(const [name,change] of [['wrong digest',{hash:'0'.repeat(64)}],['incomplete',{complete:false}],['unauthenticated',{authenticated:false}],['wrong time',{generatedAt:'2026-12-20T00:00:00.000Z'}]]){
 test(name,async()=>assert.equal(await authenticateRestoredSnapshot(snapshot,async x=>({...await proof(x),...change})),null));
}
test('authority failure stays closed',async()=>assert.equal(await authenticateRestoredSnapshot(snapshot,async()=>{throw Error('unavailable');}),null));
