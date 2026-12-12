import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const launcher=fs.readFileSync(path.join(here,'core-release-launcher.mjs'),'utf8');
const archive=fs.readFileSync(path.join(here,'archive-run.mjs'),'utf8');
function embedded(s){
 const start=s.indexOf('const archiveHandoff6876=(()=>{');
 const end=s.indexOf('\n})();',start);
 assert.ok(start>=0&&end>start,'handoff block missing');
 return s.slice(start,end+6);
}
test('launcher and archive carry identical handoff implementation',()=>assert.equal(embedded(launcher),embedded(archive)));
test('successful consume fsyncs exclusive claim before deleting transient receipt',()=>{
 const s=embedded(archive),claim=s.indexOf("fs.openSync(p+'.consumed','wx')"),sync=s.indexOf('fs.fsyncSync(claim)',claim),deleteReceipt=s.indexOf('fs.unlinkSync(p);',sync),deleteClaim=s.indexOf("fs.unlinkSync(p+'.consumed');",deleteReceipt),success=s.indexOf("status:'CANDIDATE_CONSUMED'",deleteClaim);
 assert.ok(claim>=0&&sync>claim&&deleteReceipt>sync&&deleteClaim>deleteReceipt&&success>deleteClaim);
});
test('ambiguous and failed consumes do not run success cleanup',()=>{
 const s=embedded(archive),start=s.indexOf('function consumeInvocationCandidate('),end=s.indexOf('\n}',start);
 const body=s.slice(start,end);
 assert.ok(body.indexOf('verifyReceipt(r,consumer,context)!==true')<body.indexOf("fs.openSync(p+'.consumed','wx')"));
 assert.ok(body.indexOf("return {status:'CANDIDATE_UNAVAILABLE'")>body.indexOf("return {status:'CANDIDATE_CONSUMED'"));
});
test('capacity remains bounded and rejects unexpected filenames',()=>{
 const s=embedded(archive);
 assert.ok(s.includes('const MAX_RECEIPT_AGE=24*60*60*1000,MAX_ENTRIES=256;'));
 assert.ok(s.includes('/^archive-\\d+-\\d+\\.json(?:\\.consumed)?$/'));
});
test('freshness excludes future and older than 24h identities',()=>{
 const s=embedded(archive);
 assert.ok(s.includes('identity.outerCreatedMs<=now&&now-identity.outerCreatedMs<=MAX_RECEIPT_AGE'));
});
