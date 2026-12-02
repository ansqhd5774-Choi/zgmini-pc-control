import './controller-approved-installed-readonly.test.mjs';
import './maintenance-recovery.test.mjs';
import './maintenance-installed-recovery-request.test.mjs';
import './maintenance-postcheck-reconciliation.test.mjs';
import './wp06-recovery-evidence-precheck.test.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {inspect,inspectPreHandoff,identifyWindowsReceiver,inspectAcl,resolveBackupPath,requireApprovedInstallIdentity} from '../tools/maintenance-preflight-readonly.mjs';
import {nextRuntimeFiles} from '../tools/handoff-maintenance.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
// Reuse only immutable historical source bytes within this test process.
// Every fixture still writes independent files and hashes its own byte copy.
const historicalFixtureBytes=new Map();
function readHistoricalFixtureBytes(rel){
 if(!historicalFixtureBytes.has(rel)){
  historicalFixtureBytes.set(rel,execFileSync('git',['show','f54118651c7e404e87261379c28de5294edc2b46:'+rel],
   {cwd:new URL('../',import.meta.url),windowsHide:true,maxBuffer:2_000_000}));
 }
 return Buffer.from(historicalFixtureBytes.get(rel));
}
function fixture(fn){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'maintenance-preflight-'));
 try{
 const files={};
 for(const rel of nextRuntimeFiles){
  const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});
  // This policy-only fixture preserves the approved f541 runtime bytes.
  // Its synthetic generation is not evidence that future Main was installed.
  const bytes=readHistoricalFixtureBytes(rel);
  fs.writeFileSync(p,bytes);files[rel]=hash(bytes);
 }
 fs.writeFileSync(path.join(root,'startup.vbs'),'startup.vbs');
 const manifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',startupSha256:hash('startup.vbs'),sourceSha:'21854e1a250f3b4795b20d1fdf00b5da0296da30',files,ciControllerBPolicy:{schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',repositoryVisibility:'public',workflowId:430972394,workflowPath:'.github/workflows/ci-approval-controller-b.yml',workflowBlobSha:'d56e7feeeadeb96b5229c324fb6cdb2cbd92e052',enabled:true,installedSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',targetSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807',manifestSha256:'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'}};
 const save=()=>fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(manifest));save();
 fn(root,manifest,save);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
test('valid files observed without authorization',()=>fixture((root,m)=>{assert.equal(requireApprovedInstallIdentity(m),true);const x=inspect(root);assert.equal(x.status,'FILES_OBSERVED',JSON.stringify(x));assert.equal(x.runtimeFilesVerified,7);assert.equal(x.executionAuthorized,false);assert.equal(x.operationalWrites,0);for(const k of ['receiverVerified','aclVerified','backupVerified','startupVerified'])assert.equal(x[k],false)}));

test('exact approved #4764 installation identity is required',()=>fixture((root,m)=>{
 assert.equal(requireApprovedInstallIdentity(m),true);
 for(const key of ['workflowBlobSha','installedSha','targetSha','manifestSha256']){
  const original=m.ciControllerBPolicy[key];
  m.ciControllerBPolicy[key]='f'.repeat(original.length);
  assert.throws(()=>requireApprovedInstallIdentity(m),/APPROVED_INSTALL_IDENTITY_MISMATCH/);
  m.ciControllerBPolicy[key]=original;
 }
 const source=m.sourceSha;m.sourceSha='f'.repeat(40);
 assert.throws(()=>requireApprovedInstallIdentity(m),/APPROVED_INSTALL_IDENTITY_MISMATCH/);
 m.sourceSha=source;
 const rel=nextRuntimeFiles[0],originalHash=m.files[rel];m.files[rel]='f'.repeat(64);
 assert.throws(()=>requireApprovedInstallIdentity(m),/APPROVED_INSTALL_IDENTITY_MISMATCH/);
 m.files[rel]=originalHash;
}));

test('modified runtime rejected',()=>fixture(root=>{fs.appendFileSync(path.join(root,nextRuntimeFiles[0]),'changed');assert.equal(inspect(root).status,'STATE_UNKNOWN')}));
test('missing runtime rejected',()=>fixture(root=>{fs.unlinkSync(path.join(root,nextRuntimeFiles[0]));assert.equal(inspect(root).status,'STATE_UNKNOWN')}));
test('wrong policy identity rejected',()=>fixture((root,m,save)=>{m.ciControllerBPolicy.workflowId=1;save();assert.equal(inspect(root).status,'STATE_UNKNOWN')}));
test('unfinished handoff rejected',()=>fixture(root=>{fs.writeFileSync(path.join(root,'handoff-'+'f'.repeat(40)+'.json'),JSON.stringify({status:'RUNNING'}));assert.equal(inspect(root).status,'STATE_UNKNOWN')}));
test('hardlinked runtime rejected',()=>fixture(root=>{fs.linkSync(path.join(root,nextRuntimeFiles[0]),path.join(root,'alias'));assert.equal(inspect(root).status,'STATE_UNKNOWN')}));
test('read-only filesystem port',()=>fixture(root=>{const allowed=new Set(['lstatSync','readFileSync','readdirSync']);const io=new Proxy(fs,{get(target,key){assert.ok(allowed.has(key),String(key));return target[key]}});assert.equal(inspect(root,io).status,'FILES_OBSERVED')}));

test('startup bytes verified without launch',()=>fixture((root,m,save)=>{const p=path.join(root,'startup.vbs');fs.writeFileSync(p,'fixture');m.startupSha256=hash('fixture');save();const x=inspect(root,fs,p);assert.equal(x.status,'FILES_OBSERVED');assert.equal(x.startupVerified,true);assert.equal(x.executionAuthorized,false)}));
test('startup drift rejected',()=>fixture((root,m,save)=>{const p=path.join(root,'startup.vbs');fs.writeFileSync(p,'changed');m.startupSha256=hash('fixture');save();assert.equal(inspect(root,fs,p).status,'STATE_UNKNOWN')}));

function receiverFixture(fn){fixture((root,m,save)=>{m.startupSha256=hash('startup');save();const owner={pid:123,nonce:'a'.repeat(36),bootAt:1};const proof={...owner,schema:'ZGMINI_PC_RECEIVER_ORIGIN_V1',sourceSha:m.sourceSha,startupSha256:m.startupSha256,created:'20261129120000.000000+000',session:1,sid:'S-1-5-21-123'};for(const [rel,obj] of [['leases/receiver/owner.json',owner],['receivers/'+owner.nonce+'.json',proof]]){const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(obj))}fn(root,proof)})}
test('receiver identity observation matches origin',()=>receiverFixture((root,p)=>{const x=inspect(root,fs,null,pid=>{assert.equal(pid,123);return 'IDENTIFIED|'+p.created+'|'+p.session+'|'+p.sid});assert.equal(x.receiverVerified,true);assert.equal(x.executionAuthorized,false)}));
test('receiver identity mismatch rejected',()=>receiverFixture(root=>assert.equal(inspect(root,fs,null,()=> 'IDENTIFIED|wrong').status,'STATE_UNKNOWN')));
test('receiver observation failure rejected',()=>receiverFixture(root=>assert.equal(inspect(root,fs,null,()=>{throw Error('unavailable')}).status,'STATE_UNKNOWN')));

