import test from 'node:test';
import assert from 'node:assert/strict';
import {createIntegratedSnapshotCollector} from '../tools/shared-ops-integrated-collector.mjs';
const repo='owner/public',main='a'.repeat(40),now='2026-12-19T00:00:00.000Z',args={now,maxAgeMs:60000};
const obs=value=>({verified:true,observedAt:now,source:'test',value});
function fixture(overrides={}){
 const snapshot={[repo]:main};
 return createIntegratedSnapshotCollector({reader:{repositorySnapshot:async()=>({...snapshot,'owner/private':'b'.repeat(40)})},publicRepositories:[repo],installation:{collect:async()=>({observations:{5:obs({installedSha:main})},installations:[{component:'Controller',repository:repo,installed:main,authenticated:true,comparable:true}]})},comparison:{collect:async input=>{assert.deepEqual(input.snapshot,snapshot);return {main:snapshot,results:{Controller:{identity:'MATCH',lineage:'IDENTICAL',pendingCommits:0,changedFiles:[]}}};}},operating:{collect:async()=>({17:obs({scope:'protection',rows:[]}),28:obs('wrong scope')})},resources:{collect:async input=>{assert.deepEqual(input.snapshot,snapshot);return {26:obs({documents:[]})};}},installationEvidence:{collect:async()=>({15:obs('PASS')})},...overrides});
}
test('31 fields and shared pin',async()=>{const s=await fixture().collect(args);assert.equal(Object.keys(s.fields).length,31);assert.equal(s.fields[10].value.Controller,'MATCH');assert.equal(s.fields[12].value.Controller,0);assert.equal(s.fields[15].value,'PASS');assert.equal(s.fields[26].status,'VALID');assert.equal(s.fields[28].status,'UNKNOWN');assert.ok(!JSON.stringify(s).includes('owner/private'));});
test('comparison drift rejected',async()=>{const s=await fixture({comparison:{collect:async()=>({main:{[repo]:'b'.repeat(40)},results:{Controller:{identity:'MATCH'}}})}}).collect(args);assert.equal(s.fields[10].status,'UNKNOWN');});
test('isolated failure preserves prior as stale',async()=>{const previous=await fixture().collect(args);const s=await fixture({operating:{collect:async()=>{throw Error('private error');}}}).collect({...args,previous});assert.equal(s.fields[17].status,'STALE');assert.equal(s.fields[26].status,'VALID');assert.ok(!JSON.stringify(s).includes('private error'));});
test('repository failure does not stop independent collection',async()=>{const s=await fixture({reader:{repositorySnapshot:async()=>{throw Error('failure');}}}).collect(args);assert.equal(s.fields[4].status,'UNKNOWN');assert.equal(s.fields[5].status,'VALID');assert.equal(s.fields[26].status,'UNKNOWN');});
test('unchanged observation does not change hash',async()=>{const previous=await fixture().collect(args);const s=await fixture().collect({...args,previous});assert.equal(s.changed,false);assert.equal(s.hash,previous.hash);});
test('missing evidence remains unknown',async()=>{const s=await fixture({installationEvidence:undefined}).collect(args);assert.equal(s.fields[15].status,'UNKNOWN');assert.equal(s.fields[16].status,'UNKNOWN');});

