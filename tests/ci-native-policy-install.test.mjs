import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {makeIndependentPolicyScope,makeIndependentPolicyProof,verifyIndependentPolicyReceipt,
 verifyPolicyTransportTransition,verifyFirstScopeTransition,reviewActivatedWriter4135Successor,
 verifyActivated4135SuccessorReceipt,makeActivated4135SuccessorProof,ACTIVATED_4135_PREIMAGE as PREV,
 FIRST_SOURCE_HEAD,POLICY_INSTALL as F,policyDigest as hash} from '../ci-approval/native-policy-install.mjs';
import {verifyNativeInstalledProof} from '../ci-approval/native-publisher-entry.mjs';
function fixture(){
 const approvalBytes=fs.readFileSync(new URL('../'+F.approvalPath,import.meta.url));
 const requestBytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',
  requestId:F.requestId,chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',operation:'pc-writer-source-install',
  controlRepository:'ansqhd5774-Choi/zgmini-pc-control',approvalManifestPath:F.approvalPath,
  approvalManifestSha256:F.approvalSha256}));
 const policy={schema:'ZGMINI_CI_NATIVE_DISPATCH_V1',enabled:true,effect:'B_WRITER_SOURCE',
  repositoryVisibility:'public',nativeWriterBExecutionEnabled:true,sourceAttempt:1,
  sourceRunMode:'EVENT_COMPLETION_V1',sourceWorkflowId:416355595,
  sourceWorkflowPath:'.github/workflows/controller-maintenance-source-tests.yml',
  receiverWorkflowPath:'.github/workflows/ci-approved-writer-b-once.yml',
  policyRevision:'a'.repeat(40),nativeWriterBControlSha:'a'.repeat(40),sourceHeadSha:'b'.repeat(40),
  installedControllerSha:'c'.repeat(40),sourceWorkflowBlobSha:'d'.repeat(40),
  receiverWorkflowBlobSha:'e'.repeat(40),nativeWriterBAdapterSha256:'f'.repeat(64),
  businessApprovalSha256:F.approvalSha256,approvedRequestSha256:F.requestSha256};
 const scope=makeIndependentPolicyScope({policy,approvalBytes,requestBytes});
 // Synthetic host observations are fixtures only, never installation evidence.
 const receipt={schema:'ZGMINI_NATIVE_POLICY_INSTALL_RECEIPT_V1',effect:'B_WRITER_SOURCE',
  requestId:F.requestId,status:'POLICY_INSTALLED_VERIFIED',nativePolicySha256:hash(JSON.stringify(policy)),
  actualControllerSha:policy.installedControllerSha,approvalSha256:F.approvalSha256,
  requestSha256:F.requestSha256,controllerChanged:false,writerChanged:false,
  variablesEnabled:false,dispatched:false,hosts:F.hosts.map(host=>({host,status:'SCOPE_INSTALLED_VERIFIED',
   aclVerified:true,independentOperatorVerified:true,reservedClaimAbsent:true,
   policySha256:hash(JSON.stringify(policy)),scopeSha256:hash(scope),aclSha256:'1'.repeat(64),
   observedAt:'2026-11-28T06:00:00Z'}))};
 return {policy,approvalBytes,requestBytes,scope,receipt};
}
test('fixed reserved request and approved manifest produce only the exact scope',()=>{
 const x=fixture();assert.equal(hash(x.requestBytes),F.requestSha256);
 assert.equal(JSON.parse(x.scope).policy.effect,'B_WRITER_SOURCE');
 assert.equal(Object.hasOwn(JSON.parse(x.scope),'installationReceipt'),false);
});
for(const [name,edit] of [
 ['approval drift',x=>x.approvalBytes=Buffer.from('other')],
 ['request drift',x=>x.requestBytes=Buffer.from('{}')],
 ['other effect',x=>x.policy.effect='A_READONLY'],
 ['private policy',x=>x.policy.repositoryVisibility='private'],
 ['past CI run',x=>x.policy.sourceRunId=123],
 ['other workflow',x=>x.policy.sourceWorkflowId=123]
])test('scope rejects '+name,()=>{const x=fixture();edit(x);assert.throws(()=>makeIndependentPolicyScope(x));});
for(const [name,edit] of [
 ['missing isolated host',x=>x.receipt.hosts.pop()],
 ['duplicate host',x=>x.receipt.hosts[1].host='PC'],
 ['unverified ACL',x=>x.receipt.hosts[0].aclVerified=false],
 ['existing claim',x=>x.receipt.hosts[1].reservedClaimAbsent=false],
 ['different installed bytes',x=>x.receipt.hosts[1].scopeSha256='2'.repeat(64)],
 ['controller effect',x=>x.receipt.controllerChanged=true],
 ['dispatch already made',x=>x.receipt.dispatched=true]
])test('receipt rejects '+name,()=>{const x=fixture();edit(x);assert.throws(()=>verifyIndependentPolicyReceipt(x.receipt,x.policy));});
test('publisher verifies genuine-format independent receipt without requiring Controller reinstall',async()=>{
 const x=fixture(),receiptBytes=Buffer.from(JSON.stringify(x.receipt));
 const proof=makeIndependentPolicyProof({...x,receiptBytes,installationRequestId:'native-policy-12345678-1234-4234-8234-123456789abc'});
 const policy=await verifyNativeInstalledProof('B_WRITER_SOURCE',proof,{getJson:async route=>{
  assert.equal(route,'contents/'+proof.installationReceiptPath+'?ref=main');
  return {type:'file',path:proof.installationReceiptPath,encoding:'base64',content:receiptBytes.toString('base64')};
 }});assert.deepEqual(policy,x.policy);
 await assert.rejects(()=>verifyNativeInstalledProof('A_READONLY',proof,{getJson:async()=>{throw Error('must not read')}}));
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',proof,{getJson:async()=>({type:'file',path:proof.installationReceiptPath,encoding:'base64',content:Buffer.from('{}').toString('base64')})}));
});
test('Windows installer refuses non-Apply invocation before reading files or creating state',
 {skip:process.platform!=='win32'},()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'native-policy-denial-'));
 const output=path.join(dir,'never-created.json');
 const script=new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url);
 const result=spawnSync('powershell.exe',['-NoProfile','-File',decodeURIComponent(script.pathname.slice(1)),
  '-ScopeFile',path.join(dir,'absent.json'),'-ScopeSha256','0'.repeat(64),
  '-RunnerSid','S-1-5-21-1-2-3-1001','-OutputFile',output],{encoding:'utf8',windowsHide:true});
 assert.equal(result.status,1);assert.match(result.stdout,/NATIVE_POLICY_INDEPENDENT_APPLY_REQUIRED/);
 assert.equal(fs.existsSync(output),false);fs.rmdirSync(dir);
});

