import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {verifyGmailRuntime,runInstalledGmailProfile,createGmailDeadline,createGmailCallAccounting} from '../controller/gmail-installed-profile.mjs';
import {GMAIL_RUNTIME_FILES} from '../controller/gmail-runtime-manifest.mjs';
import {validateControllerImportClosure,validateControllerConfigTransition,validateControllerOnlyInstallDelta} from '../tools/maintenance-contract.mjs';
const modules=['gmail-installed-profile.mjs','gmail-runtime-manifest.mjs','gmail-controller-read-operation.mjs','gmail-read-adapter.mjs'].map(x=>'controller/'+x);
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const host=()=>({controllerFiles:Object.fromEntries(modules.map(p=>[p,createHash('sha256').update(read(p)).digest('hex')]))});
function fixture(t){
 const runtimeRoot=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'gmail-integrity-')));
 t.after(()=>fs.rmSync(runtimeRoot,{recursive:true,force:true}));
 const pins={};
 for(const name of Object.keys(GMAIL_RUNTIME_FILES)){const bytes=Buffer.from('fixture:'+name);fs.writeFileSync(path.join(runtimeRoot,name),bytes);pins[name]=createHash('sha256').update(bytes).digest('hex');}
 return {runtimeRoot,pins};
}
test('fixed manifest has five valid pins',()=>{assert.equal(Object.keys(GMAIL_RUNTIME_FILES).length,5);assert.ok(Object.isFrozen(GMAIL_RUNTIME_FILES));for(const hash of Object.values(GMAIL_RUNTIME_FILES))assert.match(hash,/^[a-f0-9]{64}$/);});
test('matching hashes',t=>assert.equal(verifyGmailRuntime(host(),fixture(t)),true));
test('missing file',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.runtimeRoot,'gmail_api_bridge.py'));assert.equal(verifyGmailRuntime(host(),f),false);});
test('hash mismatch',t=>{const f=fixture(t);fs.appendFileSync(path.join(f.runtimeRoot,'gmail_api_bridge.py'),'changed');assert.equal(verifyGmailRuntime(host(),f),false);});
test('symbolic link',t=>{const f=fixture(t),p=path.join(f.runtimeRoot,'gmail_api_bridge.py');fs.renameSync(p,p+'.target');try{fs.symlinkSync(p+'.target',p);}catch(e){if(process.platform!=='win32'||e.code!=='EPERM')throw e;fs.mkdirSync(p+'.dir');fs.symlinkSync(p+'.dir',p,'junction');t.diagnostic('File symlink privilege unavailable; actual junction rejection tested instead');}assert.equal(verifyGmailRuntime(host(),f),false);});
test('hard link',t=>{const f=fixture(t),p=path.join(f.runtimeRoot,'gmail_api_bridge.py');fs.linkSync(p,p+'.alias');assert.equal(verifyGmailRuntime(host(),f),false);});
test('missing Controller attestation',t=>{const h=host();delete h.controllerFiles[modules[1]];assert.equal(verifyGmailRuntime(h,fixture(t)),false);});
test('invalid Controller attestation',t=>{const h=host();h.controllerFiles[modules[1]]='bad';assert.equal(verifyGmailRuntime(h,fixture(t)),false);});
test('missing pin',t=>{const f=fixture(t);delete f.pins['gmail_api_bridge.py'];assert.equal(verifyGmailRuntime(host(),f),false);});
test('unattested runtime blocked before execution',async()=>{assert.equal((await runInstalledGmailProfile({},{})).code,'GMAIL_RUNTIME_MANIFEST_UNVERIFIED');});
test('existing installation contract accepts Gmail import closure and A transition',()=>{
 const paths=fs.readdirSync(new URL('../controller/',import.meta.url),{recursive:true}).map(p=>'controller/'+p.replaceAll('\\','/'));
 const changed=['controller/operations.mjs',...modules,'config/operations.json'];
 assert.equal(validateControllerImportClosure(paths,changed,read).status,'VERIFIED');
 const next=JSON.parse(read('config/operations.json')),previous=structuredClone(next);
 assert.equal(next.operations['gmail-profile-readonly'].grade,'A');
 delete previous.operations['gmail-profile-readonly'];
 assert.equal(validateControllerConfigTransition(previous,next),true);
 assert.equal(validateControllerOnlyInstallDelta(changed,changed.map(path=>({path}))),true);
});

