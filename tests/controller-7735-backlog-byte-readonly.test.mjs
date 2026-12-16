import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {project7735BacklogBytes,inspect7735BacklogBytesReadonly} from '../tools/controller-7735-backlog-byte-readonly.mjs';
const requestId='pc-update-77160000-0000-4000-8000-202612160001';
const clean=()=>({
 schema:'ZGMINI_PC_BACKLOG_V1',requestId,
 pausedAt:'2026-12-16T07:42:00Z',resumedAt:'2026-12-16T07:53:00Z',
 windows:[{pausedAt:'2026-12-16T07:42:00Z',resumedAt:'2026-12-16T07:53:00Z'}],
 replays:{'private-issue':{status:'DONE',ownerToken:'PRIVATE'}}});
test('closed original backlog returns its raw byte hash, no private records',()=>{
 const bytes=Buffer.from(JSON.stringify(clean()));
 const a=project7735BacklogBytes(bytes);
 assert.equal(a.status,'OBSERVED');
 assert.equal(a.backlogSha256,createHash('sha256').update(bytes).digest('hex'));
 assert.equal(a.closedWindows,1);
 assert.equal(a.replayCount,1);
 assert.equal(a.archiveAuthorized,false);
 assert.equal(a.executionAuthorized,false);
 assert.equal(a.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(a),/PRIVATE|private-issue|ownerToken|requestId/);
});
test('open, bad, replay-pending and foreign backlog fail closed',()=>{
 for(const change of [
  j=>j.windows[0].resumedAt=null,
  j=>j.windows[0].resumedAt='2026-12-16T07:00:00Z',
  j=>j.windows=[],
  j=>j.resumedAt=null,
  j=>j.replays['private-issue'].status='RUNNING',
  j=>j.requestId='pc-update-00000000-0000-4000-8000-000000000000',
  j=>j.schema='OTHER',
  j=>j.replays=null
 ]){
  const j=clean();change(j);
  const x=project7735BacklogBytes(Buffer.from(JSON.stringify(j)));
  assert.equal(x.status,'UNVERIFIED');
  assert.equal(x.executionAuthorized,false);
  assert.equal(x.backlogSha256,null);
 }
});
test('fixed source root and file path; missing/unreadable does not fabricate success',()=>{
 const requests=[];
 const bytes=Buffer.from(JSON.stringify(clean()));
 const a=inspect7735BacklogBytesReadonly({read:(p,opt)=>{
  requests.push({p,opt});return {ok:true,bytes};
 }});
 assert.equal(a.status,'OBSERVED');
 assert.equal(requests.length,1);
 assert.match(requests[0].p,/pc-update-77160000-0000-4000-8000-202612160001\.json$/);
 assert.equal(requests[0].opt.maxBytes,131072);
 assert.equal(requests[0].opt.minBytes,2);
 assert.equal(inspect7735BacklogBytesReadonly({read:()=>({ok:false})}).status,'UNVERIFIED');
 assert.equal(inspect7735BacklogBytesReadonly({read:()=>{throw Error('secret');}}).status,'UNVERIFIED');
});