test('transport-only transition preserves original exact business effect and source event',()=>{
 const x=fixture();
 const policy={...x.policy,policyRevision:'2'.repeat(40),nativeWriterBControlSha:'2'.repeat(40),
  nativeWriterBAdapterSha256:'3'.repeat(64),receiverWorkflowBlobSha:'4'.repeat(40),
  nativeWriterBControlMode:'PINNED_CHECKOUT_V1'};
 const next=makeIndependentPolicyScope({...x,policy});
 const v=verifyPolicyTransportTransition(x.scope,next);
 assert.equal(v.beforeScopeSha256,hash(x.scope));
 assert.equal(v.afterScopeSha256,hash(next));
 // A fixture can never become the exact deployed first-scope preimage.
 assert.throws(()=>verifyFirstScopeTransition(x.scope,next),/TRANSITION_PREIMAGE_STOP/);
 for(const edit of [
  p=>{p.sourceHeadSha='5'.repeat(40)},p=>{p.installedControllerSha='6'.repeat(40)},
  p=>{p.sourceWorkflowBlobSha='7'.repeat(40)},p=>{p.extra=true},
  p=>{delete p.nativeWriterBControlMode},p=>{p.nativeWriterBControlSha=p.policyRevision=x.policy.policyRevision}
 ]){
  const p={...policy};edit(p);
  assert.throws(()=>verifyPolicyTransportTransition(x.scope,makeIndependentPolicyScope({...x,policy:p})));
 }
});

test('new pinned policy receipt requires both preserved original host backups',()=>{
 const x=fixture(),policy={...x.policy,nativeWriterBControlMode:'PINNED_CHECKOUT_V1'};
 const receipt={...x.receipt,nativePolicySha256:hash(JSON.stringify(policy)),
  hosts:x.receipt.hosts.map(h=>({...h,policySha256:hash(JSON.stringify(policy))}))};
 assert.throws(()=>verifyIndependentPolicyReceipt(receipt,policy),/TRANSITION_HOST_BACKUP_STOP/);
 const old='df097365ebc641a551f6e0b233ad333662f4ae12b82a2180cfb97637656f5736';
 for(const h of receipt.hosts){h.previousScopeSha256=old;h.backupVerified=true}
 assert.equal(verifyIndependentPolicyReceipt(receipt,policy),receipt);
 receipt.hosts[1].backupVerified=false;
 assert.throws(()=>verifyIndependentPolicyReceipt(receipt,policy),/TRANSITION_HOST_BACKUP_STOP/);
});
test('Windows transition installer keeps elevated gate, exact preimage, protected backup and claims',()=>{
 const s=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url),'utf8');
 const apply=s.indexOf("if(-not $Apply");
 const admin=s.indexOf("NATIVE_POLICY_ADMIN_REQUIRED");
 const preimage=s.indexOf("function Verify-TransitionPreimage");
 const move=s.indexOf("[IO.Directory]::Move($root,$backup)");
 assert.ok(apply>=0&&admin>apply&&preimage>admin&&move>preimage);
 assert.match(s,/NATIVE_POLICY_TRANSITION_SCOPE_CAS_STOP/);
 assert.match(s,/NATIVE_POLICY_RESERVED_PUBLISHER_CLAIM_STOP/);
 assert.match(s,/NATIVE_POLICY_RESERVED_WRITER_CLAIM_STOP/);
 assert.match(s,/\[IO.Directory\]::Move\(\$backup,\$root\)/);
 assert.match(s,/Verify-TransitionPreimage \$backup/);
 assert.doesNotMatch(s,/Remove-Item|Set-ExecutionPolicy|Stop-Process/);
});

