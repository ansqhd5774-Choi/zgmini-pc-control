import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSnapshot} from '../tools/shared-ops-snapshot.mjs';
import {createSharedOpsPublisher,createCollectedSharedOpsPublisher,renderManagedSnapshot,restoreManagedSnapshot} from '../tools/shared-ops-publisher.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',now='2026-12-19T00:00:00.000Z';
const initial='prefix\n<!-- shared-ops-snapshot:start -->\n31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n<!-- shared-ops-snapshot:end -->\nsuffix';
const snapshot=(at=now,value='x')=>buildSnapshot({now:at,maxAgeMs:60000,observations:{1:{verified:true,observedAt:at,source:'test',value}}});
function fixture({body=initial,s=snapshot(),drift=false,badReadback=false}={}){
 let writes=0,reads=0;
 const transport={read:async()=>({repository:repo,issue:8074,state:'open',body:++reads===2&&drift?body+'drift':body}),updateBody:async x=>{writes++;body=badReadback?'wrong':x.body;}};
 const publisher=createSharedOpsPublisher({transport,serialize:async(key,fn)=>{assert.equal(key,'shared-ops-8074');return fn();},collect:async()=>s});
 return {publisher,writes:()=>writes,body:()=>body};
}
test('initial publication preserves surrounding body and 31 labels',async()=>{const f=fixture();assert.equal((await f.publisher.publish()).status,'PUBLISHED');assert.equal(f.writes(),1);assert.ok(f.body().startsWith('prefix'));assert.ok(f.body().endsWith('suffix'));assert.equal(f.body().split('\n').filter(x=>/^\d+\. /.test(x)).length,31);});
test('unchanged skips writes',async()=>{const f=fixture();await f.publisher.publish();assert.equal((await f.publisher.publish()).status,'UNCHANGED');assert.equal(f.writes(),1);});
test('older snapshot skipped',async()=>{const f=fixture({s:snapshot('2026-12-19T00:01:00.000Z')});await f.publisher.publish();const g=fixture({body:f.body()});assert.equal((await g.publisher.publish()).status,'OLDER_SKIPPED');assert.equal(g.writes(),0);});
test('same time conflict',async()=>{const f=fixture();await f.publisher.publish();const g=fixture({body:f.body(),s:snapshot(now,'y')});await assert.rejects(g.publisher.publish(),/SAME_TIME_CONFLICT/);assert.equal(g.writes(),0);});
test('body drift blocks update',async()=>{const f=fixture({drift:true});await assert.rejects(f.publisher.publish(),/BODY_CHANGED/);assert.equal(f.writes(),0);});
test('readback mismatch',async()=>{const f=fixture({badReadback:true});await assert.rejects(f.publisher.publish(),/READBACK_MISMATCH/);assert.equal(f.writes(),1);});
test('invalid markers',async()=>{const f=fixture({body:'no markers'});await assert.rejects(f.publisher.publish(),/MANAGED_REGION/);assert.equal(f.writes(),0);});
test('invalid hash',async()=>{const f=fixture({s:{...snapshot(),hash:'a'.repeat(64)}});await assert.rejects(f.publisher.publish(),/HASH_MISMATCH/);assert.equal(f.writes(),0);});
test('markup escaped',async()=>{const f=fixture({s:snapshot(now,'<!-- @user -->')});await f.publisher.publish();assert.ok(!f.body().includes('<!-- @user -->'));});

test('collector connection publishes once and preserves stale data on failure',async()=>{
 let body=initial,writes=0,at=now,available=true;
 const transport={read:async()=>({repository:repo,issue:8074,state:'open',body}),updateBody:async x=>{body=x.body;writes++;}};
 const collector={collect:async({now,maxAgeMs,previous})=>buildSnapshot({now,maxAgeMs,previous,observations:available?{1:{verified:true,observedAt:now,source:'test',value:'x'}}:{}})};
 const publisher=createCollectedSharedOpsPublisher({transport,serialize:async(key,fn)=>{assert.equal(key,'shared-ops-8074');return fn();},collector,clock:()=>at,maxAgeMs:60000});
 assert.equal((await publisher.publish()).status,'PUBLISHED');
 at='2026-12-19T00:00:01.000Z';
 assert.equal((await publisher.publish()).status,'UNCHANGED');
 available=false;at='2026-12-19T00:00:02.000Z';
 assert.equal((await publisher.publish()).status,'PUBLISHED');
 assert.equal(writes,2);assert.match(body,/1\. 저장소 목록 및 접근 경로 — STALE/);
 assert.ok(body.startsWith('prefix')&&body.endsWith('suffix'));
});

test('restart restores published values and blocks duplicate writes',async()=>{
 let body=initial,writes=0,at=now,available=true;
 const transport={read:async()=>({repository:repo,issue:8074,state:'open',body}),updateBody:async x=>{body=x.body;writes++;}};
 const make=()=>createCollectedSharedOpsPublisher({transport,serialize:async(k,fn)=>fn(),clock:()=>at,maxAgeMs:60000,collector:{collect:async({now,maxAgeMs,previous})=>buildSnapshot({now,maxAgeMs,previous,observations:available?{1:{verified:true,observedAt:now,source:'test',value:'x & < @ — 출처 "y"'}}:{}})}});
 await make().publish();at='2026-12-19T00:00:01.000Z';
 assert.equal((await make().publish()).status,'UNCHANGED');
 available=false;at='2026-12-19T00:00:02.000Z';
 assert.equal((await make().publish()).status,'PUBLISHED');
 assert.match(body,/1\. 저장소 목록 및 접근 경로 — STALE/);assert.equal(writes,2);
 body=body.replace('x &amp;','z &amp;');
 await assert.rejects(make().publish(),/HASH_MISMATCH/);assert.equal(writes,2);
});

const notice="**상태: NOT_INITIALIZED — 자동 수집·갱신 기능 미개발. 아래 UNKNOWN은 실제 운영 장애를 의미하지 않는다.**\n\n";
const withNotice=initial.replace('<!-- shared-ops-snapshot:start -->',notice+'<!-- shared-ops-snapshot:start -->');
test('first publication removes exact initialization notice once',async()=>{const f=fixture({body:withNotice});await f.publisher.publish();assert.ok(!f.body().includes(notice));assert.ok(f.body().startsWith('prefix\n<!-- shared-ops-snapshot:start -->'));assert.ok(f.body().endsWith('suffix'));assert.equal((await f.publisher.publish()).status,'UNCHANGED');assert.equal(f.writes(),1);});
test('failed initial publication preserves notice',async()=>{const f=fixture({body:withNotice,drift:true});await assert.rejects(f.publisher.publish(),/BODY_CHANGED/);assert.equal(f.body(),withNotice);assert.equal(f.writes(),0);});
test('unrelated initialization text remains untouched',async()=>{const body=withNotice.replace('미개발.','미개발 상태.');const f=fixture({body});await f.publisher.publish();assert.ok(f.body().includes('미개발 상태.'));});

test('legacy labels restore with original hash and migrate once',async()=>{const s=snapshot();const region=renderManagedSnapshot(s,true);assert.deepEqual(restoreManagedSnapshot(region),{...s,changed:false});const body=initial.replace(/\n31\. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n/,region);const f=fixture({body,s});assert.equal((await f.publisher.publish()).status,'PUBLISHED');assert.ok(f.body().includes('6. Writer A 인증 실행 소스 SHA'));assert.equal((await f.publisher.publish()).status,'UNCHANGED');assert.equal(f.writes(),1);});