test('deadline starts with 75 seconds and four ten-second calls',()=>{const d=createGmailDeadline(()=>0);assert.equal(d.remaining(),75000);d.assertBridgeBudget();for(let i=0;i<4;i++)assert.equal(d.nextApiTimeout(),10000);assert.throws(()=>d.nextApiTimeout(),/GMAIL_DEADLINE_EXCEEDED/);});
test('bridge blocked when less than 35 seconds remain',()=>{let now=0;const d=createGmailDeadline(()=>now);now=40000;d.assertBridgeBudget();now=40001;assert.throws(()=>d.assertBridgeBudget(),/GMAIL_DEADLINE_EXCEEDED/);});
test('API timeout clipped to remaining budget',()=>{let now=0;const d=createGmailDeadline(()=>now);now=71000;assert.equal(d.nextApiTimeout(),4000);now=75000;assert.equal(d.remaining(),0);assert.throws(()=>d.nextApiTimeout(),/GMAIL_DEADLINE_EXCEEDED/);});
test('35 second bridge and four API calls leave 105 seconds of controller budget',()=>{let now=0;const d=createGmailDeadline(()=>now);d.assertBridgeBudget();now=35000;for(let i=0;i<4;i++)now+=d.nextApiTimeout();assert.equal(now,75000);assert.equal(180000-now,105000);assert.throws(()=>d.nextApiTimeout(),/GMAIL_DEADLINE_EXCEEDED/);});

test('Gmail worker environment only includes fixed account directories',async()=>{
 const {gmailWorkerEnvironment}=await import('../controller/engine.mjs');
 const base={PATH:'fixed',TEMP:'workspace'},source={LOCALAPPDATA:'local',APPDATA:'roaming',USERPROFILE:'profile',GH_TOKEN:'secret',PATH:'unsafe',PYTHONPATH:'unsafe'};
 assert.deepEqual(gmailWorkerEnvironment('gmail-profile-readonly',base,source),{...base,LOCALAPPDATA:'local',APPDATA:'roaming',USERPROFILE:'profile'});
 assert.equal(gmailWorkerEnvironment('core-status',base,source),base);
});
test('Gmail worker timeout or missing termination evidence retains leases',async()=>{
 const {gmailTerminationUncertain}=await import('../controller/engine.mjs');
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42,timedOut:true},{terminationVerified:true}),true);
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42},null),true);
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42},{terminationVerified:false}),true);
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42},{terminationVerified:true}),true);
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42,terminationUnknown:false,containmentVerified:true},null),false);
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42,timedOut:true,terminationUnknown:false,containmentVerified:true},null),false);
 assert.equal(gmailTerminationUncertain('gmail-profile-readonly',{pid:42,terminationUnknown:true,containmentVerified:true},null),true);
 assert.equal(gmailTerminationUncertain('core-status',{pid:42,timedOut:true},null),false);
});

test('accounting never guesses missing provider evidence',()=>{const a=createGmailCallAccounting();a.recordGithubCliAttempt();assert.deepEqual(a.snapshot(),{providerCalls:null,githubCliAttempts:1});a.acceptBridgeAccounting({oauthHttpAttempts:2,gmailHttpAttempts:1});assert.equal(a.snapshot().providerCalls,null);});
test('accounting accepts bounded observed attempts',()=>{const a=createGmailCallAccounting();a.acceptBridgeAccounting({oauthHttpAttempts:1,gmailHttpAttempts:1});a.recordGithubCliAttempt();a.recordGithubCliAttempt();assert.deepEqual(a.snapshot(),{providerCalls:2,githubCliAttempts:2});});

test('Engine accounting preserves normal and zero counts',async()=>{const {projectGmailCallAccounting:p}=await import('../controller/engine.mjs');assert.deepEqual(p({providerCalls:2,githubCliAttempts:4}),{providerCalls:2,githubCliAttempts:4});assert.deepEqual(p({providerCalls:0,githubCliAttempts:0}),{providerCalls:0,githubCliAttempts:0});});
test('Engine accounting missing evidence stays unknown',async()=>{const {projectGmailCallAccounting:p}=await import('../controller/engine.mjs');assert.deepEqual(p(null),{providerCalls:null,githubCliAttempts:null});assert.deepEqual(p({providerCalls:1}),{providerCalls:1,githubCliAttempts:null});});
test('Engine accounting rejects out of range and noninteger counts',async()=>{const {projectGmailCallAccounting:p}=await import('../controller/engine.mjs');for(const [providerCalls,githubCliAttempts] of [[3,5],[-1,-1],[1.5,2.5],['2','4']])assert.deepEqual(p({providerCalls,githubCliAttempts}),{providerCalls:null,githubCliAttempts:null});});
test('Watchdog receipt publishes only bounded Gmail accounting',async()=>{const {projectIndependentGmailAccounting:p,independentPublicReceipt}=await import('../tools/independent-cas-watchdog-runtime.mjs');assert.deepEqual(p({providerCalls:2,githubCliAttempts:4,secret:'PRIVATE_TEST'}),{providerCalls:2,githubCliAttempts:4});assert.deepEqual(p({providerCalls:3}),{providerCalls:null,githubCliAttempts:null});const receipt={grade:'A',issueNumber:1,status:'PASS',code:'GMAIL_READ_COMPLETED',gmailAccounting:{providerCalls:2,githubCliAttempts:4,secret:'PRIVATE_TEST'}};const body=independentPublicReceipt(receipt);assert.ok(body.includes('GMAIL_ACCOUNTING: {"providerCalls":2,"githubCliAttempts":4}'));assert.ok(!body.includes('PRIVATE_TEST'));assert.ok(!independentPublicReceipt({...receipt,grade:'B'}).includes('GMAIL_ACCOUNTING:'));});