test('transition stages observation before the first rename and covers post-swap output errors',()=>{
 const s=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url),'utf8');
 assert.equal((s.match(/^param\(/gm)||[]).length,1);
 assert.equal((s.match(/^Set-StrictMode/gm)||[]).length,1);
 const stage=s.indexOf("Write-Once ([IO.Path]::Combine($staging,'installation-observation.json'))");
 const verify=s.indexOf('Verify-NewScope $staging',stage);
 const intent=s.indexOf('Write-Once $intentPath',verify);
 const move=s.indexOf('[IO.Directory]::Move($root,$backup)',intent);
 const swap=s.indexOf('[IO.Directory]::Move($staging,$root)',move);
 const output=s.indexOf('Write-Once $OutputFile $reportBytes',swap);
 const recovery=s.indexOf('Restore-VerifiedTransitionPreimage',s.indexOf('}catch{',output));
 const helper=s.slice(s.indexOf(' function Restore-VerifiedTransitionPreimage {'),s.indexOf(' # End compensation helpers.'));
 const guard=helper.indexOf('Test-Path -LiteralPath $OutputFile');
 const claim=helper.indexOf('Verify-TransitionClaimAbsent');
 const quarantine=helper.indexOf('[IO.Directory]::Move($root,$failed)');
 const restore=helper.indexOf('[IO.Directory]::Move($backup,$root)');
 assert.ok(stage>=0&&verify>stage&&intent>verify&&move>intent&&swap>move&&output>swap&&recovery>output);
 assert.ok(guard>=0&&claim>guard&&quarantine>claim&&restore>quarantine);
 assert.equal((helper.match(/Test-Path -LiteralPath \$OutputFile/g)||[]).length,2);
 assert.equal((helper.match(/Verify-TransitionClaimAbsent/g)||[]).length,2);
 assert.match(s,/NATIVE_POLICY_TRANSITION_RECOVERY_REQUIRED_STOP/);
 assert.match(s,/NATIVE_POLICY_TRANSITION_RESTORED_STOP/);
});

test('Windows parser and TEMP rollback guard refuse surviving output and claims', {skip:process.platform!=='win32'},t=>{
 const file=new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url);
 const s=fs.readFileSync(file,'utf8');
 const start=s.indexOf(' function Restore-VerifiedTransitionPreimage {');
 const end=s.indexOf(' # End compensation helpers.',start);
 assert.ok(start>=0&&end>start);
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'native-policy-restore-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const literal=v=>v.replace(/'/g,"''");
 const target=literal(decodeURIComponent(file.pathname.slice(1)));
 const code=[
  "$ErrorActionPreference='Stop'",
  "$tokens=$null;$errors=$null",
  "[void][System.Management.Automation.Language.Parser]::ParseFile('"+target+"',[ref]$tokens,[ref]$errors)",
  "if($errors.Count -gt 0){throw 'INSTALLER_PARSE_FAILED'}",
  "$base='"+literal(dir)+"'",
  "$root=Join-Path $base 'active'",
  "$backup=Join-Path $base 'backup'",
  "$failed=Join-Path $base 'failed'",
  "$OutputFile=Join-Path $base 'result.json'",
  "$claim=Join-Path $base 'claim'",
  "function Stop-N([string]$code){throw $code}",
  "function Require-Unactivated {}",
  "function Verify-TransitionClaimAbsent {if(Test-Path -LiteralPath $claim){throw 'CLAIM_EXISTS'}}",
  "function Verify-TransitionPreimage([string]$dir){if([IO.File]::ReadAllText((Join-Path $dir 'scope')) -cne 'OLD'){throw 'OLD_DRIFT'}}",
  "function Verify-NewScope([string]$dir){if([IO.File]::ReadAllText((Join-Path $dir 'scope')) -cne 'NEW'){throw 'NEW_DRIFT'}}",
  s.slice(start,end),
  "[void][IO.Directory]::CreateDirectory($root)",
  "[void][IO.Directory]::CreateDirectory($backup)",
  "[IO.File]::WriteAllText((Join-Path $root 'scope'),'NEW')",
  "[IO.File]::WriteAllText((Join-Path $backup 'scope'),'OLD')",
  "function Check-Unchanged {if([IO.File]::ReadAllText((Join-Path $root 'scope')) -cne 'NEW' -or [IO.File]::ReadAllText((Join-Path $backup 'scope')) -cne 'OLD' -or (Test-Path $failed)){throw 'UNEXPECTED_MOVE'}}",
  "[IO.File]::WriteAllText($OutputFile,'{\"status\":\"SCOPE_INSTALLED_VERIFIED\"}')",
  "try{Restore-VerifiedTransitionPreimage;throw 'ACCEPTED_OUTPUT'}catch{if($_.Exception.Message -cne 'NATIVE_POLICY_TRANSITION_RESULT_EXISTS_STOP'){throw}}",
  "Check-Unchanged",
  "[IO.File]::Delete($OutputFile)",
  "[IO.File]::WriteAllText($claim,'claimed')",
  "try{Restore-VerifiedTransitionPreimage;throw 'ACCEPTED_CLAIM'}catch{if($_.Exception.Message -cne 'CLAIM_EXISTS'){throw}}",
  "Check-Unchanged",
  "[IO.File]::Delete($claim)",
  "Restore-VerifiedTransitionPreimage",
  "if([IO.File]::ReadAllText((Join-Path $root 'scope')) -cne 'OLD' -or [IO.File]::ReadAllText((Join-Path $failed 'scope')) -cne 'NEW' -or (Test-Path $backup)){throw 'RESTORE_FAILED'}",
  "Write-Output 'TEMP_RESTORE_PASS'"
 ].join('\n');
 // The fixture runs only extracted compensation code in a newly created TEMP
 // directory; ACL/claim/byte readers are fixture ports, not live host proof.
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],
  {encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536});
 assert.equal(result.error,undefined);
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 assert.match(result.stdout,/TEMP_RESTORE_PASS/);
});

