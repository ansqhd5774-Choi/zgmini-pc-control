import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectCompanyUniverseSources,summarizeArchiveNames,summarizeStockRows} from '../controller/company-universe-sources-readonly.mjs';
const digest=b=>createHash('sha256').update(b).digest('hex');
const put=(p,b)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,b)};
test('existing private sources: raw and projection SHA, CIK archive inventory, no raw output',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-company-a-'));
 try{
  const base=path.join(root,'pc-writer'),day='2026-12-03',stem=path.join(base,'marketparquet-paid','stock_daily',day+'.parquet');
  const raw=Buffer.from('fixture-private-raw'),hash=digest(raw),rows=[{date:day,symbol:'PRIVATE_TICKER',close:123,volume:0},{date:day,symbol:'B',close:10,volume:20}];
  const projection=Buffer.from(JSON.stringify({sha256:hash,rows}));
  put(stem,raw);put(stem+'.rows.json',projection);
  put(stem+'.json',JSON.stringify({schema:'ZGMINI_MP_PAID_FILE_V1',plan:'full',assetType:'stock_daily',date:day,sha256:hash,projectionSha256:digest(projection),bytes:raw.length,rows:2}));
  const incoming=path.join(base,'manual-input','e1-r5','incoming');
  put(path.join(incoming,'companyfacts.zip'),'fixture archive');
  put(path.join(incoming,'companyfacts','CIK0000000001.json'),'{}');
  let invoked=0;const execFile=(bin,args,opts)=>{assert.equal(opts.timeout,45000);invoked++;assert.equal(args[0],'-tf');assert.equal(args[1],path.join(incoming,'companyfacts.zip'));return 'CIK0000000001.json\nCIK0000000002.json\n';};
  const a=inspectCompanyUniverseSources(root,{execFile});
  assert.equal(a.status,'PASS');assert.equal(a.stockDaily.state,'LATEST_RAW_AND_PROJECTION_SHA_VERIFIED');assert.equal(a.stockDaily.rows,2);
  assert.equal(a.secArchive.uniqueCikEntries,2);assert.equal(a.secFacts.fileCount,1);assert.equal(a.secSubmissions.state,'MISSING');
  assert.equal(invoked,1);assert.equal(a.providerCalls,0);assert.equal(a.operationalWrites,0);assert.equal(a.d1Writes,0);
  assert.doesNotMatch(JSON.stringify(a),/PRIVATE_TICKER|fixture-private-raw/);
  put(stem,'tampered');
  const b=inspectCompanyUniverseSources(root,{execFile});assert.equal(b.stockDaily.state,'SHA_MISMATCH');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('archive counts distinct CIK and rejects path traversal member names',()=>{
 assert.deepEqual(summarizeArchiveNames(['CIK0000000001.json','companyfacts/CIK0000000001.json','../CIK0000000002.json']),{uniqueCikEntries:1,duplicateCikEntries:1,otherEntries:1});
});
test('missing existing data directory is unknown, not zero coverage',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-company-empty-'));
 try{const a=inspectCompanyUniverseSources(root);assert.equal(a.status,'STATE_UNKNOWN');assert.equal(a.stockDaily,undefined);}finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('invalid date or price rows and duplicate symbols remain distinct',()=>{
 const day='2026-12-03',r={schema:'ZGMINI_MP_PAID_FILE_V1',plan:'full',assetType:'stock_daily',date:day,sha256:'a',rows:3};
 const p={sha256:'a',rows:[{date:day,symbol:'X',close:1,volume:0},{date:day,symbol:'X',close:0,volume:3},{date:'2026-12-02',symbol:'Y',close:2,volume:1}]};
 assert.deepEqual(summarizeStockRows(r,p,day),{rows:3,uniqueSymbols:2,duplicateSymbols:1,validPriceVolumeRows:1,invalidRows:2});
});

test('company source reader fits the existing light A admission contract',()=>{
 const policy=JSON.parse(fs.readFileSync(new URL('../config/operations.json',import.meta.url),'utf8'));
 const op=policy.operations['company-universe-sources-readonly'];
 assert.deepEqual(op,{grade:'A',timeoutSeconds:90,resource:'light'});
});
