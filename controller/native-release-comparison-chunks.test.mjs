import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeComparisonChunks as encode,decodeComparisonChunks as decode} from './native-release-comparison-chunks.mjs';
import {projectComparisonReport as project} from './native-release-comparison-report.mjs';
const files=Array.from({length:100},(_,i)=>({path:'file-'+i,state:'match'}));
const result={status:'PASS',denominator:100,counts:{match:100,mismatch:0,missingOnGitHub:0,githubOnly:0},files};
test('round trip and summary digest agree',()=>{const b=encode(result,{chunkBytes:256});assert.ok(b.chunkCount>1);assert.deepEqual(decode(b),files);assert.equal(project(result).detailSha256,b.detailSha256);});
test('reject missing reordered and corrupted chunks',()=>{const b=encode(result,{chunkBytes:256});assert.equal(decode({...b,chunks:b.chunks.slice(1)}),null);assert.equal(decode({...b,chunks:[...b.chunks].reverse()}),null);const c=structuredClone(b);c.chunks[0].sha256='0'.repeat(64);assert.equal(decode(c),null);});
test('reject budgets and inconsistent counts',()=>{assert.equal(encode(result,{maxBytes:1}).status,'STATE_UNKNOWN');assert.equal(project(result,{maxBytes:1}).status,'STATE_UNKNOWN');assert.equal(project({...result,denominator:99}).status,'STATE_UNKNOWN');});