test('Owner policy lease and interrupted recovery stay within the fixed unactivated scope',()=>{
 const s=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url),'utf8');
 const lease=s.indexOf('$policyLease=[Threading.Mutex]::new');
 const wait=s.indexOf('$policyLease.WaitOne(0)',lease);
 const recover=s.indexOf('if($transition -and $RecoverIntent)',wait);
 const stage=s.indexOf("$staging=$root+'.staging-'",recover);
 const move=s.indexOf('[IO.Directory]::Move($root,$backup)',stage);
 const release=s.indexOf('$policyLease.ReleaseMutex()',move);
 assert.ok(lease>=0&&wait>lease&&recover>wait&&stage>recover&&move>stage&&release>move);
 assert.match(s,/NATIVE_POLICY_OWNER_LEASE_ACL_STOP/);
 assert.match(s,/NATIVE_POLICY_OWNER_LEASE_BUSY_STOP/);
 const recovery=s.slice(recover,stage);
 for(const check of [
  'Exact-Acl $intentPath','intent.requestId','intent.outputFile','intent.beforeScopeSha256',
  'intent.afterScopeSha256','intent.afterObservationSha256','Verify-TransitionClaimAbsent',
  'Restore-VerifiedTransitionPreimage','TRANSITION_OLD_SCOPE_VERIFIED'
 ])assert.ok(recovery.includes(check),check);
 assert.doesNotMatch(recovery,/Write-Once|CreateDirectory|SCOPE_INSTALLED_VERIFIED/);
 assert.match(s,/existingIntents.Count -ne 0/);
 const pack=fs.readFileSync(new URL('../tools/native-writer-b-policy-package.mjs',import.meta.url),'utf8');
 assert.match(pack,/merged.merge_commit_sha===reviewedControlSha/);
 assert.match(pack,/git\('rev-parse','HEAD'\)===controlHead/);
 assert.match(pack,/verifyPinnedDeployment\(preview.proposedPolicy/);
});

