import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {acquireInstallLock,claimScopedWriterEffect,claimRestoredScopedWriterEffect,createInstallJournal,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';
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

test('restored effect admits one explicit successor without deleting original claim; incomplete and duplicate claims fail closed',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'writer-replan-fixture-'));
 try{
  const sharedLock=path.join(root,'writer.lock'),journalRoot=path.join(root,'journal');
  const effectSha256='a'.repeat(64),first='11111111-1111-4111-8111-111111111111',
   second='22222222-2222-4222-8222-222222222222',third='33333333-3333-4333-8333-333333333333';
  const firstLock=acquireInstallLock({journalRoot,sharedLock,requestId:first});
  let journal;
  try{
   claimScopedWriterEffect({journalRoot,sharedLock,requestId:first,fd:firstLock.fd,effectSha256});
   journal=createInstallJournal({journalRoot,sharedLock,requestId:first,fd:firstLock.fd});
  }finally{releaseInstallClaim({sharedLock,requestId:first,fd:firstLock.fd,retain:false});}
  const leaf=path.join(journalRoot,'effect-'+effectSha256+'.json'),original=fs.readFileSync(leaf);
  const next=acquireInstallLock({journalRoot,sharedLock,requestId:second});
  try{
   const args={journalRoot,sharedLock,requestId:second,fd:next.fd,effectSha256,restoredRequestId:first};
   assert.throws(()=>claimRestoredScopedWriterEffect(args),{code:'WRITER_B_EFFECT_REPLAN_SCOPE_STOP'});
   fs.appendFileSync(journal.journalFile,JSON.stringify({phase:'FINALIZED'})+'\n');
   assert.throws(()=>claimRestoredScopedWriterEffect({...args,restoredRequestId:third}),{code:'WRITER_B_EFFECT_REPLAN_SCOPE_STOP'});
   assert.throws(()=>claimScopedWriterEffect(args),{code:'WRITER_B_DUPLICATE_EFFECT_STOP'});
   claimRestoredScopedWriterEffect(args);
   assert.deepEqual(fs.readFileSync(leaf),original);
   assert.throws(()=>claimRestoredScopedWriterEffect(args),{code:'WRITER_B_DUPLICATE_EFFECT_STOP'});
   assert.throws(()=>acquireInstallLock({journalRoot,sharedLock,requestId:third}),{code:'R17_B_SHARED_INSTALL_BUSY_NOOP_STOP'});
  }finally{releaseInstallClaim({sharedLock,requestId:second,fd:next.fd,retain:false});}
  const last=acquireInstallLock({journalRoot,sharedLock,requestId:third});
  try{assert.throws(()=>claimRestoredScopedWriterEffect({journalRoot,sharedLock,requestId:third,fd:last.fd,effectSha256,restoredRequestId:first}),{code:'WRITER_B_DUPLICATE_EFFECT_STOP'});}
  finally{releaseInstallClaim({sharedLock,requestId:third,fd:last.fd,retain:false});}
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
