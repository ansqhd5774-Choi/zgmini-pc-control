import test from 'node:test';
import assert from 'node:assert/strict';
import {createMonitorGithubReader} from '../tools/7057-monitor-github.mjs';
const C='ansqhd5774-Choi/zgmini-pc-control',P='ansqhd5774-Choi/zgmini-private-results',a='a'.repeat(40),b='b'.repeat(40);
function fixture(){let cycle=0;const calls=[];const reader=createMonitorGithubReader({token:'fixture',fetchImpl:async(url,opts)=>{const u=new URL(url);calls.push(u);assert.equal(opts.method,'GET');const priv=u.pathname.includes(P),repo=priv?P:C;let data;if(u.pathname.endsWith('/git/ref/heads/main'))data={ref:'refs/heads/main',object:{type:'commit',sha:cycle?'c'.repeat(40):priv?b:a}};else if(u.pathname.includes('/contents/'))data={type:'file',path:'result.json',encoding:'base64',content:'e30=',size:2,sha:a};else data={id:priv?123:1442936296,full_name:repo,private:priv};return {ok:true,json:async()=>data,headers:{get:()=>null}};}});return {reader,calls,advance:()=>cycle++};}
test('repositories resolved independently and pinned per cycle',async()=>{const f=fixture(),s=await f.reader.repositorySnapshot();assert.deepEqual(s,{[C]:a,[P]:b});assert.ok(Object.isFrozen(s));const x=await f.reader.snapshotFile(s,P,'result.json');assert.equal(x.revision,b);assert.equal(f.calls.at(-1).searchParams.get('ref'),b);await f.reader.snapshotFile(s,C,'result.json');assert.equal(f.calls.at(-1).searchParams.get('ref'),a);});
test('new cycle refreshes refs without changing prior snapshot',async()=>{const f=fixture(),s=await f.reader.repositorySnapshot();f.advance();const t=await f.reader.repositorySnapshot();assert.equal(s[P],b);assert.equal(t[P],'c'.repeat(40));});
test('missing repository snapshot blocks before file call',async()=>{const f=fixture();await assert.rejects(f.reader.snapshotFile({[C]:a},P,'result.json'),/SNAPSHOT_REPOSITORY/);assert.equal(f.calls.length,0);});
test('invalid ref or identity fails closed',async()=>{for(const mode of ['ref','identity']){let n=0;const r=createMonitorGithubReader({token:'fixture',fetchImpl:async()=>{n++;return {ok:true,headers:{get:()=>null},json:async()=>n===1?{id:mode==='identity'?1:1442936296,full_name:C,private:false}:{ref:'refs/heads/main',object:{type:'tag',sha:a}}};}});await assert.rejects(r.repositorySnapshot(),mode==='identity'?/REPOSITORY_IDENTITY/:/SNAPSHOT_REF/);assert.equal(n,mode==='identity'?1:2);}});

import {createRepositoryReader} from '../tools/monitor-repository-reader.mjs';
test('shared reader supports independent policies without changing code',async()=>{
 for(const name of ['fixture/alpha','fixture/beta']){
  const calls=[];const r=createRepositoryReader({token:'fixture',repositories:[{name,private:true,id:99}],fetchImpl:async(url,opts)=>{calls.push(url);assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');return {ok:true,headers:{get:()=>null},json:async()=>url.endsWith('/git/ref/heads/main')?{ref:'refs/heads/main',object:{type:'commit',sha:a}}:{full_name:name,private:true,id:99}};}});
  assert.deepEqual(await r.repositorySnapshot(),{[name]:a});assert.equal(calls.length,2);
  await assert.rejects(r.file('fixture/other','x',a),/REPOSITORY_DENIED/);
  await assert.rejects(r.get(name,'@issue-search'),/REPOSITORY_DENIED/);
  await assert.rejects(r.get(name,'../other'),/PATH_INVALID/);
  assert.equal(calls.length,2);
 }
});
test('monitor adapter preserves fixed repository access',async()=>{
 const f=fixture();await assert.rejects(f.reader.file('fixture/other','x',a),/REPOSITORY_DENIED/);assert.equal(f.calls.length,0);
});
test('shared policy is copied and duplicate policy rejected',async()=>{
 const p={name:'fixture/alpha',private:true};const r=createRepositoryReader({token:'fixture',repositories:[p],fetchImpl:async()=>{throw Error('unexpected network');}});p.name='fixture/beta';await assert.rejects(r.get(p.name,''),/REPOSITORY_DENIED/);
 assert.throws(()=>createRepositoryReader({token:'fixture',repositories:[p,p]}),/REPOSITORY_POLICY/);
});