test('invalid PID never invokes Windows helper',()=>{for(const pid of [0,-1,1.5,2147483648,'123'])assert.throws(()=>identifyWindowsReceiver(pid,{},()=>assert.fail('unexpected execution')),/INVALID_PID/)});
for(const rel of ['leases/controller-install','leases/receiver/RECOVERY_REQUIRED.json','HANDOFF_RECEIVER_PROBE_GUARD.json','STOP_REQUEST.json'])test('active marker rejected: '+rel,()=>fixture(root=>{const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,'fixture');assert.equal(inspect(root).status,'STATE_UNKNOWN')}));

test('backup snapshot verifies prior generation against archived manifest and target folder',()=>fixture((root,current)=>{
 const dir=path.join(root,'backups','handoff-21854e1a250f3b4795b20d1fdf00b5da0296da30');fs.mkdirSync(dir,{recursive:true});
 const priorFiles={...current.files},snapshot={};
 for(const rel of nextRuntimeFiles){
  const p=path.join(dir,rel);fs.mkdirSync(path.dirname(p),{recursive:true});
  const priorBytes=fs.readFileSync(path.join(root,rel));
  fs.writeFileSync(p,priorBytes);priorFiles[rel]=hash(priorBytes);
 }
 const oldStartup=Buffer.from('startup.vbs');
 fs.writeFileSync(path.join(dir,'startup.vbs'),oldStartup);
 const priorManifest={...current,sourceSha:'e588d2f42e49d5cad734ce6137ada510387810d4',
  startupSha256:hash(oldStartup),files:priorFiles,
  ciControllerBPolicy:{...current.ciControllerBPolicy,workflowBlobSha:'096ed86c8ce75bc5a3a71d638ea57606d6b1d820'}};
 const archivedBytes=Buffer.from(JSON.stringify(priorManifest));
 fs.writeFileSync(path.join(dir,'MAINTENANCE_INSTALL.json'),archivedBytes);
 for(const rel of nextRuntimeFiles)snapshot[rel]=priorFiles[rel];
 snapshot['MAINTENANCE_INSTALL.json']=hash(archivedBytes);
 snapshot['startup.vbs']=hash(oldStartup);
 fs.writeFileSync(path.join(dir,'SNAPSHOT.json'),JSON.stringify(snapshot));
 const x=inspect(root,fs,null,null,dir);
 assert.equal(x.status,'FILES_OBSERVED',JSON.stringify(x));
 assert.equal(x.backupVerified,true);
 assert.equal(x.executionAuthorized,false);
 assert.equal(x.sourceSha,'21854e1a250f3b4795b20d1fdf00b5da0296da30');
}));
test('backup drift rejected',()=>fixture(root=>{const dir=path.join(root,'backup');fs.mkdirSync(dir);const snapshot={};for(const rel of [...nextRuntimeFiles,'MAINTENANCE_INSTALL.json','startup.vbs']){const p=path.join(dir,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,rel);snapshot[rel]=hash(rel)}fs.writeFileSync(path.join(dir,'SNAPSHOT.json'),JSON.stringify(snapshot));fs.appendFileSync(path.join(dir,nextRuntimeFiles[0]),'drift');assert.equal(inspect(root,fs,null,null,dir).backupVerified,false)}));

test('ACL observation covers maintenance files and Startup without claiming policy approval',()=>fixture(root=>{
 for(const rel of ['receivers','leases','backups'])fs.mkdirSync(path.join(root,rel),{recursive:true});
 const startup=path.join(root,'startup.vbs');
 const calls=[];
 const x=inspectAcl(root,'win32',(exe,args,opts)=>{
  calls.push({exe,args,opts});
  return args[0]+'\n BUILTIN\\Administrators:(F)\r\n';
 },startup,fs);
 assert.equal(x.status,'ACL_OBSERVED_POLICY_UNVERIFIED');
 assert.equal(x.aclVerified,false);
 assert.equal(x.entries.length,5+1+nextRuntimeFiles.length+1);
 assert.equal(x.entries[0].path,'.');
 assert.equal(x.entries[5].path,'MAINTENANCE_INSTALL.json');
 assert.ok(x.entries.some(e=>e.path==='tools/maintenance-agent.mjs'));
 assert.ok(x.entries.some(e=>e.path==='startup:ZGMINI_PC_MAINTENANCE.vbs'));
 assert.ok(x.entries.every(e=>e.sha256===hash(Buffer.from('BUILTIN\\Administrators:(F)'))));
 assert.equal(calls.length,x.entries.length);
 assert.ok(calls.every(c=>c.exe.endsWith('icacls.exe')&&c.opts.windowsHide===true&&c.opts.timeout===10000));
}));
test('ACL query failure never grants access',()=>{assert.equal(inspectAcl('E:/ZGmini/automation/pc-maintenance','win32',()=>{throw Error('denied')}).status,'ACL_QUERY_UNAVAILABLE');assert.equal(inspectAcl('/tmp','linux').aclVerified,false)});

test('stale but internally consistent backup rejected',()=>fixture((root,m,save)=>{
 const dir=path.join(root,'backup');fs.mkdirSync(dir);
 const snapshot={};
 for(const rel of [...nextRuntimeFiles,'MAINTENANCE_INSTALL.json','startup.vbs']){
  const p=path.join(dir,rel);fs.mkdirSync(path.dirname(p),{recursive:true});
  const bytes=fs.readFileSync(path.join(root,rel));
  const stale=rel==='tools/maintenance-contract.mjs'?Buffer.from('older-generation'):bytes;
  fs.writeFileSync(p,stale);
  snapshot[rel]=hash(stale);
 }
 fs.writeFileSync(path.join(dir,'SNAPSHOT.json'),JSON.stringify(snapshot));
 assert.equal(inspect(root,fs,null,null,dir).backupVerified,false);
}));
test('backup missing snapshot rejected',()=>fixture(root=>{const dir=path.join(root,'backup');fs.mkdirSync(dir);assert.equal(inspect(root,fs,null,null,dir).status,'STATE_UNKNOWN')}));
test('backup unexpected snapshot path rejected',()=>fixture(root=>{const dir=path.join(root,'backup');fs.mkdirSync(dir);const snapshot={['../outside']: 'a'.repeat(64)};fs.writeFileSync(path.join(dir,'SNAPSHOT.json'),JSON.stringify(snapshot));assert.equal(inspect(root,fs,null,null,dir).status,'STATE_UNKNOWN')}));
test('backup symlink snapshot rejected',()=>fixture(root=>{const dir=path.join(root,'backup');fs.mkdirSync(dir);const outside=path.join(root,'outside.json');fs.writeFileSync(outside,'{}');fs.symlinkSync(outside,path.join(dir,'SNAPSHOT.json'));assert.equal(inspect(root,fs,null,null,dir).status,'STATE_UNKNOWN')}));

