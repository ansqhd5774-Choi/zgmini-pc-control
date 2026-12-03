import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {acquireInstallLock,claimScopedWriterEffect,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';
test('scoped local and independent routes share exact effect claim under existing Writer mutex',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'writer-effect-fixture-'));
 try{
  const sharedLock=path.join(root,'writer.lock'),journalRoot=path.join(root,'journal');
  const effectSha256='a'.repeat(64),first='11111111-1111-4111-8111-111111111111',second='22222222-2222-4222-8222-222222222222';
  const lock=acquireInstallLock({journalRoot,sharedLock,requestId:first});
  try{claimScopedWriterEffect({journalRoot,sharedLock,requestId:first,fd:lock.fd,effectSha256});}
  finally{releaseInstallClaim({sharedLock,requestId:first,fd:lock.fd,retain:false});}
  const next=acquireInstallLock({journalRoot,sharedLock,requestId:second});
  try{
   assert.throws(()=>claimScopedWriterEffect({journalRoot,sharedLock,requestId:second,fd:next.fd,effectSha256}),{code:'WRITER_B_DUPLICATE_EFFECT_STOP'});
   claimScopedWriterEffect({journalRoot,sharedLock,requestId:second,fd:next.fd,effectSha256:'b'.repeat(64)});
  }finally{releaseInstallClaim({sharedLock,requestId:second,fd:next.fd,retain:false});}
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