test('native containment receipt accepts normal and verified forced termination',async()=>{
 const {validateWindowsJobReceipt:v}=await import('../controller/windows-job-launcher.mjs');
 const receipt={schema:'ZGMINI_WINDOWS_JOB_V1',terminationVerified:true,timedOut:false,exitCode:0,activeProcesses:0};
 assert.equal(v(receipt,0,null),true);
 assert.equal(v({...receipt,timedOut:true,exitCode:1},0,null),true);
});
test('native containment receipt rejects malformed or unverified evidence',async()=>{
 const {validateWindowsJobReceipt:v}=await import('../controller/windows-job-launcher.mjs');
 const r={schema:'ZGMINI_WINDOWS_JOB_V1',terminationVerified:true,timedOut:false,exitCode:0,activeProcesses:0};
 for(const x of [null,{}, {...r,activeProcesses:1},{...r,terminationVerified:false},{...r,schema:'OTHER'},{...r,timedOut:0},{...r,exitCode:-1},{...r,exitCode:4294967296},{...r,extra:true}])assert.equal(v(x,0,null),false);
 assert.equal(v(r,1,null),false);assert.equal(v(r,0,'SIGTERM'),false);
});
test('Gmail lease decisions require native proof even without worker PID',async()=>{
 const {gmailTerminationUncertain:u}=await import('../controller/engine.mjs');
 for(const x of [null,{}, {pid:null,terminationUnknown:true},{pid:42,terminationUnknown:false},{pid:42,containmentVerified:true}])assert.equal(u('gmail-profile-readonly',x),true);
 assert.equal(u('gmail-profile-readonly',{containmentVerified:true,terminationUnknown:false,timedOut:true}),false);
});