test('CLI backup path resolver rejects missing install manifest without throwing',()=>{
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'preflight-cli-missing-'));
 try{
  const result=resolveBackupPath(root);
  assert.equal(result,null);
  assert.equal(JSON.stringify({status:result?'FILES_OBSERVED':'STATE_UNKNOWN',executionAuthorized:false,operationalWrites:0}).includes('STATE_UNKNOWN'),true);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('CLI backup path resolver rejects corrupt install manifest without throwing',()=>{
 fixture((root,m)=>{fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),'{broken');assert.equal(resolveBackupPath(root),null);});
});
test('CLI backup path resolver rejects invalid sourceSha without throwing',()=>{
 fixture((root,m)=>{m.sourceSha='../escape';fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(m));assert.equal(resolveBackupPath(root),null);});
});
test('CLI backup path resolver binds valid backup path to installed sourceSha',()=>{
 fixture((root,m)=>{assert.equal(resolveBackupPath(root),path.join(root,'backups','handoff-'+m.sourceSha));});
});

test('CLI backup path resolution is read-only',()=>{
 fixture(root=>{
  const allowed=new Set(['lstatSync','readFileSync']);
  const io=new Proxy(fs,{get(target,key){assert.ok(allowed.has(key),String(key));return target[key]}});
  assert.equal(resolveBackupPath(root,io),path.join(root,'backups','handoff-'+'21854e1a250f3b4795b20d1fdf00b5da0296da30'));
 });
});

test('symlinked handoff journal is rejected before journal parsing',()=>fixture(root=>{
 const external=path.join(root,'external-handoff.json');
 fs.writeFileSync(external,JSON.stringify({status:'PASS'}));
 const journal=path.join(root,'handoff-'+'f'.repeat(40)+'.json');
 fs.symlinkSync(external,journal);
 assert.equal(inspect(root).status,'STATE_UNKNOWN');
}));
test('hardlinked handoff journal is rejected before journal parsing',()=>fixture(root=>{
 const external=path.join(root,'external-handoff.json');
 fs.writeFileSync(external,JSON.stringify({status:'PASS'}));
 const journal=path.join(root,'handoff-'+'f'.repeat(40)+'.json');
 fs.linkSync(external,journal);
 assert.equal(inspect(root).status,'STATE_UNKNOWN');
}));

test('backup file drift during observation is rejected',()=>fixture(root=>{
 const dir=path.join(root,'backup');fs.mkdirSync(dir);
 const snapshot={};
 for(const rel of [...nextRuntimeFiles,'MAINTENANCE_INSTALL.json','startup.vbs']){
  const p=path.join(dir,rel);fs.mkdirSync(path.dirname(p),{recursive:true});
  const bytes=fs.readFileSync(path.join(root,rel));fs.writeFileSync(p,bytes);snapshot[rel]=hash(bytes);
 }
 fs.writeFileSync(path.join(dir,'SNAPSHOT.json'),JSON.stringify(snapshot));
 const target=path.join(dir,nextRuntimeFiles[0]);let reads=0;
 const io=new Proxy(fs,{get(object,key){
  if(key==='readFileSync')return (file,...args)=>{
   const bytes=fs.readFileSync(file,...args);
   if(path.resolve(String(file))===path.resolve(target)&&++reads===1)fs.appendFileSync(target,'concurrent-drift');
   return bytes;
  };
  return object[key];
 }});
 const result=inspect(root,io,null,null,dir);
 assert.equal(result.backupVerified,false);
 assert.equal(result.status,'STATE_UNKNOWN');
}));


function priorFixture(fn){
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'maintenance-preflight-prior-'));
 const sourceRepoRoot=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
 const repoRoot=path.join(root,'source');fs.mkdirSync(repoRoot);
 const historical=rel=>execFileSync('git',['show','de191e805:'+rel],{cwd:sourceRepoRoot,windowsHide:true,maxBuffer:2_000_000});
 for(const rel of [...nextRuntimeFiles,'tools/bootstrap-maintenance.mjs','tools/handoff-maintenance.mjs',
  'approvals/maintenance-handoffs/21854e1a250f3b4795b20d1fdf00b5da0296da30.json',
  'approvals/maintenance-handoffs/e588d2f42e49d5cad734ce6137ada510387810d4.json']){
  const dest=path.join(repoRoot,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,historical(rel));
 }
 const approvalPath='approvals/maintenance-handoffs/21854e1a250f3b4795b20d1fdf00b5da0296da30.json';
 try{
  const files={};
  for(const rel of nextRuntimeFiles){
   const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});
   const bytes=historical(rel);fs.writeFileSync(p,bytes);files[rel]=hash(bytes);
  }
  const startupPath=path.join(root,'startup.vbs');fs.writeFileSync(startupPath,'prior-startup');
  const priorPolicy={schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V2',enabled:true,
   workflowId:430972394,workflowBlobSha:'096ed86c8ce75bc5a3a71d638ea57606d6b1d820',
   workflowPath:'.github/workflows/ci-approval-controller-b.yml',repositoryVisibility:'public',
   installedSha:'66b8a66c6112441576917e0ac9fbe4d39cbd5eea',
   targetSha:'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807',
   manifestSha256:'8891d9482fe20e86bcd9a128059b5140a829072a178975b20b9c22104383872a'};
  const manifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',
   sourceSha:'e588d2f42e49d5cad734ce6137ada510387810d4',
   startupSha256:hash('prior-startup'),files,capabilities:{cooperativeStop:true},
   ciControllerBPolicy:priorPolicy};
  fs.writeFileSync(path.join(root,'MAINTENANCE_INSTALL.json'),JSON.stringify(manifest));
  const owner={pid:123,nonce:'a'.repeat(36),bootAt:123};
  const proof={schema:'ZGMINI_PC_RECEIVER_ORIGIN_V1',pid:123,nonce:owner.nonce,
   bootAt:123,sourceSha:manifest.sourceSha,startupSha256:manifest.startupSha256,
   created:'20261129120000.000000+000',session:1,sid:'S-1-5-21-123'};
  for(const [rel,obj] of [['leases/receiver/owner.json',owner],['receivers/'+owner.nonce+'.json',proof]]){
   const p=path.join(root,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(obj));
  }
  fs.mkdirSync(path.join(root,'backups'),{recursive:true});
  const draftApprovalPath=path.join(repoRoot,approvalPath);
  const draftApproval=JSON.parse(fs.readFileSync(draftApprovalPath,'utf8'));
  const simulatedApprovedBytes=Buffer.from(JSON.stringify({...draftApproval,approved:true},null,2)+'\n');
  const gitBlobSha=bytes=>{
   const value=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);
   return createHash('sha1').update(Buffer.from('blob '+value.length+'\0')).update(value).digest('hex');
  };
  const io=new Proxy(fs,{get(target,key){
   if(key==='readFileSync')return (file,...args)=>{
    const normalized=String(file).split(String.fromCharCode(92)).join('/');
    if(normalized.endsWith(approvalPath))return Buffer.from(simulatedApprovedBytes);
    return fs.readFileSync(file,...args);
   };
   return target[key];
  }});
  const git=(args,options={})=>{
   if(args[0]==='status')return Buffer.from('');
   if(args[0]==='branch')return Buffer.from('main');
   if(args[0]==='merge-base')return Buffer.from('');
   if(args[0]==='show'){
    const refPath=args[1].slice(args[1].indexOf(':')+1);
    if(refPath===approvalPath)return Buffer.from(simulatedApprovedBytes);
    return fs.readFileSync(path.join(repoRoot,refPath));
   }
   if(args[0]==='rev-parse'&&args[1]?.startsWith('HEAD:')){
    const refPath=args[1].slice('HEAD:'.length);
    if(refPath===approvalPath)return Buffer.from(gitBlobSha(simulatedApprovedBytes));
    const canonical=fs.readFileSync(path.join(repoRoot,refPath)).toString('utf8').replace(/\r\n/g,'\n');
    return Buffer.from(gitBlobSha(Buffer.from(canonical)));
   }
   if(args[0]==='hash-object'&&args.includes('--stdin')){
    const pathArg=args.find(value=>value.startsWith('--path='));
    if(!pathArg)throw Error('HASH_OBJECT_PATH_REQUIRED');
    const input=Buffer.from(options.input??'').toString('utf8').replace(/\r\n/g,'\n');
    return Buffer.from(gitBlobSha(Buffer.from(input)));
   }
   throw Error('UNEXPECTED_GIT_READ');
  };
  fn({root,repoRoot,startupPath,manifest,owner,proof,git,io,approvalPath,simulatedApprovedBytes});
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
const inertAcl=()=>({status:'ACL_OBSERVED_POLICY_UNVERIFIED',aclVerified:false,
 entries:['.','tools','receivers','leases','backups','MAINTENANCE_INSTALL.json',
  ...nextRuntimeFiles,'startup:ZGMINI_PC_MAINTENANCE.vbs'].map(path=>({path,sha256:'a'.repeat(64)}))});