test('Windows TEMP recovery reads the durable intent without rerunning transition', {skip:process.platform!=='win32'},t=>{
 const script=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url),'utf8');
 const start=script.indexOf(' if($transition -and $RecoverIntent){');
 const end=script.indexOf('\n if($transition){\n  $existingIntents=',start);
 const helperStart=script.indexOf(' function Restore-VerifiedTransitionPreimage {');
 const helperEnd=script.indexOf(' # End compensation helpers.',helperStart);
 assert.ok(start>=0&&end>start&&helperStart>=0&&helperEnd>helperStart);
 // Win32 TEMP may use a DOS 8.3 short-name alias (RUNNER~1), whereas
 // .NET Path.GetFullPath used by RecoverIntent expands it to the long path.
 // Normalize the fixture to the same verified filesystem location first.
 const base=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'native-policy-intent-')));
 t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
 const literal=v=>v.replace(/'/g,"''");
 for(const state of ['before-rename','after-old-rename','after-new-rename','surviving-output','intent-drift']){
  const dir=path.join(base,state),root=path.join(dir,'active'),old='a'.repeat(64),next='b'.repeat(64);
  const stage=root+'.staging-12345678-1234-4234-8234-123456789abc';
  const backup=root+'.backup-'+old,failed=stage+'.failed',intent=stage+'.intent.json';
  const output=path.join(dir,'result.json');
  fs.mkdirSync(dir);
  const put=(p,bytes)=>{fs.mkdirSync(p);fs.writeFileSync(path.join(p,'scope'),bytes)};
  if(state==='before-rename'||state==='intent-drift'){put(root,'OLD');put(stage,'NEW')}
  else if(state==='after-old-rename'){put(backup,'OLD');put(stage,'NEW')}
  else{put(root,'NEW');put(backup,'OLD')}
  if(state==='surviving-output')fs.writeFileSync(output,'success');
  fs.writeFileSync(intent,JSON.stringify({schema:'ZGMINI_NATIVE_POLICY_TRANSITION_INTENT_V1',
   host:'fixture',requestId:'fixture-request',root,backup,staging:stage,failed,
   outputFile:state==='intent-drift'?output+'.other':output,beforeScopeSha256:old,
   afterScopeSha256:next,afterObservationSha256:'c'.repeat(64)}));
  const code=[
   "$ErrorActionPreference='Stop'",
   "$transition=$true;$hostName='fixture';$request=@{requestId='fixture-request'}",
   "$root='"+literal(root)+"'",
   "$OutputFile='"+literal(output)+"'",
   "$RecoverIntent='"+literal(intent)+"'",
   "$TransitionFromScopeSha256='"+old+"';$ScopeSha256='"+next+"'",
   "function Stop-N([string]$code){throw $code}",
   "function Exact-Acl {return 'fixture'}",
   "function New-PolicyFileAcl {return 'fixture'}",
   "function Require-Unactivated {}",
   "function Verify-TransitionClaimAbsent {}",
   "function Verify-TransitionPreimage([string]$dir){if([IO.File]::ReadAllText((Join-Path $dir 'scope')) -cne 'OLD'){throw 'OLD_DRIFT'}}",
   "function Verify-NewScope([string]$dir){if([IO.File]::ReadAllText((Join-Path $dir 'scope')) -cne 'NEW'){throw 'NEW_DRIFT'}}",
   script.slice(helperStart,helperEnd),
   script.slice(start,end)
  ].join('\n');
  const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],
   {encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536});
  assert.equal(result.error,undefined);
  if(['surviving-output','intent-drift'].includes(state)){
   assert.notEqual(result.status,0,state);
   assert.match(result.stderr+result.stdout,state==='surviving-output'?/RESULT_EXISTS_STOP/:/INTENT_DRIFT_STOP/);
   assert.equal(fs.readFileSync(path.join(root,'scope'),'utf8'),state==='surviving-output'?'NEW':'OLD');
   assert.equal(fs.existsSync(backup),state==='surviving-output');
  }else{
   assert.equal(result.status,0,result.stderr+result.stdout);
   assert.match(result.stdout,/TRANSITION_OLD_SCOPE_VERIFIED/);
   assert.equal(fs.readFileSync(path.join(root,'scope'),'utf8'),'OLD');
   assert.equal(fs.existsSync(backup),false);
   assert.equal(fs.readFileSync(path.join(state==='after-new-rename'?failed:stage,'scope'),'utf8'),'NEW');
  }
  assert.equal(fs.existsSync(intent),true);
 }
});
test('Windows elevated synthetic Owner mutex denies concurrent acquisition', {skip:process.platform!=='win32'},t=>{
 const script=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_POLICY_INSTALL_ONCE.ps1',import.meta.url),'utf8');
 const start=script.indexOf('function New-OwnerPolicyMutexSecurity {');
 const end=script.indexOf('function Require-Unactivated {',start);
 assert.ok(start>=0&&end>start);
 const name='Global\\ZGMINI-NativeWriterB-4135-Test-'+process.pid+'-'+Date.now();
 const child="$m=[Threading.Mutex]::OpenExisting('"+name+"');try{if($m.WaitOne(0)){$m.ReleaseMutex();exit 9};exit 0}finally{$m.Dispose()}";
 const code=[
  "$ErrorActionPreference='Stop'",
  "$principal=[Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())",
  "if(-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){exit 77}",
  script.slice(start,end),
  "$security=New-OwnerPolicyMutexSecurity;$created=$false",
  "$mutex=[Threading.Mutex]::new($false,'"+name+"',[ref]$created,$security)",
  "try{",
  "if(-not $created){throw 'FIXTURE_COLLISION'}",
  "if($mutex.GetAccessControl().GetSecurityDescriptorSddlForm('Access,Owner') -cne $security.GetSecurityDescriptorSddlForm('Access,Owner')){throw 'ACL_MISMATCH'}",
  "if(-not $mutex.WaitOne(0)){throw 'FIXTURE_LEASE_FAILED'}",
  "try{& powershell.exe -NoProfile -NonInteractive -EncodedCommand '"+Buffer.from(child,'utf16le').toString('base64')+"'",
  "if($LASTEXITCODE -ne 0){throw 'CONCURRENT_LEASE_ACQUIRED'}}finally{$mutex.ReleaseMutex()}",
  "Write-Output 'MUTEX_ACL_CONTENTION_PASS'",
  "}finally{$mutex.Dispose()}"
 ].join('\n');
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',code],
  {encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:65536});
 assert.equal(result.error,undefined);
 if(result.status===77){t.skip('independent elevated Owner fixture required');return;}
 assert.equal(result.status,0,result.stderr+result.stdout);
 assert.match(result.stdout,/MUTEX_ACL_CONTENTION_PASS/);
});


