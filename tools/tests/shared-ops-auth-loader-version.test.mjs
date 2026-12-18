import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedOpsAuthLoaderPaths} from '../runner-watchdog.mjs';
import {sharedOpsAuthFiles as v1,sharedOpsAuthFilesV2 as v2} from '../shared-ops-install-approval.mjs';
const manifest=(paths,v)=>({schema:'ZGMINI_SHARED_OPS_AUTH_V'+v,files:paths.map(path=>({path,sha256:'a'.repeat(64)}))});
for(const [paths,v] of [[v1,1],[v2,2]])test('loader matches installer V'+v,()=>assert.deepEqual(sharedOpsAuthLoaderPaths(manifest(paths,v)),paths));
for(const [name,mutate] of [['missing',m=>m.files.pop()],['order',m=>m.files.reverse()],['duplicate',m=>m.files[1]=m.files[0]],['extra',m=>m.files.push(m.files[0])],['hash',m=>m.files[0].sha256+='\n'],['schema',m=>m.schema='V3']])test('loader rejects '+name,()=>{const m=manifest(v2,2);mutate(m);assert.equal(sharedOpsAuthLoaderPaths(m),null);});