test('pre-handoff rejects the successor draft until approved=true',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,identify:()=>'',alive:()=>true,
  readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:fs});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'APPROVED_HANDOFF_MANIFEST_MISMATCH');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
}));
test('pre-handoff observes the exact prior generation without authorizing writes',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'PRE_HANDOFF_READY',JSON.stringify(result));
 assert.equal(result.installedSourceSha,'e588d2f42e49d5cad734ce6137ada510387810d4');
 assert.equal(result.targetSourceSha,'21854e1a250f3b4795b20d1fdf00b5da0296da30');
 assert.equal(result.runtimeFilesVerified,7);
 assert.equal(result.startupVerified,true);
 assert.equal(result.receiverVerified,true);
 assert.equal(result.backupSlotAvailable,true);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
}));
test('pre-handoff rejects the already-target generation instead of treating it as prior',()=>priorFixture(x=>{
 const p=path.join(x.root,'MAINTENANCE_INSTALL.json'),m={...x.manifest,sourceSha:'21854e1a250f3b4795b20d1fdf00b5da0296da30'};
 fs.writeFileSync(p,JSON.stringify(m));
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,identify:()=>'',alive:()=>true,
  readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'APPROVED_PRIOR_INSTALL_IDENTITY_MISMATCH');
}));
test('pre-handoff accepts CRLF approval worktree bytes when Git clean-filter blob matches',()=>priorFixture(x=>{
 const crlfIo=new Proxy(x.io,{get(target,key){
  if(key==='readFileSync')return (file,...args)=>{
   const bytes=x.io.readFileSync(file,...args);
   const value=String(file).split(String.fromCharCode(92)).join('/');
   if(value.endsWith('approvals/maintenance-handoffs/21854e1a250f3b4795b20d1fdf00b5da0296da30.json')
    ||value.endsWith('approvals/maintenance-handoffs/e588d2f42e49d5cad734ce6137ada510387810d4.json'))
    return Buffer.from(bytes.toString('utf8').replace(/\r?\n/g,'\r\n'));
   return bytes;
  };
  return target[key];
 }});
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:crlfIo});
 assert.equal(result.status,'PRE_HANDOFF_READY',JSON.stringify(result));
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
 assert.equal(result.aclVerified,false);
}));

test('pre-handoff rejects target approval blob identity mismatch',()=>priorFixture(x=>{
 const git=(args,options={})=>{
  if(args[0]==='rev-parse'&&args[1]==='HEAD:approvals/maintenance-handoffs/21854e1a250f3b4795b20d1fdf00b5da0296da30.json')
   return Buffer.from('0'.repeat(40));
  return x.git(args,options);
 };
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,identify:()=>'',alive:()=>true,
  readGroups:()=> 'S-1-16-8192',git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'APPROVAL_CHECKOUT_BYTES_MISMATCH');
}));

test('pre-handoff rejects superseded prior workflow pin',()=>priorFixture(x=>{
 const p=path.join(x.root,'MAINTENANCE_INSTALL.json');
 x.manifest.ciControllerBPolicy.workflowBlobSha='de8959f3bca02f50da5d1459290d21410bac1f5d';
 fs.writeFileSync(p,JSON.stringify(x.manifest));
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,identify:()=>'',alive:()=>true,
  readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'APPROVED_PRIOR_INSTALL_IDENTITY_MISMATCH');
}));

test('pre-handoff rejects prior approval blob identity that differs from Main',()=>priorFixture(x=>{
 const git=(args,options={})=>{
  if(args[0]==='rev-parse'&&args[1]==='HEAD:approvals/maintenance-handoffs/e588d2f42e49d5cad734ce6137ada510387810d4.json')
   return Buffer.from('0'.repeat(40));
  return x.git(args,options);
 };
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,identify:()=>'',alive:()=>true,
  readGroups:()=> 'S-1-16-8192',git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'HISTORICAL_PRIOR_INSTALL_APPROVAL_MISMATCH');
}));
test('pre-handoff rejects runtime drift during ACL observation',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,io:x.io,
  acl:()=>{
   fs.appendFileSync(path.join(x.root,nextRuntimeFiles[0]),'concurrent-change');
   return inertAcl();
  }});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'PRE_HANDOFF_STATE_CHANGED_DURING_OBSERVATION');
}));
test('pre-handoff rejects a controller lease created during ACL observation',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,io:x.io,
  acl:()=>{
   fs.mkdirSync(path.join(x.root,'leases/controller-install'),{recursive:true});
   return inertAcl();
  }});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'ACTIVE_LEASE_OR_RECOVERY_MARKER');
}));

test('pre-handoff rejects a target backup slot created during ACL observation',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,io:x.io,
  acl:()=>{
   fs.mkdirSync(path.join(x.root,'backups/handoff-21854e1a250f3b4795b20d1fdf00b5da0296da30'),{recursive:true});
   return inertAcl();
  }});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'TARGET_HANDOFF_SLOT_ALREADY_USED');
}));

test('pre-handoff rejects a new handoff journal created during ACL observation',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,io:x.io,
  acl:()=>{
   fs.writeFileSync(path.join(x.root,'handoff-'+'b'.repeat(40)+'.json'),JSON.stringify({status:'RUNNING'}));
   return inertAcl();
  }});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'PRE_HANDOFF_STATE_CHANGED_DURING_OBSERVATION');
}));

