import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {independentCasFiles} from '../tools/independent-cas-bundle-verifier.mjs';
import {independentCasBundleFiles} from '../tools/runner-watchdog.mjs';
test('every transitive local runtime import is verified before import',()=>{
 const seen=new Set();
 function visit(rel){if(seen.has(rel))return;seen.add(rel);
  const source=fs.readFileSync(new URL('../'+rel,import.meta.url),'utf8');
  for(const match of source.matchAll(/from\s+['"]([.][^'"]+)['"]/g))
   visit(path.posix.normalize(path.posix.join(path.posix.dirname(rel),match[1])));
 }
 visit('tools/independent-cas-watchdog-runtime.mjs');
 assert.ok([...seen].every(file=>independentCasFiles.includes(file)),
  'every statically reachable local import must be pinned; extra pinned modules may be dynamically loaded or independently installed');
 assert.deepEqual(independentCasBundleFiles,independentCasFiles);
});
