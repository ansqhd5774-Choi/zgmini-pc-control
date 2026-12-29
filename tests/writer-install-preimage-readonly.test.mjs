import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {inspectWriterInstallPreimage,CALENDAR_PREIMAGE_FILES,
 EMPLOYMENT_R6_PREIMAGE_FILES} from '../controller/writer-install-preimage-readonly.mjs';
import {validatePreimageApproval,validateApprovedPreimageScope} from '../controller/preimage-manifest-contract.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const SHA='a'.repeat(40);
const fixture=()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-preimage-'));
 const base=path.join(temp,'zgmini'),data=path.join(base,'data');
 const source=path.join(base,'projects','zgmini-earnings-history-pc-release');
 fs.mkdirSync(path.join(data,'pc-writer'),{recursive:true});
 fs.mkdirSync(source,{recursive:true});
 const config={source:SHA,otherSecret:'never expose',
  employmentR6AutoCollection:false,employmentR6OneYearAutoPublication:true};
 fs.writeFileSync(path.join(data,'pc-writer','config.json'),JSON.stringify(config));
 const trace=()=>({sourceResolved:false,configApprovedSha:SHA,
  lastWriterEvidence:{sourceHead:SHA,status:'VERIFIED'},
  historicalCheckoutCandidate:{gitVerified:true,sourceRoot:
   'projects/zgmini-earnings-history-pc-release',head:SHA,trackedDirty:false,
   matchesWriterCheckpoint:true},
  tracedLaunchers:[{path:'launchers/start.cmd',sha256:'1'.repeat(64)}]});
 return {data,source,temp,trace,finish:()=>fs.rmSync(temp,{recursive:true,force:true})};
};

test('fixed 22-file A inventory observes only approved file hashes and two safe flags',()=>{
 const f=fixture();try{
  for(const rel of [CALENDAR_PREIMAGE_FILES[2],
   EMPLOYMENT_R6_PREIMAGE_FILES[0],EMPLOYMENT_R6_PREIMAGE_FILES[10]]){
   const file=path.join(f.source,...rel.split('/'));
   fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'export default 1;\n');
  }
  // >64 sibling directories, no whole-project traversal or arbitrary names.
  for(let i=0;i<70;i++)fs.mkdirSync(path.join(f.source,'unused'+i));
  const r=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
   inspectSource:f.trace});
  assert.equal(r.status,'PASS');assert.equal(r.code,'WRITER_FIXED_PREIMAGE_READONLY');
  assert.equal(r.calendar.length,3);assert.equal(r.employmentR6.length,19);
  assert.equal(r.sourceHead,SHA);assert.equal(r.approvedConfigSource,SHA);
  assert.equal(r.sourceRootAbsolute,fs.realpathSync.native(f.source));
  assert.equal(r.sourceIdentityConsistent,true);
  assert.equal(r.calendar[2].expectedEffect,'M');
  assert.equal(r.calendar[2].sha256,sha(Buffer.from('export default 1;\n')));
  assert.equal(r.calendar[0].state,'ABSENT');
  assert.equal(r.employmentR6[0].trackedDirty,false);
  assert.equal(r.r6Config.keys.employmentR6AutoCollection,'DISABLED');
  assert.equal(r.r6Config.keys.employmentR6OneYearAutoPublication,'ENABLED');
  assert.match(r.r6Config.configSha256,/^[0-9a-f]{64}$/);
  assert.equal(JSON.stringify(r).includes('never expose'),false);
  assert.equal(r.sqliteOpened,false);assert.equal(r.operationalWrites,0);
 }finally{f.finish();}
});

test('drift cannot be called installation-safe despite readable bytes',()=>{
 const f=fixture();try{
  const r=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
   inspectSource:()=>({...f.trace(),configApprovedSha:'b'.repeat(40)})});
  assert.equal(r.status,'PASS');assert.equal(r.sourceIdentityConsistent,false);
 }finally{f.finish();}
});

