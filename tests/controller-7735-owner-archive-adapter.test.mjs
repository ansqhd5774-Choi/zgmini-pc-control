import test from 'node:test';
import assert from 'node:assert/strict';
import {inspect7735OwnerArchive,main} from '../tools/controller-7735-owner-archive-adapter.mjs';

test('Owner archive prepare is blocked outside the verified Windows Desktop',async()=>{
 let verifyCalls=0;
 const result=await inspect7735OwnerArchive({verifyOwner:()=>{verifyCalls++;}});
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'OWNER_ARCHIVE_WINDOWS_DESKTOP_REQUIRED');
 assert.equal(result.archiveAuthorized,false);
 assert.equal(result.executeAuthorized,false);
 assert.equal(result.operationalWrites,0);
 assert.equal(verifyCalls,0);
});

test('the archive CLI accepts only the two fixed modes and no caller paths',async()=>{
 for(const args of [[],['--execute','E:/other'],['--prepare','--force'],['--delete']]){
  const result=await main(args);
  assert.equal(result.status,'BLOCKED');
  assert.equal(result.code,'OWNER_ARCHIVE_FIXED_FLAGS_ONLY');
  assert.equal(result.archiveAuthorized,false);
  assert.equal(result.operationalWrites,0);
 }
});

test('the CLI cannot run the effect from a non-Windows execution environment',async()=>{
 const result=await main(['--execute']);
 assert.equal(result.status,'BLOCKED');
 assert.equal(result.code,'OWNER_ARCHIVE_WINDOWS_DESKTOP_REQUIRED');
 assert.equal(result.archiveAuthorized,false);
 assert.equal(result.executeAuthorized,false);
 assert.equal(result.operationalWrites,0);
 assert.doesNotMatch(JSON.stringify(result),/E:\\\\ZGmini|PRIVATE|token|nonce|ownerPid/i);
});
