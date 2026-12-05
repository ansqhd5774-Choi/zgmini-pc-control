import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {buildVersionedConfigBootstrap} from './config-source-cas.mjs';
import {recordReleaseActivationIntent,inspectReleaseActivation,applyJournaledReleaseActivation,recordReleaseBootstrapIntent,inspectReleaseBootstrap,applyJournaledReleaseBootstrap} from './release-activation-journal.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
function fixture(t){
 // Supply a canonical fixture root; do not weaken the production alias rejection.
 const root=fs.realpathSync.native(fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'zgmini-activation-')));
 const requestId='request-5900',sharedLock=path.join(root,'writer-source-install.lock'),journalRoot=path.join(root,'writer-b-install-once'),dir=path.join(journalRoot,requestId),file=path.join(dir,'journal.jsonl'),configPath=path.join(root,'config.json');
 fs.mkdirSync(dir,{recursive:true});const fd=fs.openSync(sharedLock,'wx');fs.writeSync(fd,requestId);fs.fsyncSync(fd);
 t.after(()=>{fs.closeSync(fd);fs.rmSync(root,{recursive:true,force:true});});
 const prefix=['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED'];fs.writeFileSync(file,prefix.map((phase,i)=>JSON.stringify({[i===0?'status':'phase']:phase})).join('\n')+'\n');
 const from='a'.repeat(40),to='b'.repeat(40),previousReceiptSha256='1'.repeat(64),manifestSha256='2'.repeat(64);
 const before=Buffer.from(JSON.stringify({source:from,sourceActivation:previousReceiptSha256,enabled:true})+'\n');fs.writeFileSync(configPath,before);
 const scope={requestId,manifestSha256,previousReceiptSha256,from,to,configBeforeSha256:hash(before)};
 const core={schema:'ZGMINI_WRITER_RELEASE_ACTIVATION_V1',...scope};const receiptSha256=hash(Buffer.from(JSON.stringify(core)+'\n'));
 const after=Buffer.from(before.toString().replace(from,to).replace(previousReceiptSha256,receiptSha256));const intent={...core,receiptSha256,configAfterSha256:hash(after)};
 const args={journalRoot,sharedLock,fd,scope};const inspect=()=>inspectReleaseActivation({journalRoot,configPath,scope});const record=()=>recordReleaseActivationIntent(args,intent);
 return {args,inspect,record,intent,before,after,configPath,file};
}
test('existing request journal records exactly one fsynced activation intent',t=>{const f=fixture(t);assert.equal(f.record(),f.intent.receiptSha256);const bytes=fs.readFileSync(f.file);assert.equal(JSON.parse(bytes.toString().trimEnd().split('\n').at(-1)).intent.receiptSha256,f.intent.receiptSha256);assert.throws(f.record,{code:'WRITER_ACTIVATION_ALREADY_RECORDED_STOP'});assert.deepEqual(fs.readFileSync(f.file),bytes)});
test('interrupted before config replacement leaves before evidence, no retry',t=>{const f=fixture(t);f.record();const r=f.inspect();assert.equal(r.status,'BEFORE_CONFIG_OBSERVED');assert.equal(r.retryAllowed,false);assert.equal(r.activationAllowed,false)});
test('lost response after actual config replacement is recovered read-only',t=>{const f=fixture(t);f.record();const j=fs.readFileSync(f.file);fs.writeFileSync(f.configPath,f.after);assert.equal(f.inspect().status,'AFTER_CONFIG_OBSERVED');assert.deepEqual(fs.readFileSync(f.file),j);assert.deepEqual(fs.readFileSync(f.configPath),f.after)});
test('unrelated config change or source/receipt mismatch remains unknown',t=>{const f=fixture(t);f.record();fs.writeFileSync(f.configPath,f.after.toString().replace('true','false'));assert.equal(f.inspect().status,'STATE_UNKNOWN');fs.writeFileSync(f.configPath,f.after.toString().replace(f.intent.receiptSha256,'3'.repeat(64)));assert.equal(f.inspect().status,'STATE_UNKNOWN')});
test('wrong lock descriptor refuses without journal append',t=>{const f=fixture(t),other=fs.openSync(f.configPath,'r'),j=fs.readFileSync(f.file);try{assert.throws(()=>recordReleaseActivationIntent({...f.args,fd:other},f.intent),{code:'WRITER_ACTIVATION_LOCK_OWNER_STOP'})}finally{fs.closeSync(other)}assert.deepEqual(fs.readFileSync(f.file),j)});
test('wrong manifest or altered receipt refuses before append',t=>{const f=fixture(t),j=fs.readFileSync(f.file);assert.throws(()=>recordReleaseActivationIntent(f.args,{...f.intent,manifestSha256:'3'.repeat(64)}),{code:'WRITER_ACTIVATION_INTENT_SCOPE_STOP'});assert.throws(()=>recordReleaseActivationIntent(f.args,{...f.intent,receiptSha256:'3'.repeat(64)}),{code:'WRITER_ACTIVATION_INTENT_HASH_STOP'});assert.deepEqual(fs.readFileSync(f.file),j)});
test('truncated journal stays unknown and no writes are attempted',t=>{const f=fixture(t);f.record();fs.appendFileSync(f.file,'{');const j=fs.readFileSync(f.file);assert.equal(f.inspect().code,'WRITER_ACTIVATION_JOURNAL_PARTIAL_STOP');assert.deepEqual(fs.readFileSync(f.file),j)});