test('pre-handoff rejects a used target backup slot',()=>priorFixture(x=>{
 fs.mkdirSync(path.join(x.root,'backups','handoff-21854e1a250f3b4795b20d1fdf00b5da0296da30'));
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'TARGET_HANDOFF_SLOT_ALREADY_USED');
}));
test('pre-handoff rejects active install lease',()=>priorFixture(x=>{
 fs.mkdirSync(path.join(x.root,'leases/controller-install'),{recursive:true});
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:x.io});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'ACTIVE_LEASE_OR_RECOVERY_MARKER');
}));
test('pre-handoff blocks when ACL observations are unavailable',()=>priorFixture(x=>{
 const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
  env:{},startupPath:x.startupPath,
  identify:()=> 'IDENTIFIED|'+x.proof.created+'|'+x.proof.session+'|'+x.proof.sid,
  alive:()=>true,readGroups:()=> 'S-1-16-8192',git:x.git,io:x.io,
  acl:()=>({status:'ACL_QUERY_UNAVAILABLE',aclVerified:false,entries:[]})});
 assert.equal(result.status,'STATE_UNKNOWN');
 assert.equal(result.reason,'ACL_OBSERVATION_UNAVAILABLE');
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.operationalWrites,0);
}));
test('pre-handoff refuses hosted Actions and Runner contexts',()=>priorFixture(x=>{
 for(const env of [{GITHUB_ACTIONS:'true'},{RUNNER_NAME:'hosted'}]){
  const result=inspectPreHandoff({rootPath:x.root,repoRoot:x.repoRoot,platform:'win32',
   env,startupPath:x.startupPath,identify:()=>'',alive:()=>true,
   readGroups:()=> 'S-1-16-8192',git:x.git,acl:inertAcl,io:x.io});
  assert.equal(result.status,'STATE_UNKNOWN');
  assert.equal(result.reason,'INDEPENDENT_WINDOWS_OPERATOR_REQUIRED');
 }
}));