function activatedSuccessorFixture(){
 const x=fixture();
 x.policy.nativeWriterBControlMode='PINNED_CHECKOUT_V1';
 x.policy.sourceHeadSha=FIRST_SOURCE_HEAD;
 const oldScopeBytes=makeIndependentPolicyScope(x);
 const oldProof={schema:'ZGMINI_CI_NATIVE_POLICY_INSTALLED_PROOF_V1',
  effect:'B_WRITER_SOURCE',policy:x.policy,
  nativePolicySha256:hash(JSON.stringify(x.policy)),
  installationReceiptPath:'results/native-policy-656f5fa9-5ba0-4b52-b70c-fc0c6e3576ab.json',
  installationReceiptSha256:'1'.repeat(64),
  actualControllerSha:x.policy.installedControllerSha};
 const original=JSON.parse(x.requestBytes);
 const nextRequest={...original,requestId:'11111111-1111-4111-8111-111111111111'};
 const requestBytes=Buffer.from(JSON.stringify(nextRequest));
 const nextPolicy={...x.policy,sourceHeadSha:'8'.repeat(40),
  sourceWorkflowBlobSha:'9'.repeat(40),
  policyRevision:'2'.repeat(40),nativeWriterBControlSha:'2'.repeat(40),
  nativeWriterBAdapterSha256:'3'.repeat(64),
  approvedRequestSha256:hash(requestBytes)};
 const newScopeBytes=Buffer.from(JSON.stringify({
  schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy:nextPolicy,
  approvalBytesBase64:x.approvalBytes.toString('base64'),
  requestBytesBase64:requestBytes.toString('base64')})+'\n');
 const previousEffectKey=hash(JSON.stringify([
  'B_WRITER_SOURCE',x.policy.businessApprovalSha256,x.policy.approvedRequestSha256]));
 const priorDispatch={schema:'ZGMINI_CI_NATIVE_DISPATCH_RECEIPT_V1',
  phase:'DISPATCH_ACCEPTED_NOT_EXECUTED',effect:'B_WRITER_SOURCE',
  effectKey:previousEffectKey,downstreamRunId:46153936719,
  inputs:{effect_key:previousEffectKey,
   approval_sha256:x.policy.businessApprovalSha256,
   request_sha256:x.policy.approvedRequestSha256,
   source_run_id:'46153862987',source_attempt:'1'}};
 const receiverRun={id:46153936719,status:'completed',
  conclusion:'failure',run_attempt:1,event:'workflow_dispatch'};
 const receiverJobs=[{name:'verify-native-receiver',conclusion:'failure',steps:[
  {name:'Independently verify CI receiver scope without PC execution',conclusion:'success'},
  {name:'Verify installed native Writer B grant and emit exact approved candidate',conclusion:'failure'},
  {name:'Checkout only the independently approved Writer B candidate SHA',conclusion:'skipped'},
  {name:'Execute existing Writer B CAS lease and rollback transaction once',conclusion:'skipped'}
 ]}];
 return {oldScopeBytes,newScopeBytes,oldProof,priorDispatch,receiverRun,receiverJobs};
}
test('#4135 activated successor preview never grants execution or reuses first claim',()=>{
 const fixture=activatedSuccessorFixture();
 const r=reviewActivatedWriter4135Successor(fixture);
 assert.equal(r.state,'SUCCESSOR_REVIEW_ONLY');
 assert.equal(r.canInstall,false);
 assert.equal(r.canDispatch,false);
 assert.equal(r.requiresIndependentOwnerHostCAS,true);
 assert.equal(r.requiresNewIndependentProof,true);
 assert.notEqual(r.previousEffectKey,r.newEffectKey);
 assert.equal(r.newRequestId,'11111111-1111-4111-8111-111111111111');
});
test('#4135 activated successor review rejects a replayed or altered request',()=>{
 for(const mutate of [
  f=>{const v=JSON.parse(f.newScopeBytes);
   const old=JSON.parse(f.oldScopeBytes);
   v.requestBytesBase64=old.requestBytesBase64;
   v.policy.approvedRequestSha256=old.policy.approvedRequestSha256;
   f.newScopeBytes=Buffer.from(JSON.stringify(v)+'\n');},
  f=>{const v=JSON.parse(f.newScopeBytes);
   const b=JSON.parse(Buffer.from(v.requestBytesBase64,'base64'));
   b.approvalManifestSha256='a'.repeat(64);
   const raw=Buffer.from(JSON.stringify(b));
   v.requestBytesBase64=raw.toString('base64');v.policy.approvedRequestSha256=hash(raw);
   f.newScopeBytes=Buffer.from(JSON.stringify(v)+'\n');},
  f=>{const v=JSON.parse(f.newScopeBytes);
   v.policy.installedControllerSha='7'.repeat(40);
   f.newScopeBytes=Buffer.from(JSON.stringify(v)+'\n');},
  f=>{const v=JSON.parse(f.newScopeBytes);
   v.policy.effect='A_READONLY';
   f.newScopeBytes=Buffer.from(JSON.stringify(v)+'\n');},
  f=>{const v=JSON.parse(f.newScopeBytes);
   v.approvalBytesBase64=Buffer.from('unauthorized new approval').toString('base64');
   f.newScopeBytes=Buffer.from(JSON.stringify(v)+'\n');},
 ]){
  const x=activatedSuccessorFixture();mutate(x);
  assert.throws(()=>reviewActivatedWriter4135Successor(x),/NATIVE_POLICY_SUCCESSOR_.*_STOP/);
 }
});
test('#4135 activated successor review rejects any uncertain first receiver outcome',()=>{
 for(const mutate of [
  x=>x.oldProof.nativePolicySha256='0'.repeat(64),
  x=>x.priorDispatch.phase='DISPATCH_OUTCOME_UNKNOWN',
  x=>x.priorDispatch.downstreamRunId=12345,
  x=>x.receiverRun.conclusion='success',
  x=>x.receiverJobs[0].steps[2].conclusion='success',
  x=>x.receiverJobs[0].steps[3].conclusion='success',
  x=>x.receiverJobs[0].steps.pop(),
  x=>x.receiverJobs[0].steps[1].conclusion='skipped'
 ]){
  const x=activatedSuccessorFixture();mutate(x);
  assert.throws(()=>reviewActivatedWriter4135Successor(x),/NATIVE_POLICY_SUCCESSOR_.*_STOP/);
 }
});