test('atomic containment source uses extended startup and Job List without late assignment',async()=>{
 const {WINDOWS_JOB_SOURCE:s}=await import('../controller/windows-job-source.mjs');
 assert.match(s,/class StartupEx\(C.Structure\)/);
 assert.match(s,/UpdateProcThreadAttribute\(attributes,0,0x0002000D,/);
 assert.match(s,/CreateProcessW\(node,command,None,None,False,0x4\|0x08000000\|0x00080000/);
 assert.match(s,/si.startup.cb=C.sizeof\(si\)/);
 assert.ok(!s.includes('AssignProcessToJobObject'));
});
test('atomic containment verifies membership before resuming suspended worker',async()=>{
 const {WINDOWS_JOB_SOURCE:s}=await import('../controller/windows-job-source.mjs');
 const steps=['deadline=time.monotonic()+timeout_ms/1000','k.CreateJobObjectW(None,None)','k.SetInformationJobObject(job,9','k.UpdateProcThreadAttribute(attributes,0','k.CreateProcessW(node,command','k.IsProcessInJob(pi.process,job','raise OSError(\'JOB_MEMBERSHIP_UNVERIFIED\')','k.ResumeThread(pi.thread)'];
 const positions=steps.map(x=>s.indexOf(x));
 assert.ok(positions.every((x,i)=>x>=0&&(i===0||x>positions[i-1])));
});
test('atomic containment source fails closed and cleans native resources',async()=>{
 const {WINDOWS_JOB_SOURCE:s}=await import('../controller/windows-job-source.mjs');
 assert.match(s,/limits.basic.flags=0x2000/);
 assert.match(s,/if not k.UpdateProcThreadAttribute[^\n]+raise OSError/);
 assert.match(s,/if assigned:\s+k.TerminateJobObject\(job,1\)/);
 assert.match(s,/if initialized:k.DeleteProcThreadAttributeList\(attributes\)/);
 assert.match(s,/for handle in \(pi.thread,pi.process,job\):\s+if handle:k.CloseHandle\(handle\)/);
 assert.match(s,/result\['activeProcesses'\]==0 and k.WaitForSingleObject\(pi.process,0\)==0/);
});

test('native ABI guard checks x64 sizes and critical offsets before binding',async()=>{
 const {WINDOWS_JOB_SOURCE:s}=await import('../controller/windows-job-source.mjs');
 for(const x of ['(C.c_void_p,8)','(Startup,104)','(StartupEx,112)','(Process,24)','(BasicLimit,64)','(ExtendedLimit,144)','(Accounting,48)',"(Startup,'flags',60)","(StartupEx,'attributes',104)","(Accounting,'active',40)"])assert.ok(s.includes(x),x);
 assert.match(s,/raise OSError\('WINDOWS_ABI_MISMATCH'\)/);
 assert.match(s,/verify_abi\(\)\s+k=bind\(\)/);
});
test('native attribute sizing and resume deadline fail closed',async()=>{
 const {WINDOWS_JOB_SOURCE:s}=await import('../controller/windows-job-source.mjs');
 assert.match(s,/C.set_last_error\(0\)/);
 assert.match(s,/C.get_last_error\(\)!=122:\s+raise OSError\('JOB_ATTRIBUTE_SIZE_QUERY_FAILED'\)/);
 assert.match(s,/if time.monotonic\(\)>=deadline: raise OSError\('JOB_DEADLINE_EXCEEDED'\)\s+if k.ResumeThread/);
});

test('Gmail native deadlines leave independent termination and receipt margins',async()=>{
 const {windowsJobTimeBudget}=await import('../controller/windows-job-launcher.mjs');
 const {WINDOWS_JOB_SOURCE:s}=await import('../controller/windows-job-source.mjs');
 const policy=JSON.parse(read('config/operations.json'));
 const ms=policy.operations['gmail-profile-readonly'].timeoutSeconds*1000;
 assert.equal(ms,180000);
 const b=windowsJobTimeBudget(ms);
 assert.deepEqual(b,{nativeMs:120000,launcherMs:150000});
 assert.equal(windowsJobTimeBudget(179999),null);
 assert.equal(windowsJobTimeBudget(NaN),null);
 assert.ok(b.nativeMs+15000<b.launcherMs&&b.launcherMs<ms);
 assert.match(s,/timeout_ms<=120000/);
 assert.match(s,/grace=time.monotonic\(\)\+15/);
});

test('180-second light allowance is restricted to exact new Gmail operation',()=>{
 const next=JSON.parse(read('config/operations.json')),previous=structuredClone(next);
 delete previous.operations['gmail-profile-readonly'];
 assert.equal(validateControllerConfigTransition(previous,next),true);
 for(const timeoutSeconds of [91,179,181,240]){
  const bad=structuredClone(next);bad.operations['gmail-profile-readonly'].timeoutSeconds=timeoutSeconds;
  assert.throws(()=>validateControllerConfigTransition(previous,bad),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
 }
 const other=structuredClone(previous);other.operations['other-readonly']={grade:'A',resource:'light',timeoutSeconds:180};
 assert.throws(()=>validateControllerConfigTransition(previous,other),/CONTROLLER_NEW_OPERATION_NOT_READONLY_A/);
});

test('Python executable digest and file identity fail closed',async t=>{
 const {verifyWindowsPythonExecutable:verify}=await import('../controller/windows-job-launcher.mjs');
 const dir=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'gmail-python-pin-')));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'python.exe'),bytes=Buffer.from('fixture executable');
 fs.writeFileSync(file,bytes);
 const pin=createHash('sha256').update(bytes).digest('hex');
 assert.equal(verify(file,pin),true);
 for(const bad of [undefined,null,'bad','0'.repeat(64)])assert.equal(verify(file,bad),false);
 assert.equal(verify('python.exe',pin),false);
 assert.equal(verify(dir,pin),false);
 const alias=path.join(dir,'alias.exe');fs.linkSync(file,alias);
 assert.equal(verify(file,pin),false);fs.unlinkSync(alias);
 try{fs.symlinkSync(file,alias);assert.equal(verify(alias,pin),false);fs.unlinkSync(alias);}catch(e){if(process.platform!=='win32'||e.code!=='EPERM')throw e;const mock={...fs,lstatSync:()=>({isFile:()=>true,isSymbolicLink:()=>true,nlink:1})};assert.equal(verify(file,pin,mock),false);t.diagnostic('File symlink privilege unavailable; symbolic-link metadata rejection tested with injected IO');}
 fs.appendFileSync(file,'tamper');assert.equal(verify(file,pin),false);
 fs.unlinkSync(file);assert.equal(verify(file,pin),false);
});
test('Python pin missing prevents native launch',async()=>{
 const {launchWindowsJob}=await import('../controller/windows-job-launcher.mjs');
 const r=await launchWindowsJob({ms:180000,host:{},env:{}});
 assert.equal(r.terminationUnknown,true);assert.equal(r.pid,null);
});
