import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inspectLiveBundle } from '../tools/check-live-bundle.mjs';

const route = 'https://example.com/detail';
const mock = (html, scripts = {}) => async url => {
  if (url === route) return new Response(html, {headers: {'cache-control':'no-cache'}});
  if (!(url in scripts)) return new Response('', {status:404});
  return new Response(scripts[url]);
};

test('records referenced script evidence without claiming deployment parity', async () => {
  const js = 'const rotation = 1;';
  const result = await inspectLiveBundle({route, pattern:'rotation', fetchImpl:mock('<script src="/a.js"></script>', {'https://example.com/a.js':js})});
  assert.equal(result.observation,'PRESENT_IN_HEURISTIC_SCRIPT_CANDIDATE');
  assert.equal(result.assets[0].sha256,createHash('sha256').update(js).digest('hex'));
  assert.equal(result.pattern,'rotation');
  assert.equal(result.route.cacheControl,'no-cache');
  assert.equal(result.deploymentParity,'UNKNOWN');
  assert.equal(result.domBehavior,'UNKNOWN');
});
test('missing symbol remains unknown', async () => {
  const result = await inspectLiveBundle({route,pattern:'rotation',fetchImpl:mock('<script src="/a.js"></script>',{'https://example.com/a.js':'other'})});
  assert.equal(result.observation,'UNKNOWN');
  assert.equal(result.assets[0].matched,false);
});
test('missing asset and external script do not establish absence', async () => {
  const result = await inspectLiveBundle({route,pattern:'rotation',fetchImpl:mock('<script src="/missing.js"></script><script src="https://cdn.example.net/a.js"></script>')});
  assert.equal(result.assets[0].status,404);
  assert.equal(result.assets[0].matched,null);
  assert.equal(result.skipped.length,1);
  assert.equal(result.observation,'UNKNOWN');
});
test('failed page remains unknown', async () => {
  const result = await inspectLiveBundle({route,pattern:'rotation',fetchImpl:async()=>new Response('',{status:503})});
  assert.equal(result.route.status,503);
  assert.equal(result.observation,'UNKNOWN');
});
test('rejects invalid protocol and empty pattern', async () => {
  await assert.rejects(inspectLiveBundle({route:'http://example.com',pattern:'x'}),/HTTPS/);
  await assert.rejects(inspectLiveBundle({route,pattern:''}),/literal/);
});

test('oversize asset preserves error evidence and later assets are inspected', async () => {
  const result = await inspectLiveBundle({route, pattern:'rotation', fetchImpl:mock(
    '<script src="/large.js"></script><script src="/a.js"></script>',
    {'https://example.com/large.js':new Uint8Array(8 * 1024 * 1024 + 1), 'https://example.com/a.js':'rotation'})});
  assert.equal(result.assets[0].error,'BODY_LIMIT');
  assert.equal(result.assets[0].matched,null);
  assert.equal(result.assets[1].matched,true);
});

test('oversize page returns unknown with reason', async () => {
  const result = await inspectLiveBundle({route, pattern:'rotation', fetchImpl:mock(new Uint8Array(8 * 1024 * 1024 + 1))});
  assert.equal(result.route.error,'BODY_LIMIT');
  assert.equal(result.observation,'UNKNOWN');
});

test('fetch failure retains route evidence', async () => {
  const result = await inspectLiveBundle({route, pattern:'rotation', fetchImpl:async()=>{throw new TypeError('network failure');}});
  assert.equal(result.route.url,route);
  assert.equal(result.route.error,'FETCH_FAILED');
  assert.equal(result.observation,'UNKNOWN');
});

test('asset count capped at 16; all requests share deadline', async () => {
  const urls = [];
  const signals = [];
  const result = await inspectLiveBundle({route, pattern:'rotation', fetchImpl:async(url, options)=>{
    urls.push(url); signals.push(options.signal);
    return new Response(url===route ? Array.from({length:17},(_,i)=>'<script src="/'+i+'.js"></script>').join('') : 'rotation');
  }});
  assert.equal(result.assets.length,16);
  assert.equal(urls.length,17);
  assert.ok(result.skipped.includes('ASSET_LIMIT'));
  assert.ok(signals.every(signal=>signal===signals[0]));
});

test('malformed URL and comments are isolated; fragments deduplicated', async () => {
  const result = await inspectLiveBundle({route, pattern:'rotation',fetchImpl:mock(
    '<!-- <script src="/hidden.js"></script> --><script src="https://["></script><script data-src="/fake.js"></script><script src="/a.js#one"></script><script src="/a.js#two"></script>',
    {'https://example.com/a.js':'rotation'})});
  assert.deepEqual(result.skipped,['INVALID_SCRIPT_URL']);
  assert.equal(result.assets.length,1);
  assert.equal(result.assets[0].url,'https://example.com/a.js');
});

test('hashes original bytes rather than decoded replacement characters', async () => {
  const raw = Uint8Array.of(0xff,0xfe,0x61);
  const result = await inspectLiveBundle({route,pattern:'a',fetchImpl:mock('<script src="/a.js"></script>',{'https://example.com/a.js':raw})});
  assert.equal(result.assets[0].sha256,createHash('sha256').update(raw).digest('hex'));
});

 test('non-active markup is only heuristic evidence, never DOM or deployment proof', async () => {
  const result = await inspectLiveBundle({route,pattern:'rotation',fetchImpl:mock('<template><script src="/a.js"></script></template>',{'https://example.com/a.js':'rotation'})});
  assert.equal(result.observation,'PRESENT_IN_HEURISTIC_SCRIPT_CANDIDATE');
  assert.equal(result.coverage,'HEURISTIC_SAME_ORIGIN_SCRIPT_TAG_TEXT_ONLY');
  assert.equal(result.domBehavior,'UNKNOWN');
  assert.equal(result.deploymentParity,'UNKNOWN');
});