test('ACL scope contract: withdrawn full-tree DACL enforcement stays absent from Main maintenance preflight',()=>{
 const source=fs.readFileSync(new URL('../tools/maintenance-preflight-readonly.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/ZGMINI_MAINTENANCE_DACL_POLICY_V1|ACL_POLICY_VERIFIED|ACL_POLICY_MISMATCH/);
 assert.match(source,/ACL_OBSERVED_POLICY_UNVERIFIED/);
 assert.match(source,/ACL_OBSERVATION_UNAVAILABLE/);
});

test('ACL scope contract: ordinary Intake CI never invokes an operator-host ACL preflight',()=>{
 const workflow=fs.readFileSync(new URL('../.github/workflows/intake-focused-regression.yml',import.meta.url),'utf8');
 assert.match(workflow,/runs-on:\s*ubuntu-24\.04/);
 assert.match(workflow,/tests\/maintenance-preflight-readonly\.test\.mjs/);
 assert.doesNotMatch(workflow,/--phase\s+pre-handoff|icacls(?:\.exe)?|Get-Acl|receiptPathAclSha256|ACL_OBSERVATION_UNAVAILABLE/);
});

test('ACL scope contract: receipt-path and Native Writer ACL proof remain effect-specific protections',()=>{
 const watchdog=fs.readFileSync(new URL('../tools/independent-cas-watchdog-runtime.mjs',import.meta.url),'utf8');
 const writer=fs.readFileSync(new URL('../tools/native-writer-b-policy-package.mjs',import.meta.url),'utf8');
 assert.match(watchdog,/readTrustedReceiptAclDigest/);
 assert.match(watchdog,/RECEIPT_ACL_PIN_MISMATCH/);
 assert.match(writer,/report\.aclVerified===true/);
 assert.match(writer,/NATIVE_POLICY_FINAL_HOST_READBACK_STOP/);
});

test('public controller tree proof binds raw Git blobs and complete host inventory',async()=>{
 const {buildControllerTreeProof,matchesControllerTreeProof}=await import('../tools/public-controller-tree-proof.mjs');
 const bytes=Buffer.from('fixture'),sha=createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 const {INSTALLABLE_FILES}=await import('../tools/maintenance-contract.mjs');
 const paths=[...INSTALLABLE_FILES];
 const tree=paths.map(path=>({path,type:'blob',mode:'100644',sha}));
 const input={sourceSha:'b'.repeat(40),tree,readBlob:()=>bytes};
 assert.throws(()=>buildControllerTreeProof({...input,tree:tree.slice(1)}),/TREE_PROOF_REQUIRED_FILE/);
 const proof=buildControllerTreeProof(input);
 const host={controllerSourceSha:'b'.repeat(40),controllerFiles:{...proof.files}};
 assert.equal(matchesControllerTreeProof(proof,host),true);
 delete host.controllerFiles[paths[0]];assert.equal(matchesControllerTreeProof(proof,host),false);
 assert.throws(()=>buildControllerTreeProof({...input,readBlob:()=>Buffer.from('tampered')}),/TREE_PROOF_BLOB_MISMATCH/);
 assert.throws(()=>buildControllerTreeProof({...input,tree:tree.map((x,i)=>i===0?{...x,mode:'120000'}:x)}),/TREE_PROOF_ENTRY/);
 assert.throws(()=>buildControllerTreeProof({...input,tree:[...tree,tree[0]]}),/TARGET_TREE_PATH/);
});

test('controller Git object proof uses immutable commit and NUL-delimited tree',async()=>{
 const {readControllerGitTreeProof}=await import('../tools/public-controller-tree-proof.mjs');
 const {INSTALLABLE_FILES}=await import('../tools/maintenance-contract.mjs');
 const sourceSha='c'.repeat(40),bytes=Buffer.from('fixture');
 const sha=createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 const listing=Buffer.from(INSTALLABLE_FILES.map(p=>'100644 blob '+sha+'\t'+p+'\0').join(''));
 const git=args=>{
  if(args[0]==='rev-parse'){assert.deepEqual(args,['rev-parse','--verify',sourceSha+'^{commit}']);return Buffer.from(sourceSha+'\n');}
  if(args[0]==='ls-tree'){assert.deepEqual(args,['ls-tree','-r','-z','--full-tree',sourceSha,'--','controller','config']);return listing;}
  assert.deepEqual(args,['cat-file','blob',sha]);return bytes;
 };
 assert.equal(Object.keys(readControllerGitTreeProof({sourceSha,git}).files).length,INSTALLABLE_FILES.length);
 assert.throws(()=>readControllerGitTreeProof({sourceSha:'main',git}),/GIT_PROOF_INPUT/);
 assert.throws(()=>readControllerGitTreeProof({sourceSha,git:a=>a[0]==='rev-parse'?Buffer.from('d'.repeat(40)):git(a)}),/GIT_PROOF_COMMIT/);
 assert.throws(()=>readControllerGitTreeProof({sourceSha,git:a=>a[0]==='ls-tree'?listing.subarray(0,-1):git(a)}),/GIT_PROOF_LISTING/);
});

test('selective approval proof rejects unmerged or foreign repository metadata before Git access',async()=>{
 const {verifySelectiveControllerApproval}=await import('../tools/public-controller-tree-proof.mjs');
 const sourceSha='a'.repeat(40),mainSha='b'.repeat(40);
 const pr={number:5079,merged:true,merge_commit_sha:'c'.repeat(40),base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control'}}};
 const git=()=>{throw Error('unexpected Git access');};
 for(const x of [{...pr,merged:false},{...pr,base:{ref:'main',repo:{full_name:'other/repo'}}},{...pr,merge_commit_sha:'main'}])
  assert.throws(()=>verifySelectiveControllerApproval({sourceSha,mainSha,pr:x,git}),/SELECTIVE_APPROVAL_PROOF/);
});

test('selective approval proof binds approved pin, exact delta and immutable blobs',async()=>{
 const {verifySelectiveControllerApproval}=await import('../tools/public-controller-tree-proof.mjs');
 const {INSTALLABLE_FILES,manifestFingerprint}=await import('../tools/maintenance-contract.mjs');
 const sourceSha='a'.repeat(40),mainSha='b'.repeat(40),mergeSha='c'.repeat(40),installedSha='d'.repeat(40);
 const bytes=Buffer.from('approved fixture'),blob=createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 const path=INSTALLABLE_FILES[0],hash=createHash('sha256').update(bytes).digest('hex');
 const allowFiles=[{path,sha256:hash}],approvalRef='https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5079';
 const manifest={schema:'ZGMINI_PC_UPDATE_V1',targetSha:sourceSha,installedSha,purpose:'pc-controller-maintenance',controllerOnlyInstall:true,
 approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref:approvalRef},
 checks:{status:'PASS',targetSha:sourceSha,manifestSha256:manifestFingerprint(allowFiles).sha256},
 selectiveSource:{schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',branch:'codex/test-overlay',mainSha,customPaths:[path]},allowFiles};
 const pin={schema:'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',installedSha,targetSha:sourceSha,sourceMainSha:mainSha,targetBranch:'codex/test-overlay',customPaths:[path],allowFiles,approvalRef};
 const pr={number:5079,merged:true,merge_commit_sha:mergeSha,base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control'}}};
 const git=args=>{
  if(args[0]==='merge-base')return Buffer.alloc(0);
  if(args[0]==='show')return Buffer.from(JSON.stringify(args[1].includes('/controller-updates/')?manifest:pin));
  if(args[0]==='diff')return Buffer.from(path+'\0');
  if(args[0]==='rev-parse')return Buffer.from(sourceSha+'\n');
  if(args[0]==='ls-tree')return Buffer.from(INSTALLABLE_FILES.map(p=>'100644 blob '+blob+'\t'+p+'\0').join(''));
  if(args[0]==='cat-file')return bytes;
  throw Error('unexpected Git call');
 };
 const input={sourceSha,mainSha,pr,git};
 const result=verifySelectiveControllerApproval(input);
 assert.equal(result.executionAuthorized,false);
 assert.equal(result.proof.files[path],hash);
 assert.throws(()=>verifySelectiveControllerApproval({...input,git:a=>a[0]==='diff'?Buffer.from(path+'\0extra\0'):git(a)}),/SELECTIVE_APPROVAL_PROOF/);
 assert.throws(()=>verifySelectiveControllerApproval({...input,git:a=>a[0]==='show'&&a[1].startsWith(mergeSha+':')?Buffer.from(JSON.stringify({...pin,targetSha:installedSha})):git(a)}),/SELECTIVE_PIN_MISMATCH/);
 assert.throws(()=>verifySelectiveControllerApproval({...input,git:a=>a[0]==='merge-base'?(()=>{throw Error('not ancestor')})():git(a)}),/not ancestor/);
});

test('standard approval proof binds ordinary approved target and rejects wrong delta',async()=>{
 const {verifyStandardControllerApproval}=await import('../tools/public-controller-tree-proof.mjs');
 const {INSTALLABLE_FILES,manifestFingerprint}=await import('../tools/maintenance-contract.mjs');
 const sourceSha='a'.repeat(40),mainSha='b'.repeat(40),mergeSha='c'.repeat(40),installedSha='d'.repeat(40);
 const bytes=Buffer.from('ordinary fixture'),blob=createHash('sha1').update('blob '+bytes.length+String.fromCharCode(0)).update(bytes).digest('hex');
 const path=INSTALLABLE_FILES[0],hash=createHash('sha256').update(bytes).digest('hex');
 const allowFiles=[{path,sha256:hash}];
 const manifest={schema:'ZGMINI_PC_UPDATE_V1',targetSha:sourceSha,installedSha,purpose:'pc-controller-maintenance',controllerOnlyInstall:true,
 approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5079'},
 checks:{status:'PASS',targetSha:sourceSha,manifestSha256:manifestFingerprint(allowFiles).sha256},
 backup:{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:installedSha}},
 postOperation:'core-status',postSourceBranch:'main',postSourceSha:sourceSha,allowFiles};
 const pr={number:5079,merged:true,merge_commit_sha:mergeSha,base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control'}}};
 const git=args=>{
  if(args[0]==='merge-base')return Buffer.alloc(0);
  if(args[0]==='show')return Buffer.from(JSON.stringify(manifest));
  if(args[0]==='diff')return Buffer.from(path+'\0');
  if(args[0]==='rev-parse')return Buffer.from(sourceSha+'\n');
  if(args[0]==='ls-tree')return Buffer.from(INSTALLABLE_FILES.map(p=>'100644 blob '+blob+'\t'+p+'\0').join(''));
  if(args[0]==='cat-file')return bytes;
  throw Error('unexpected Git call');
 };
 const input={sourceSha,mainSha,pr,git};
 assert.equal(verifyStandardControllerApproval(input).proof.files[path],hash);
 assert.equal(verifyStandardControllerApproval(input).executionAuthorized,false);
 assert.throws(()=>verifyStandardControllerApproval({...input,git:a=>a[0]==='diff'?Buffer.from('.github/workflows/pc-job.yml\0'+path+'\0'):git(a)}),/CONTROLLER_ONLY_LIVE_WORKFLOW_CHANGED/);
 assert.throws(()=>verifyStandardControllerApproval({...input,pr:{...pr,number:5080}}),/STANDARD_APPROVAL_PROOF/);
 assert.throws(()=>verifyStandardControllerApproval({...input,git:a=>a[0]==='merge-base'?(()=>{throw Error('not ancestor')})():git(a)}),/not ancestor/);
});

test('controller approval proof reads real Git commit tree and blob objects',async()=>{
 const {verifyStandardControllerApproval}=await import('../tools/public-controller-tree-proof.mjs');
 const {INSTALLABLE_FILES,manifestFingerprint}=await import('../tools/maintenance-contract.mjs');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'controller-git-proof-'));
 const git=args=>execFileSync('git',['--no-replace-objects',...args],{cwd:root,windowsHide:true,maxBuffer:4*1024*1024});
 const commit=message=>{git(['add','--all']);git(['commit','-m',message]);return git(['rev-parse','HEAD']).toString().trim();};
 try{
  git(['init','-b','main']);git(['config','user.name','Proof Fixture']);git(['config','user.email','proof@example.invalid']);git(['config','core.autocrlf','false']);git(['config','commit.gpgsign','false']);
  for(const rel of INSTALLABLE_FILES){const file=path.join(root,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'baseline\n');}
  const installedSha=commit('baseline');
  const rel=INSTALLABLE_FILES[0],bytes=Buffer.from('approved change\n');
  fs.writeFileSync(path.join(root,rel),bytes);
  const sourceSha=commit('approved controller change');
  const allowFiles=[{path:rel,sha256:hash(bytes)}];
  const manifest={schema:'ZGMINI_PC_UPDATE_V1',targetSha:sourceSha,installedSha,purpose:'pc-controller-maintenance',controllerOnlyInstall:true,
   approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/5079'},
   checks:{status:'PASS',targetSha:sourceSha,manifestSha256:manifestFingerprint(allowFiles).sha256},
   backup:{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:installedSha}},
   postOperation:'core-status',postSourceBranch:'main',postSourceSha:sourceSha,allowFiles};
  const dir=path.join(root,'approvals','controller-updates');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,sourceSha+'.json'),JSON.stringify(manifest));
  const mainSha=commit('record approval');
  const pr={number:5079,merged:true,merge_commit_sha:sourceSha,base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control'}}};
  const result=verifyStandardControllerApproval({sourceSha,mainSha,git,pr});
  assert.equal(result.proof.files[rel],hash(bytes));assert.equal(Object.keys(result.proof.files).length,INSTALLABLE_FILES.length);
  assert.equal(result.executionAuthorized,false);
  fs.writeFileSync(path.join(root,rel),'uncommitted tampering');
  assert.equal(verifyStandardControllerApproval({sourceSha,mainSha,git,pr}).proof.files[rel],hash(bytes));
  assert.throws(()=>verifyStandardControllerApproval({sourceSha,mainSha,git,pr:{...pr,merge_commit_sha:mainSha}}));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('historical public A approvals retain exact approved Git bytes',async t=>{
 const {verifySelectiveControllerApproval,prepareApprovedControllerEvidence,decodeControllerProofEvidence,approvedEvidenceFromCli}=await import('../tools/public-controller-tree-proof.mjs');
 // Frozen historical compatibility evidence, not an execution allowlist.
 const mainSha='b127da6102806ceaed2e5aa7d3490f6323b80420';
 const rows=[
 [4260,'555f95708984580cd7d5a0fd05a80b718e867710','ac0e806a929bcab05b72115edd5d673b172839f3'],
 [4283,'cde1dd372210e4658ae348cb9e2577967cb11634','f96187723c25d2059a53e587d9b31717deaab277'],
 [4302,'d3764580fdb08ecddd5f9b1064051eec30f90492','b7b7eb92802d0e974ee3ad9a2d2689e37ae41bb4'],
 [4321,'66b8a66c6112441576917e0ac9fbe4d39cbd5eea','c36c51428d9d4ff78528187783a5b88d6c45f5f9'],
 [4341,'ee8d8ea8fc7f29a64fb3636f4280e5c6ba51a5c9','6c4a947b13f56a1e86f00f2d6dfd38917a95e431'],
 [4354,'15c109dcc2e64a9d2d443f50efc7fe4ce06ff807','945226c433386d1e9ba042d9c32b6941bdee239a'],
 [4936,'0323d47515b6be1687f3b93084461bd095554320','440ee1917883a4d46e372714fc2f9753ca40eca9'],
 [5079,'d3cdc35afaf0d741b51ff29e7890b2a2372372a6','3487002c904f6cb86287b36f0baf5b955f0b40db']];
 const rawGit=args=>execFileSync('git',['--no-replace-objects',...args],{cwd:new URL('../',import.meta.url),windowsHide:true,maxBuffer:8*1024*1024,timeout:15000});
 // Frozen test-local object bytes only: no refs, ancestry, manifests, tree
 // listings, failed reads or operational proof results are cached.
 // Each proof still rehashes every blob and checks its approval independently.
 const blobBytes=new Map();
 // A performance optimization must not introduce a hosted Runner memory
 // bottleneck. Once the budget is full, use the original Git read path.
 const maxCachedBytes=16*1024*1024,maxCachedObjects=1024;
 let blobReads=0,blobReuses=0,cachedBytes=0;
 const git=args=>{
  if(args.length!==3||args[0]!=='cat-file'||args[1]!=='blob'||! /^[a-f0-9]{40}$/.test(args[2]))return rawGit(args);
  const sha=args[2];
  if(blobBytes.has(sha)){
   blobReuses++;
   return Buffer.from(blobBytes.get(sha));
  }
  const bytes=rawGit(args);
  blobReads++;
  if(blobBytes.size<maxCachedObjects&&bytes.length<=maxCachedBytes-cachedBytes){
   blobBytes.set(sha,Buffer.from(bytes));
   cachedBytes+=bytes.length;
  }
  return bytes;
 };
 for(const [number,sourceSha,merge_commit_sha] of rows)await t.test('approval '+number+' '+sourceSha.slice(0,8),async()=>{
  // Selective branch objects need not be reachable from Main. Absence is
  // reported explicitly; never count absent objects as verified.
  const pr={number,merged:true,merge_commit_sha,base:{ref:'main',repo:{full_name:'ansqhd5774-Choi/zgmini-pc-control'}}};
  const manifest=JSON.parse(git(['show',mainSha+':approvals/controller-updates/'+sourceSha+'.json']).toString('utf8'));
  for(const item of manifest.allowFiles){
   assert.equal(hash(git(['show',sourceSha+':'+item.path])),item.sha256,item.path);
   if(!manifest.selectiveSource.customPaths.includes(item.path))
    assert.equal(hash(git(['show',manifest.selectiveSource.mainSha+':'+item.path])),item.sha256,item.path);
  }
  const result=verifySelectiveControllerApproval({sourceSha,mainSha,git,pr});
  assert.equal(result.executionAuthorized,false);
  const prepared=prepareApprovedControllerEvidence({sourceSha,mainSha,git,pr});
  assert.equal(prepared.executionAuthorized,false);
  assert.equal(prepared.operationalWrites,0);
  if(number===4260){
   const repo='repos/ansqhd5774-Choi/zgmini-pc-control',calls=[];
   const run=(command,args,options)=>{
    calls.push(command);
    if(command==='git')return execFileSync('git',args,{...options,cwd:new URL('../',import.meta.url)});
    const route=args.at(-1);
    if(route===repo+'/branches/main')return Buffer.from(JSON.stringify({name:'main',commit:{sha:mainSha}}));
    if(route===repo+'/pulls/'+number)return Buffer.from(JSON.stringify({...pr,base:{...pr.base,repo:{...pr.base.repo,id:1442936296,owner:{id:327938088}}}}));
    throw Error('UNEXPECTED_GH_ROUTE');
   };
   const observed=await approvedEvidenceFromCli(['--source-sha',sourceSha],{run});
   assert.equal(observed.sha256,prepared.sha256);
   assert.deepEqual(calls.filter(x=>x==='gh'),['gh','gh']);
   assert.equal(observed.executionAuthorized,false);
  }
  assert.deepEqual(decodeControllerProofEvidence({bytes:prepared.bytes,expectedSha256:prepared.sha256,expectedSourceSha:sourceSha}),{...result,proof:{...result.proof,files:{...result.proof.files}}});
  assert.throws(()=>prepareApprovedControllerEvidence({sourceSha,mainSha,git,pr:{...pr,merged:false}}),/SELECTIVE_APPROVAL_PROOF/);
  t.diagnostic('verified '+sourceSha+' tree files='+Object.keys(result.proof.files).length+' approved changes='+manifest.allowFiles.length);
 });
 t.diagnostic('historical immutable Git blob reads='+blobReads+' reused='+blobReuses+' cachedBytes='+cachedBytes+' cachedObjects='+blobBytes.size);
});

test('installed controller proof verifies actual files independently of host hashes',async()=>{
 const {verifyInstalledControllerProof}=await import('../tools/public-controller-tree-proof.mjs');
 const {INSTALLABLE_FILES}=await import('../tools/maintenance-contract.mjs');
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'installed-controller-proof-'));
 const bytes=Buffer.from('approved file'),sourceSha='a'.repeat(40),files=Object.fromEntries(INSTALLABLE_FILES.map(p=>[p,hash(bytes)]));
 const proof={sourceSha,files};
 const host={schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:sourceSha,controllerFiles:{...files}};
 const save=()=>fs.writeFileSync(path.join(root,'host.json'),JSON.stringify(host));
 try{
  for(const rel of INSTALLABLE_FILES){const file=path.join(root,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);}
  save();
  assert.deepEqual(verifyInstalledControllerProof({root,proof}),{sourceSha,filesVerified:INSTALLABLE_FILES.length,executionAuthorized:false,operationalWrites:0});
  const rel=INSTALLABLE_FILES[0],file=path.join(root,rel);
  fs.writeFileSync(file,'tampered');
  assert.throws(()=>verifyInstalledControllerProof({root,proof}),/INSTALLED_PROOF_BYTES_MISMATCH/);
  host.controllerFiles[rel]=hash('tampered');save();
  assert.throws(()=>verifyInstalledControllerProof({root,proof}),/INSTALLED_PROOF_HOST_MISMATCH/);
  host.controllerFiles[rel]=files[rel];save();fs.writeFileSync(file,bytes);
  const alias=path.join(root,'hardlink');fs.linkSync(file,alias);
  assert.throws(()=>verifyInstalledControllerProof({root,proof}),/INSTALLED_PROOF_FILE_UNTRUSTED/);
  fs.unlinkSync(alias);
  delete host.controllerFiles[rel];save();
  assert.throws(()=>verifyInstalledControllerProof({root,proof}),/INSTALLED_PROOF_HOST_MISMATCH/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('controller proof transport requires independently pinned digest and revision',async()=>{
 const {encodeControllerProofEvidence,decodeControllerProofEvidence}=await import('../tools/public-controller-tree-proof.mjs');
 const {INSTALLABLE_FILES}=await import('../tools/maintenance-contract.mjs');
 const sourceSha='a'.repeat(40),files=Object.fromEntries(INSTALLABLE_FILES.map(p=>[p,hash('source')]));
 const result={proof:{sourceSha,files},mainSha:'b'.repeat(40),approvalMergeSha:'c'.repeat(40),executionAuthorized:false};
 const {bytes,sha256}=encodeControllerProofEvidence(result);
 const input={bytes,expectedSha256:sha256,expectedSourceSha:sourceSha};
 assert.deepEqual(decodeControllerProofEvidence(input),result);
 assert.throws(()=>decodeControllerProofEvidence({...input,expectedSourceSha:'d'.repeat(40)}),/CONTROLLER_EVIDENCE_IDENTITY/);
 assert.throws(()=>decodeControllerProofEvidence({...input,bytes:Buffer.concat([bytes,Buffer.from(' ')])}),/CONTROLLER_EVIDENCE_DIGEST/);
 assert.throws(()=>decodeControllerProofEvidence({bytes,expectedSourceSha:sourceSha}),/CONTROLLER_EVIDENCE_DIGEST/);
 const altered=Buffer.from(JSON.stringify({...JSON.parse(bytes.toString()),executionAuthorized:true})+'\n');
 assert.throws(()=>decodeControllerProofEvidence({...input,bytes:altered,expectedSha256:hash(altered)}),/CONTROLLER_EVIDENCE_CANONICAL/);
});

test('authenticated evidence reader rejects wrong repository or missing immutable Main',async()=>{
 const {readApprovedControllerEvidence}=await import('../tools/public-controller-tree-proof.mjs');
 const sourceSha='a'.repeat(40),mainSha='b'.repeat(40),base='repos/ansqhd5774-Choi/zgmini-pc-control';
 const seen=[];
 const getJson=async route=>{seen.push(route);return route===base+'/branches/main'?{name:'main',commit:{sha:mainSha}}:{number:42,base:{repo:{id:1,owner:{id:327938088}}}};};
 const git=args=>args[0]==='rev-parse'?Buffer.from(mainSha+'\n'):Buffer.from(JSON.stringify({targetSha:sourceSha,approval:{ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/42'}}));
 await assert.rejects(readApprovedControllerEvidence({sourceSha,getJson,git}),/APPROVED_SOURCE_REPOSITORY/);
 assert.deepEqual(seen,[base+'/branches/main',base+'/pulls/42']);
 await assert.rejects(readApprovedControllerEvidence({sourceSha,getJson,git:()=>Buffer.from('wrong')}),/APPROVED_SOURCE_LOCAL_MAIN/);
});

test('approved proof CLI uses only fixed GET and immutable Git reads',async()=>{
 const {approvedEvidenceFromCli}=await import('../tools/public-controller-tree-proof.mjs');
 const sourceSha='a'.repeat(40),mainSha='b'.repeat(40),calls=[];
 const run=(exe,args,options)=>{
  calls.push([exe,args]);assert.equal(options.env.GIT_NO_REPLACE_OBJECTS,'1');
  assert.equal(options.env.GH_PROMPT_DISABLED,'1');assert.equal(options.timeout,15000);
  if(exe==='gh')return Buffer.from(JSON.stringify({name:'main',commit:{sha:mainSha}}));
  return Buffer.from('wrong');
 };
 await assert.rejects(approvedEvidenceFromCli(['--source-sha',sourceSha],{run}),/APPROVED_SOURCE_LOCAL_MAIN/);
 assert.deepEqual(calls,[['gh',['api','--hostname','github.com','--method','GET','repos/ansqhd5774-Choi/zgmini-pc-control/branches/main']],['git',['--no-replace-objects','rev-parse','--verify',mainSha+'^{commit}']]]);
 await assert.rejects(approvedEvidenceFromCli(['--source-sha','--help'],{run}),/APPROVED_SOURCE_USAGE/);
 assert.equal(calls.length,2);
});