const apply=f=>applyJournaledReleaseActivation({...f.args,configPath:f.configPath,expected:f.before,readVerifiedActivation:()=>({source:f.args.scope.from,receiptSha256:f.args.scope.previousReceiptSha256})});
test('existing CAS and actual journal compose into one observed config transition',t=>{const f=fixture(t);const r=apply(f);assert.equal(r.observation,'AFTER_CONFIG_OBSERVED');assert.equal(r.receiptSha256,f.intent.receiptSha256);assert.deepEqual(fs.readFileSync(f.configPath),f.after);assert.equal(f.inspect().status,'AFTER_CONFIG_OBSERVED');assert.throws(()=>apply(f),{code:'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP'})});
test('actual CAS temp collision retains intent and original pair without retry',t=>{const f=fixture(t);const tmp=f.configPath+'.writer-b-'+f.args.scope.requestId+'.tmp';fs.writeFileSync(tmp,'partial');assert.throws(()=>apply(f),{code:'WRITER_B_TEMP_COLLISION_STOP'});assert.deepEqual(fs.readFileSync(f.configPath),f.before);assert.equal(f.inspect().status,'BEFORE_CONFIG_OBSERVED');assert.throws(()=>apply(f),{code:'WRITER_ACTIVATION_ALREADY_RECORDED_STOP'});assert.equal(fs.readFileSync(tmp,'utf8'),'partial')});