function successorProofFixture(){
 const prevBytes=execFileSync('git',['show','HEAD:'+PREV.receiptPath],{
  cwd:process.cwd(),windowsHide:true,maxBuffer:200000});
 assert.equal(hash(prevBytes),PREV.receiptSha256);
 const prior=JSON.parse(prevBytes),first=fixture();
 const requestBytes=Buffer.from(JSON.stringify({...JSON.parse(first.requestBytes),requestId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'}));
 const policy={...first.policy,nativeWriterBControlMode:'PINNED_CHECKOUT_V1',
  sourceHeadSha:'8'.repeat(40),sourceWorkflowBlobSha:'9'.repeat(40),
  policyRevision:'2'.repeat(40),nativeWriterBControlSha:'2'.repeat(40),
  nativeWriterBAdapterSha256:'3'.repeat(64),
  approvedRequestSha256:hash(requestBytes),
  installedControllerSha:prior.actualControllerSha};
 const installationRequestId='native-policy-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 const receipt={schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1',
  effect:'B_WRITER_SOURCE',status:'POLICY_INSTALLED_VERIFIED',
  installationRequestId,successorRequestId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  nativePolicySha256:hash(JSON.stringify(policy)),
  actualControllerSha:policy.installedControllerSha,
  approvalSha256:F.approvalSha256,requestSha256:policy.approvedRequestSha256,
  previousScopeSha256:PREV.scopeSha256,previousPolicySha256:PREV.policySha256,
  previousProofSha256:PREV.proofSha256,previousReceiptPath:PREV.receiptPath,
  previousReceiptSha256:PREV.receiptSha256,previousEffectKey:PREV.effectKey,
  failedReceiverRunId:PREV.failedReceiverRunId,failedInstallEffect:'NOT_STARTED',
  originalDispatchPreserved:true,originalWriterClaimPreserved:true,
  controllerChanged:false,writerChanged:false,variablesChanged:false,dispatched:false,
  hosts:F.hosts.map(host=>({host,status:'SUCCESSOR_SCOPE_INSTALLED_VERIFIED',
   scopeSha256:'e'.repeat(64),aclSha256:'f'.repeat(64),
   previousScopeSha256:PREV.scopeSha256,previousProofSha256:PREV.proofSha256,
   policySha256:hash(JSON.stringify(policy)),
   aclVerified:true,independentOperatorVerified:true,
   originalClaimPreserved:true,successorClaimAbsent:true,backupVerified:true,
   observedAt:'2026-11-28T12:00:00Z'}))};
 const receiptBytes=Buffer.from(JSON.stringify(receipt));
 const proof=makeActivated4135SuccessorProof({policy,receipt,receiptBytes,
  priorReceiptBytes:prevBytes,requestBytes,installationRequestId});
 const nextFile={type:'file',path:proof.installationReceiptPath,
  encoding:'base64',content:receiptBytes.toString('base64')};
 const oldFile={type:'file',path:PREV.receiptPath,
  encoding:'base64',content:prevBytes.toString('base64')};
 const getJson=async route=>{
  if(route==='contents/'+proof.installationReceiptPath+'?ref=main')return nextFile;
  if(route==='contents/'+PREV.receiptPath+'?ref=main')return oldFile;
  throw Error('unapproved route');
 };
 return {policy,receipt,receiptBytes,prevBytes,proof,getJson,requestBytes};
}
test('#4135 successor verifies exact prior receipt and future Owner proof',async()=>{
 const x=successorProofFixture();
 assert.equal(x.proof.schema,'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1');
 assert.equal(verifyActivated4135SuccessorReceipt(x.receipt,x.policy,{
  priorReceiptBytes:x.prevBytes,requestBytes:x.requestBytes}),x.receipt);
 assert.deepEqual(await verifyNativeInstalledProof('B_WRITER_SOURCE',x.proof,{getJson:x.getJson,requestBytes:x.requestBytes}),x.policy);
});
test('#4135 successor receipt refuses request replay and protection drift',()=>{
 const changes=[
  x=>{x.receipt.successorRequestId=F.requestId},
  x=>{x.receipt.successorRequestId='d1e33802-9e86-4b4b-ae20-6cfdb0c2c2b8'},
  x=>{x.receipt.successorRequestId='cccccccc-cccc-4ccc-8ccc-cccccccccccc'},
  x=>{x.requestBytes=Buffer.from('{}')},
  x=>{x.receipt.requestSha256=F.requestSha256},
  x=>{x.receipt.previousReceiptSha256='0'.repeat(64)},
  x=>{x.receipt.originalDispatchPreserved=false},
  x=>{x.receipt.originalWriterClaimPreserved=false},
  x=>{x.receipt.failedInstallEffect='UNVERIFIED'},
  x=>{x.receipt.failedReceiverRunId=12345},
  x=>{x.receipt.hosts[0].backupVerified=false},
  x=>{x.receipt.hosts[1].originalClaimPreserved=false},
  x=>{x.receipt.hosts[1].successorClaimAbsent=false},
  x=>{x.receipt.hosts[0].scopeSha256='c'.repeat(64)},
  x=>{x.receipt.hosts[0].host='DESKTOP-N62L0NG'},
  x=>{x.policy.businessApprovalSha256='0'.repeat(64)},
  x=>{x.policy.installedControllerSha='0'.repeat(40)},
  x=>{x.policy.nativeWriterBExecutionEnabled=false},
  x=>{x.policy.sourceHeadSha=FIRST_SOURCE_HEAD}
 ];
 for(const mutate of changes){
  const x=successorProofFixture();mutate(x);
  assert.throws(()=>verifyActivated4135SuccessorReceipt(x.receipt,x.policy,{
   priorReceiptBytes:x.prevBytes,requestBytes:x.requestBytes}),/NATIVE_POLICY_SUCCESSOR_.*_STOP/);
 }
});
test('#4135 successor publisher denies forged proof or remote prior bytes',async()=>{
 const x=successorProofFixture();
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',
  {...x.proof,successorRequestId:F.requestId},{getJson:x.getJson,requestBytes:x.requestBytes}));
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',
  {...x.proof,previousEffectKey:'0'.repeat(64)},{getJson:x.getJson,requestBytes:x.requestBytes}));
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',
  x.proof,{requestBytes:x.requestBytes,getJson:async route=>{
   if(route==='contents/'+PREV.receiptPath+'?ref=main')throw Error('unavailable');
   return x.getJson(route);
  }}));
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',
  x.proof,{requestBytes:x.requestBytes,getJson:async route=>{
   if(route==='contents/'+PREV.receiptPath+'?ref=main')
    return {type:'file',path:PREV.receiptPath,encoding:'base64',
     content:Buffer.from('{}').toString('base64')};
   return x.getJson(route);
  }}));
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',
  x.proof,{requestBytes:x.requestBytes,getJson:async route=>{
   if(route==='contents/'+x.proof.installationReceiptPath+'?ref=main')
    return {type:'file',path:x.proof.installationReceiptPath,encoding:'base64',
     content:Buffer.from('{}').toString('base64')};
   return x.getJson(route);
  }}));
});

test('#4135 successor proof cannot accept missing actual request bytes',async()=>{
 const x=successorProofFixture();
 await assert.rejects(()=>verifyNativeInstalledProof('B_WRITER_SOURCE',x.proof,{getJson:x.getJson}),/NATIVE_POLICY_SUCCESSOR_REQUEST_BYTES_STOP/);
});