test('symbolic links or missing files never yield guessed preimage',()=>{
 const f=fixture();try{
  const outside=path.join(f.temp,'private.mjs');fs.writeFileSync(outside,'secret');
  const relative=CALENDAR_PREIMAGE_FILES[2];const file=path.join(f.source,...relative.split('/'));
  fs.mkdirSync(path.dirname(file),{recursive:true});
  let fileSystem=fs;
  try{fs.symlinkSync(outside,file);}
  catch(error){
   if(!['EPERM','EACCES'].includes(error?.code))throw error;
   // Isolated Windows runners may not have symlink creation privileges.
   // Simulate the same lstat boundary without opening a real outside file.
   fileSystem={...fs,lstatSync(target){
    if(path.basename(String(target)).toLowerCase()===path.basename(file).toLowerCase())
     return {isFile:()=>true,isSymbolicLink:()=>true,size:12};
    return fs.lstatSync(target);
   }};
  }
  const r=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
   fileSystem,inspectSource:f.trace});
  assert.equal(r.calendar[2].exists,null);assert.equal(r.calendar[2].sha256,null);
 }finally{f.finish();}
});

test('wrong checkout and absent task source never become verified',()=>{
 const f=fixture();try{
  const r=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
   inspectSource:()=>({...f.trace(),historicalCheckoutCandidate:{gitVerified:true,
    sourceRoot:'projects/another-project',head:SHA,trackedDirty:false}})});
  assert.equal(r.status,'STATE_UNKNOWN');assert.equal(r.sourceRoot,null);
 }finally{f.finish();}
});

test('fail-closed checkout reason separates missing, Git, and mismatched fixed source',()=>{
 const f=fixture();try{
  for(const [change,expected] of [
   [{historicalCheckoutCandidate:undefined},'HISTORICAL_CHECKOUT_NOT_DISCOVERED'],
   [{historicalCheckoutCandidate:{...f.trace().historicalCheckoutCandidate,gitVerified:false}},'HISTORICAL_GIT_UNVERIFIED'],
   [{historicalCheckoutCandidate:{...f.trace().historicalCheckoutCandidate,sourceRoot:'projects/unapproved-checkout'}},'HISTORICAL_CHECKOUT_MISMATCH'],
   [{sourceResolved:true,sourceRoot:'projects/unapproved-checkout',sourceHead:SHA},'TASK_CHAIN_CHECKOUT_MISMATCH'],
  ]){
   const r=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
    inspectSource:()=>({...f.trace(),...change})});
   assert.equal(r.status,'STATE_UNKNOWN');
   assert.equal(r.code,'WRITER_PREIMAGE_CHECKOUT_NOT_CORROBORATED');
   assert.equal(r.checkoutFailureReason,expected);
   assert.equal(r.runtimeSourceVerified,false);
   assert.equal(r.scopedPreimage?.files?.some(x=>x.sha256!==null),undefined);
   assert.doesNotMatch(JSON.stringify(r),/PRIVATE_ACCESS_DENIED|TOKEN_SECRET/);
  }
 }finally{f.finish();}
});