function bootstrap(t){
 const f=fixture(t);
 const prefix=['CLAIMED','CLAIMED','BACKED_UP','RELEASE_BOOTSTRAP_STAGE_INTENT','RELEASE_SOURCE_STAGED'];
 fs.writeFileSync(f.file,prefix.map((phase,i)=>JSON.stringify({[i===0?'status':'phase']:phase})).join('\n')+'\n');
 const {requestId,manifestSha256,from:source}=f.args.scope;
 const before=Buffer.from(JSON.stringify({source,enabled:true,collectionTarget:'pc'})+'\r\n');
 fs.writeFileSync(f.configPath,before);
 const scope={requestId,manifestSha256,source,closureSha256:'4'.repeat(64),configBeforeSha256:hash(before)};
 const args={...f.args,scope};
 const plan=buildVersionedConfigBootstrap({expected:before,source,id:requestId,manifestSha256,closureSha256:scope.closureSha256});
 const intent={...plan.intent,receiptSha256:plan.receiptSha256,configAfterSha256:hash(plan.bytes)};
 const inspect=()=>inspectReleaseBootstrap({journalRoot:args.journalRoot,configPath:f.configPath,scope});
 const apply=(over={})=>applyJournaledReleaseBootstrap({...args,configPath:f.configPath,expected:before,readVerifiedBootstrap:()=>({...scope,authorizedNow:true,scopeVerified:true}),...over});
 return {...f,args,before,after:plan.bytes,intent,inspect,apply};
}
test('bootstrap composes exact same-source CAS with existing durable Writer request journal',t=>{
 const f=bootstrap(t),r=f.apply();
 assert.equal(r.source,f.args.scope.source);
 assert.equal(r.observation,'AFTER_CONFIG_OBSERVED');
 assert.deepEqual(fs.readFileSync(f.configPath),f.after);
 const rows=fs.readFileSync(f.file,'utf8').trimEnd().split('\n').map(JSON.parse);
 assert.equal(rows.length,6);
 assert.deepEqual(rows.at(-1).intent,f.intent);
 assert.equal(rows.at(-1).phase,'RELEASE_BOOTSTRAP_INTENT');
 assert.equal(f.inspect().activationAllowed,false);
 assert.throws(()=>f.apply(),{code:'WRITER_B_CONFIG_EXTERNAL_DRIFT_STOP'});
});
test('bootstrap lost response before write is read-only before evidence; no repeat append',t=>{
 const f=bootstrap(t);
 recordReleaseBootstrapIntent(f.args,f.intent);
 assert.equal(f.inspect().status,'BEFORE_CONFIG_OBSERVED');
 const j=fs.readFileSync(f.file);
 assert.throws(()=>f.apply(),{code:'WRITER_ACTIVATION_ALREADY_RECORDED_STOP'});
 assert.deepEqual(fs.readFileSync(f.file),j);
 assert.deepEqual(fs.readFileSync(f.configPath),f.before);
 assert.equal(f.inspect().retryAllowed,false);
});
test('bootstrap temp collision preserves original config and existing temp',t=>{
 const f=bootstrap(t),tmp=f.configPath+'.writer-b-'+f.args.scope.requestId+'.tmp';
 fs.writeFileSync(tmp,'retained');
 assert.throws(()=>f.apply(),{code:'WRITER_B_TEMP_COLLISION_STOP'});
 assert.equal(f.inspect().status,'BEFORE_CONFIG_OBSERVED');
 assert.equal(fs.readFileSync(tmp,'utf8'),'retained');
 assert.throws(()=>f.apply(),{code:'WRITER_ACTIVATION_ALREADY_RECORDED_STOP'});
});
test('bootstrap journal denies wrong closure, wrong hash, and wrong descriptor',t=>{
 const f=bootstrap(t),j=fs.readFileSync(f.file),other=fs.openSync(f.configPath,'r');
 try{
  assert.throws(()=>recordReleaseBootstrapIntent(f.args,{...f.intent,closureSha256:'5'.repeat(64)}),{code:'WRITER_BOOTSTRAP_INTENT_SCOPE_STOP'});
  assert.throws(()=>recordReleaseBootstrapIntent(f.args,{...f.intent,receiptSha256:'5'.repeat(64)}),{code:'WRITER_BOOTSTRAP_INTENT_HASH_STOP'});
  assert.throws(()=>recordReleaseBootstrapIntent({...f.args,fd:other},f.intent),{code:'WRITER_ACTIVATION_LOCK_OWNER_STOP'});
 }finally{fs.closeSync(other);}
 assert.deepEqual(fs.readFileSync(f.file),j);
 assert.deepEqual(fs.readFileSync(f.configPath),f.before);
});
test('bootstrap config drift and partial journal remain unknown, not release permission',t=>{
 const f=bootstrap(t);f.apply();
 fs.writeFileSync(f.configPath,f.after.toString().replace('true','false'));
 assert.equal(f.inspect().status,'STATE_UNKNOWN');
 fs.appendFileSync(f.file,'{');
 assert.equal(f.inspect().code,'WRITER_ACTIVATION_JOURNAL_PARTIAL_STOP');
 assert.equal(f.inspect().activationAllowed,false);
});
test('bootstrap cannot overwrite a recorded subsequent activation or incomplete stage',t=>{
 const f=bootstrap(t);
 fs.writeFileSync(f.file,fs.readFileSync(f.file,'utf8').replace('RELEASE_SOURCE_STAGED','RELEASE_BOOTSTRAP_STAGE_INTENT'));
 const j=fs.readFileSync(f.file);
 assert.throws(()=>f.apply(),{code:'WRITER_ACTIVATION_JOURNAL_SCOPE_STOP'});
 assert.deepEqual(fs.readFileSync(f.configPath),f.before);
 assert.deepEqual(fs.readFileSync(f.file),j);
});
