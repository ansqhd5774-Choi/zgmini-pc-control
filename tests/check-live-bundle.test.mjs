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
  assert.equal(result.observation,'PRESENT_IN_REFERENCED_SCRIPT');
  assert.equal(result.assets[0].sha256,createHash('sha256').update(js).digest('hex'));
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