test('manifest-scoped A only reads selected approved paths, legacy output stays unobserved',()=>{
 const f=fixture();try{
  const selected='lib/inflation-causal-candidates-public-7-catalog.mjs';
  const unrelated=CALENDAR_PREIMAGE_FILES[2];
  for(const rel of [selected,unrelated]){
   const file=path.join(f.source,...rel.split('/'));
   fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,`// ${rel}\n`);
  }
  for(let i=0;i<70;i++)fs.mkdirSync(path.join(f.source,'unused-'+i));
  const scope={scope:'APPROVED_MANIFEST',
   sourceRoot:'projects/zgmini-earnings-history-pc-release',
   manifestPath:'approvals/writer-preimage/inflation-candidates-7-r1.json',
   manifestSha256:'a'.repeat(64),files:[
    {path:selected,change:'A'},
    {path:'scripts/pc-writer/run-local.mjs',change:'M'}]};
  const result=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
   inspectSource:f.trace,approvedPreimageScope:scope});
  assert.equal(result.status,'PASS');
  assert.equal(result.code,'WRITER_APPROVED_PREIMAGE_READONLY');
  assert.equal(result.scopedPreimage.files.length,2);
  assert.equal(result.scopedPreimage.files[0].sha256,
   sha(Buffer.from(`// ${selected}\n`)));
  assert.equal(result.scopedPreimage.files[1].state,'ABSENT');
  assert.equal(result.calendar[2].state,'NOT_OBSERVED');
  assert.equal(result.employmentR6[0].state,'NOT_OBSERVED');
  assert.equal(result.operationalWrites,0);assert.equal(result.sqliteOpened,false);
  const forged={...scope,files:[{path:'../../private.mjs',change:'M'}]};
  const blocked=inspectWriterInstallPreimage(f.data,{strictPlatform:false,
   approvedPreimageScope:forged});
  assert.equal(blocked.status,'BLOCKED');
  assert.equal(blocked.code,'WRITER_PREIMAGE_SCOPE_UNAPPROVED');
 }finally{f.finish();}
});

test('approved scoped preimage selects identity-only trace without changing legacy contract',()=>{
 const f=fixture();try{
  const calls=[];
  const inspectSource=args=>{calls.push(args);return f.trace();};
  const scope={scope:'APPROVED_MANIFEST',sourceRoot:'projects/zgmini-earnings-history-pc-release',
   manifestPath:'approvals/writer-preimage/fixture-r1.json',manifestSha256:'a'.repeat(64),
   files:[{path:'scripts/pc-writer/run-local.mjs',change:'M'}]};
  const legacy=inspectWriterInstallPreimage(f.data,{strictPlatform:false,inspectSource});
  const scoped=inspectWriterInstallPreimage(f.data,{strictPlatform:false,inspectSource,approvedPreimageScope:scope});
  assert.equal(calls[0].includeInventory,undefined);
  assert.equal(calls[1].includeInventory,false);
  for(const key of ['sourceRoot','sourceHead','sourceRootAbsolute','approvedConfigSource','checkpointSource',
   'sourceIdentityConsistent','coreTaskSourceLinked','taskLaunchers','r6Config'])
   assert.deepEqual(scoped[key],legacy[key],key);
  assert.equal(legacy.code,'WRITER_FIXED_PREIMAGE_READONLY');
  assert.equal(scoped.code,'WRITER_APPROVED_PREIMAGE_READONLY');
  assert.equal(scoped.scopedPreimage.files.length,1);
  assert.equal(scoped.operationalWrites,0);
 }finally{f.finish();}
});

