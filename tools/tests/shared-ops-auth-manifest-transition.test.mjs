
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {sharedOpsAuthFiles as v1,sharedOpsAuthFilesV2 as v2,sharedAuthManifestPaths,planSharedAuthV2Transition} from '../shared-ops-install-approval.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
const manifest=(paths,version)=>({schema:'ZGMINI_SHARED_OPS_AUTH_V'+version,files:paths.map(path=>({path,sha256:hash(path)}))});
const fixture=(version=1)=>{const prior=manifest(version===1?v1:v2,version),target=manifest(v2,2),pins=new Map(prior.files.map(e=>[e.path,e.sha256]));return {prior,target,priorDigest:hash(JSON.stringify(prior)),targetDigest:hash(JSON.stringify(target)),hash,readDigest:p=>pins.get(p)??null};};
test('V1 and V2 exact ordered lists',()=>{assert.equal(v1.length,19);assert.equal(v2.length,23);assert.equal(new Set(v2).size,23);assert.equal(sharedAuthManifestPaths(manifest(v1,1)),v1);assert.equal(sharedAuthManifestPaths(manifest(v2,2)),v2);});
test('19 to 23 transition and inverse recovery plan',()=>{const p=planSharedAuthV2Transition(fixture());assert.deepEqual(p.replace,v1);assert.deepEqual(p.create,v2.slice(19));assert.deepEqual(p.restore,v1);assert.deepEqual(p.remove,v2.slice(19));});
test('23 to 23 transition',()=>{const p=planSharedAuthV2Transition(fixture(2));assert.deepEqual(p.replace,v2);assert.deepEqual(p.create,[]);assert.deepEqual(p.remove,[]);});
for(const [name,mutate] of [
 ['missing',m=>m.files.pop()],['duplicate',m=>m.files[1]=m.files[0]],['order',m=>m.files.reverse()],['extra',m=>m.files.push(m.files[0])],['invalid hash',m=>m.files[0].sha256+='\n'],['extra key',m=>m.files[0].extra=true],['downgrade',m=>{m.schema='ZGMINI_SHARED_OPS_AUTH_V1';m.files=m.files.slice(0,19);}]
])test('reject '+name,()=>{const f=fixture();mutate(f.target);f.targetDigest=hash(JSON.stringify(f.target));assert.equal(planSharedAuthV2Transition(f),null);});
test('reject prior digest drift',()=>{const f=fixture();f.priorDigest='0'.repeat(64);assert.equal(planSharedAuthV2Transition(f),null);});
test('reject target digest drift',()=>{const f=fixture();f.targetDigest='0'.repeat(64);assert.equal(planSharedAuthV2Transition(f),null);});
test('reject existing new file',()=>{const f=fixture(),read=f.readDigest;f.readDigest=p=>p===v2[19]?hash(p):read(p);assert.equal(planSharedAuthV2Transition(f),null);});
test('reject missing or changed old file',()=>{for(const value of [null,'0'.repeat(64)]){const f=fixture(),read=f.readDigest;f.readDigest=p=>p===v1[0]?value:read(p);assert.equal(planSharedAuthV2Transition(f),null);}});
test('reject read failure',()=>{const f=fixture();f.readDigest=()=>{throw Error('read');};assert.equal(planSharedAuthV2Transition(f),null);});
