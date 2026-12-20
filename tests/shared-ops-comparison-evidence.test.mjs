import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {encodeComparisonEvidence,recoverComparisonEvidence} from '../tools/shared-ops-comparison-evidence.mjs';
const input={repository:'owner/repo',installed:'a'.repeat(40),main:'b'.repeat(40),result:{identity:'DIFFERENT',lineage:'MAIN_AHEAD',pendingCommits:1,changedFiles:['a.js']}};
const bytes=encodeComparisonEvidence(input);
const good={authenticated:true,artifactId:1,expired:false,expiresAt:'2030-01-01T00:00:00Z',bytes,evidenceSha256:createHash('sha256').update(bytes).digest('hex')};
const read=(a=good,p={})=>recoverComparisonEvidence({...input,artifactId:1,authority:async()=>a,now:Date.parse('2026-12-21'),...p});
test('authenticated immutable comparison evidence',async()=>assert.deepEqual(await read(),input.result));
test('reject forged, altered, expired or mismatched evidence',async()=>{
 for(const a of [{...good,authenticated:false},{...good,bytes:Buffer.from('forged')},{...good,expired:true},{...good,expiresAt:'2025-01-01T00:00:00Z'},{...good,artifactId:2}])assert.equal(await read(a),null);
 assert.equal(await read(good,{main:'c'.repeat(40)}),null);
 assert.equal(await read(good,{installed:'c'.repeat(40)}),null);
});