test('all real approvals/writer-preimage manifests pass single-source contract and worker scope validation',()=>{
 const approvalsDir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','approvals','writer-preimage');
 const manifestFiles=fs.readdirSync(approvalsDir).filter(name=>name.endsWith('.json')).sort();
 assert.ok(manifestFiles.length>0);
 const f=fixture();
 try{
  for(const name of manifestFiles){
   const bytes=fs.readFileSync(path.join(approvalsDir,name));
   const manifestPath=`approvals/writer-preimage/${name}`;
   // Preserve the rejected historical request as negative evidence, not as
   // an active approval. Pin the exact Git blob; any edited or new invalid
   // manifest must still fail this inventory test.
   if(name==='core-native-2782-form4-20261229.json'){
    // Historical #2782 A request was rejected: scripts/research is outside
    // the fixed Writer preimage allowlist. Preserve exact original Git blob.
    const canonicalBytes=Buffer.from(bytes.toString('utf8').replace(/\\r\\n/g,'\\n'),'utf8');
    const historicalBlob=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+canonicalBytes.length+'\\0'),canonicalBytes])).digest('hex');
    assert.equal(historicalBlob,'3bf81aa2c0133ba8461d69c005a607bfe01a293c',manifestPath);
    assert.throws(()=>validatePreimageApproval(bytes,{expectedSha256:sha(bytes),manifestPath}),{code:'PREIMAGE_STAGE_MANIFEST_SCOPE_STOP'});
    const replacementName='core-native-2782-form4-r2-20261229.json';
    const replacement=fs.readFileSync(path.join(approvalsDir,replacementName));
    const approved=validatePreimageApproval(replacement,{expectedSha256:sha(replacement),manifestPath:'approvals/writer-preimage/'+replacementName});
    assert.equal(validateApprovedPreimageScope(approved),approved);
    continue;
   }
   if(name==='d249-rpo-1883-20261212.json'){
    const canonicalBytes=Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n'),'utf8');
    const historicalBlob=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+canonicalBytes.length+'\0'),canonicalBytes])).digest('hex');
    assert.equal(historicalBlob,'096b6b714419837c5fceb962df5b946fcb4b7d18',manifestPath);
    // #6870 was rejected before worker execution because its A approval
    // selected a scripts/research path outside the fixed writer preimage scope.
    assert.throws(()=>validatePreimageApproval(bytes,{expectedSha256:sha(bytes),manifestPath}),{code:'PREIMAGE_STAGE_MANIFEST_SCOPE_STOP'});
    // #6871 is the corrected, separately pinned R2 manifest and has a
    // successful read-only receipt; validate it as the replacement approval.
    const replacementName='d249-rpo-1883-r2-20261212.json';
    const replacement=fs.readFileSync(path.join(approvalsDir,replacementName));
    const current=validatePreimageApproval(replacement,{expectedSha256:sha(replacement),manifestPath:'approvals/writer-preimage/'+replacementName});
    assert.equal(validateApprovedPreimageScope(current),current);
    continue;
   }
   if(name==='chart-2028-credit-supply-20261210.json'){
    const historicalBlob=createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex');
    assert.equal(historicalBlob,'3aff6416dca711c16dd7c4b6e3ae6c488f48f88f',manifestPath);
    assert.throws(()=>validatePreimageApproval(bytes,{expectedSha256:sha(bytes),manifestPath}),{code:'PREIMAGE_STAGE_MANIFEST_SCOPE_STOP'});
    const replacementName='chart-2028-supply-only-20261210.json';
    const replacement=fs.readFileSync(path.join(approvalsDir,replacementName));
    const current=validatePreimageApproval(replacement,{expectedSha256:sha(replacement),manifestPath:'approvals/writer-preimage/'+replacementName});
    assert.equal(validateApprovedPreimageScope(current),current);
    continue;
   }
   const approved=validatePreimageApproval(bytes,{expectedSha256:sha(bytes),manifestPath});
   assert.equal(validateApprovedPreimageScope(approved),approved,manifestPath);
  }
  const nativeManifestPath='approvals/writer-preimage/ionq-supplemental-1883-native-after-20261206.json';
  const nativeBytes=fs.readFileSync(path.join(approvalsDir,'ionq-supplemental-1883-native-after-20261206.json'));
  const nativeScope=validatePreimageApproval(nativeBytes,{expectedSha256:sha(nativeBytes),manifestPath:nativeManifestPath});
  const workerResult=inspectWriterInstallPreimage(f.data,{strictPlatform:false,inspectSource:f.trace,approvedPreimageScope:nativeScope});
  assert.notEqual(workerResult.code,'WRITER_PREIMAGE_SCOPE_UNAPPROVED');
  const malformedNative=structuredClone(nativeScope);
  malformedNative.files[0].nativeAfter.candidateSha256='a'.repeat(64);
  assert.equal(validateApprovedPreimageScope(malformedNative),false);
  const blocked=inspectWriterInstallPreimage(f.data,{strictPlatform:false,inspectSource:f.trace,approvedPreimageScope:malformedNative});
  assert.equal(blocked.status,'BLOCKED');
  assert.equal(blocked.code,'WRITER_PREIMAGE_SCOPE_UNAPPROVED');
 }finally{f.finish();}
});
