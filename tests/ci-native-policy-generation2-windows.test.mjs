import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync,spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {POLICY_INSTALL as F} from '../ci-approval/native-policy-install.mjs';

// Native filesystem/ACL transactions in disposable TEMP only. Owner, GitHub and
// host identities are synthetic; these results are NOT operating installation proof.
const win=process.platform==='win32';
const src=fs.readFileSync(new URL('../tools/operator-packets/NATIVE_WRITER_B_SUCCESSOR_POLICY_SWAP_V3.ps1',import.meta.url),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const psq=s=>"'"+s.replaceAll("'","''")+"'";
const env={...process.env,PSModulePath:'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\Modules'};
const ps=(args)=>spawnSync('powershell.exe',['-NoProfile',...args],{encoding:'utf8',windowsHide:true,env,timeout:20000});
const sid=win?ps(['-Command','[Security.Principal.WindowsIdentity]::GetCurrent().User.Value']).stdout.trim():'';
const runner='S-1-5-21-1-2-3-1001';
const fresh='11111111-1111-4111-8111-111111111111';
function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'native-successor-test-'));
 const base=path.join(dir,'operating'),root=path.join(base,'ci-native');
 const approval=fs.readFileSync(new URL('../'+F.approvalPath,import.meta.url));
 const request={schema:'ZGMINI_PC_WRITER_SOURCE_B_REQUEST_V1',requestId:'310c8035-7cbb-4158-afde-f759a95c852b',
  chatId:'a67cd0f6-508a-4a73-87e3-88174bd8e52e',operation:'pc-writer-source-install',
  controlRepository:'ansqhd5774-Choi/zgmini-pc-control',approvalManifestPath:F.approvalPath,approvalManifestSha256:F.approvalSha256};
 const policy={nativeWriterBControlMode:'PINNED_CHECKOUT_V1',effect:'B_WRITER_SOURCE',enabled:true,nativeWriterBExecutionEnabled:true,
  businessApprovalSha256:F.approvalSha256,approvedRequestSha256:hash(JSON.stringify(request)),policyRevision:'a'.repeat(40),nativeWriterBControlSha:'a'.repeat(40),\n  sourceWorkflowId:416355595,sourceWorkflowPath:'.github/workflows/controller-maintenance-source-tests.yml',sourceHeadSha:'d'.repeat(40),sourceWorkflowBlobSha:'e'.repeat(40)};
 const scope=(p,r)=>JSON.stringify({schema:'ZGMINI_CI_NATIVE_READONLY_SCOPE_V1',policy:p,approvalBytesBase64:approval.toString('base64'),requestBytesBase64:Buffer.from(JSON.stringify(r)).toString('base64')})+'\n';
 const oldScope=scope(policy,request),oldPolicy=hash(JSON.stringify(policy));
 const receipt={schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V1',successorRequestId:'310c8035-7cbb-4158-afde-f759a95c852b',nativePolicySha256:oldPolicy,requestSha256:'fce8e1a74e219d7ea3cb1bd19f670ac173bd9a418d491f1944cf30c4a752390d',status:'POLICY_INSTALLED_VERIFIED',hosts:['PC','DESKTOP-N62L0NG'].map(host=>({host,status:'SUCCESSOR_SCOPE_INSTALLED_VERIFIED',scopeSha256:hash(oldScope),policySha256:oldPolicy,aclVerified:true,backupVerified:true,independentOperatorVerified:true}))};
 const receiptBytes=JSON.stringify(receipt);
 const oldProof=JSON.stringify({schema:'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V1',nativePolicySha256:oldPolicy,installationReceiptSha256:hash(receiptBytes),installationReceiptPath:'results/native-policy-99ff7015-ad04-470e-8b6d-36ea1adf850f.json'});
 const nextRequest={...request,requestId:fresh},nextPolicy={...policy,approvedRequestSha256:hash(JSON.stringify(nextRequest)),policyRevision:'b'.repeat(40),nativeWriterBControlSha:'b'.repeat(40),\n  sourceWorkflowId:434557874,sourceWorkflowPath:'.github/workflows/native-writer-b-source-review.yml',\n  sourceHeadSha:'f0018b283c6143dadc97c1fbfa305360bb172170',sourceWorkflowBlobSha:'340a67a9a28d1e08b93f38d1ba2cd86eee63aed1'};
 const nextScope=scope(nextPolicy,nextRequest),nextSha=hash(nextScope);
 for(const [name,bytes] of Object.entries({'old-scope.json':oldScope,'old-proof.json':oldProof,'prior.json':receiptBytes,'next.json':nextScope,'old-observation.json':JSON.stringify({host:'PC',scopeSha256:hash(oldScope),policySha256:oldPolicy,aclVerified:true})}))fs.writeFileSync(path.join(dir,name),bytes);
 let native=src.replaceAll('S-1-5-32-544',sid)
  .replaceAll('E:\\ZGmini\\data\\pc-writer',base)
  .replaceAll('C:\\ProgramData\\ZGMINI-CI',path.join(dir,'isolated'))
  .replaceAll('Global\\ZGMINI-NativeWriterB-4135-SuccessorOwner','Local\\ZGMINI-Test-'+path.basename(dir));
 for(const [key,value] of Object.entries({OldScope:hash(oldScope),OldPolicy:oldPolicy,OldProof:hash(oldProof),OldReceipt:hash(receiptBytes)}))native=native.replace(new RegExp("\\$"+key+"='[a-f0-9]{64}'"),'$'+key+"='"+value+"'");
 const marker="try{\n if($Mode -eq 'InstallProof'";
 assert.ok(native.includes(marker));
 const mocks=`function Owner-Host {return 'PC'}\nfunction Check-RunnerIdentity([string]$hn){}\nfunction Remote-Json([string]$p){return ,([IO.File]::ReadAllBytes(${psq(path.join(dir,'prior.json'))}))}\n`;
 native=native.replace(marker,mocks+marker);
 fs.writeFileSync(path.join(dir,'test-only.ps1'),native);
 const definitions=native.slice(0,native.indexOf(mocks));
 const init=`\n[void][IO.Directory]::CreateDirectory(${psq(base)})\n[void][IO.Directory]::CreateDirectory(${psq(path.join(base,'writer-b-install-once'))})\n[void][IO.Directory]::CreateDirectory(${psq(root)},(Dir-Acl 'ReadAndExecute'))\n`+
  [['old-scope.json','ci-native-writer-b-approved.json'],['old-proof.json','ci-native-writer-b-installed-proof.json'],['old-observation.json','installation-observation.json']].map(([a,b])=>`Write-Once ${psq(path.join(root,b))} ([IO.File]::ReadAllBytes(${psq(path.join(dir,a))}))`).join('\n');
 fs.writeFileSync(path.join(dir,'init.ps1'),definitions+init);
 const args=['-Mode','Swap','-NewScopeSha256',nextSha,'-RunnerSid',runner,'-ScopeFile',path.join(dir,'next.json'),'-OutputFile',path.join(dir,'init-result.json')];
 const setup=ps(['-File',path.join(dir,'init.ps1'),...args]);assert.equal(setup.status,0,setup.stderr);
 const run=(mode='Swap',script='test-only.ps1')=>ps(['-File',path.join(dir,script),...args.map(x=>x==='Swap'?mode:x===path.join(dir,'init-result.json')?path.join(dir,mode+'.json'):x),'-Apply']);
 return {dir,root,base,native,definitions,run,args,oldScope,oldProof,nextScope,nextSha,backup:root+'.successor-backup-'+hash(oldScope)};
}
test('isolated claim uses the publisher effect digest, rejects an invented UUID path',{skip:!win},()=>{
 const x=fixture(),scope=JSON.parse(x.nextScope);
 const key=hash(JSON.stringify(['B_WRITER_SOURCE',scope.policy.businessApprovalSha256,scope.policy.approvedRequestSha256]));
 const expected=path.join(x.dir,'isolated','NativeWriterBReceipts','native-'+key+'.json');
 const body=`\n$s=Get-Content -LiteralPath ${psq(path.join(x.dir,'next.json'))} -Raw|ConvertFrom-Json\nResolve-SuccessorClaim 'DESKTOP-N62L0NG' $s ''\ntry{Resolve-SuccessorClaim 'DESKTOP-N62L0NG' $s ${psq(path.join(x.dir,fresh+'.json'))};exit 9}catch{Write-Output $_.Exception.Message}`;
 fs.writeFileSync(path.join(x.dir,'claim.ps1'),x.definitions+body);
 const r=ps(['-File',path.join(x.dir,'claim.ps1'),...x.args]);assert.equal(r.status,0,r.stderr);
 assert.ok(r.stdout.includes(expected));assert.match(r.stdout,/ROLLBACK_CLAIM_PATH_STOP/);
});
test('InstallProof refuses missing proof inputs before host effects',{skip:!win},()=>{
 const x=fixture(),r=x.run('InstallProof');assert.equal(r.status,1);assert.match(r.stdout,/PROOF_INPUT_REQUIRED_STOP/);assert.equal(fs.existsSync(x.backup),false);
});
test('Windows 5.1 parses successor installer and mode-specific proof is absent for Swap',{skip:!win},()=>{
 const x=fixture(),r=x.run();assert.equal(r.status,0,r.stdout+r.stderr);
 assert.equal(fs.readFileSync(path.join(x.root,'ci-native-writer-b-approved.json'),'utf8'),x.nextScope);
 assert.equal(fs.readFileSync(path.join(x.backup,'ci-native-writer-b-approved.json'),'utf8'),x.oldScope);
 const report=JSON.parse(fs.readFileSync(path.join(x.dir,'Swap.json')));
 assert.match(report.aclSha256,/^[a-f0-9]{64}$/);assert.equal(report.backupVerified,true);
 assert.equal(fs.existsSync(path.join(x.root,'ci-native-writer-b-installed-proof.json')),false);
});
test('native CAS mismatch leaves old directory and no backup',{skip:!win},()=>{
 const x=fixture();fs.appendFileSync(path.join(x.root,'ci-native-writer-b-approved.json'),' ');
 const r=x.run();assert.equal(r.status,1);assert.match(r.stdout,/OLD_CAS_STOP/);assert.equal(fs.existsSync(x.backup),false);
});

test('previous generation intent remains preserved and does not block the new generation',{skip:!win},()=>{
 const x=fixture(),p=x.root+'.successor-intent.json';fs.writeFileSync(p,'historical intent');
 assert.equal(x.run().status,0);assert.equal(fs.readFileSync(p,'utf8'),'historical intent');
});

test('native transition rejects widened policy even if supplied package hash matches',{skip:!win},()=>{
 const x=fixture(),s=JSON.parse(x.nextScope);s.policy.unapprovedAuthority=true;
 const bytes=JSON.stringify(s)+'\n';fs.writeFileSync(path.join(x.dir,'next.json'),bytes);
 const args=x.args.map(v=>v===x.nextSha?hash(bytes):v);
 const r=ps(['-File',path.join(x.dir,'test-only.ps1'),...args,'-Apply']);
 assert.equal(r.status,1);assert.match(r.stdout,/POLICY_DRIFT_STOP/);assert.equal(fs.existsSync(x.backup),false);
});

test('native proof installs only after both generation2 host reports and preserves backup',{skip:!win},()=>{
 const x=fixture();assert.equal(x.run().status,0);
 const scope=JSON.parse(x.nextScope),policySha=hash(JSON.stringify(scope.policy)),oldScopeSha=hash(x.oldScope),oldProofSha=hash(x.oldProof);
 const oldReceipt=fs.readFileSync(path.join(x.dir,'prior.json'));
 const receiptPath='results/native-policy-22222222-2222-4222-8222-222222222222.json';
 const receipt={schema:'ZGMINI_NATIVE_POLICY_SUCCESSOR_RECEIPT_V2',status:'POLICY_INSTALLED_VERIFIED',
  nativePolicySha256:policySha,installationRequestId:'native-policy-22222222-2222-4222-8222-222222222222',
  successorRequestId:fresh,previousReceiptSha256:hash(oldReceipt),previousScopeSha256:oldScopeSha,previousProofSha256:oldProofSha,
  hosts:['PC','DESKTOP-N62L0NG'].map(host=>({host,scopeSha256:x.nextSha,policySha256:policySha,
   status:'SUCCESSOR_SCOPE_INSTALLED_VERIFIED',previousScopeSha256:oldScopeSha,previousProofSha256:oldProofSha,
   aclVerified:true,independentOperatorVerified:true,originalClaimPreserved:true,successorClaimAbsent:true,backupVerified:true}))};
 const receiptBytes=JSON.stringify(receipt);
 fs.writeFileSync(path.join(x.dir,'new-receipt.json'),receiptBytes);
 const proof={schema:'ZGMINI_CI_NATIVE_POLICY_SUCCESSOR_PROOF_V2',policy:scope.policy,nativePolicySha256:policySha,
  previousReceiptSha256:hash(oldReceipt),previousEffectKey:'897b1d234def5a06a57fc36fe1c07f66e1cafa97bd5097defdb2e8608a8e0c65',
  installationReceiptPath:receiptPath,installationReceiptSha256:hash(receiptBytes),
  installationRequestId:receipt.installationRequestId,successorRequestId:fresh};
 const proofBytes=JSON.stringify(proof)+'\n';fs.writeFileSync(path.join(x.dir,'proof.json'),proofBytes);
 const marker="try{\n if($Mode -eq 'InstallProof'";
 const mock=`function Remote-Json([string]$p){if($p -ceq '${receiptPath}'){return ,([IO.File]::ReadAllBytes(${psq(path.join(x.dir,'new-receipt.json'))}))};return ,([IO.File]::ReadAllBytes(${psq(path.join(x.dir,'prior.json'))}))}\n`;
 fs.writeFileSync(path.join(x.dir,'proof-test.ps1'),x.native.replace(marker,mock+marker));
 const r=ps(['-File',path.join(x.dir,'proof-test.ps1'),...x.args.map(v=>v==='Swap'?'InstallProof':v),
  '-ProofFile',path.join(x.dir,'proof.json'),'-NewProofSha256',hash(proofBytes),'-Apply']);
 assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/SCOPE_AND_PROOF_VERIFIED/);
 assert.equal(fs.readFileSync(path.join(x.root,'ci-native-writer-b-installed-proof.json'),'utf8'),proofBytes);
 assert.equal(fs.readFileSync(path.join(x.backup,'ci-native-writer-b-installed-proof.json'),'utf8'),x.oldProof);
});

for(const [name,edit] of [
 ['wrong Source Workflow ID',p=>{p.sourceWorkflowId=416355595}],
 ['wrong Source Workflow path',p=>{p.sourceWorkflowPath='.github/workflows/controller-maintenance-source-tests.yml'}]
])test('Windows transition rejects '+name,{skip:!win},()=>{
 const x=fixture(),scope=JSON.parse(x.nextScope);edit(scope.policy);
 const bytes=JSON.stringify(scope)+'\\n';fs.writeFileSync(path.join(x.dir,'next.json'),bytes);
 const args=x.args.map(v=>v===x.nextSha?hash(bytes):v);
 const r=ps(['-File',path.join(x.dir,'test-only.ps1'),...args,'-Apply']);
 assert.equal(r.status,1);assert.match(r.stdout,/NEW_EFFECT_STOP/);assert.equal(fs.existsSync(x.backup),false);
});

test('native ACL mismatch stops before backup',{skip:!win},()=>{
 const x=fixture();const r=ps(['-Command',`$a=[IO.Directory]::GetAccessControl(${psq(x.root)},[Security.AccessControl.AccessControlSections]::Access);$a.SetAccessRuleProtection($false,$true);[IO.Directory]::SetAccessControl(${psq(x.root)},$a)`]);assert.equal(r.status,0,r.stderr);
 assert.match(x.run().stdout,/ACL_STOP/);assert.equal(fs.existsSync(x.backup),false);
});
test('actual Writer claim namespace blocks a duplicate',{skip:!win},()=>{
 const x=fixture();fs.mkdirSync(path.join(x.base,'writer-b-install-once',fresh));
 assert.match(x.run().stdout,/CLAIM_STATE_STOP/);assert.equal(fs.existsSync(x.backup),false);
});
test('post-rename exception restores exact original files',{skip:!win},()=>{
 const x=fixture();fs.writeFileSync(path.join(x.dir,'fault.ps1'),x.native.replace('[IO.Directory]::Move($stage,$root);Check-NewRoot',"[IO.Directory]::Move($stage,$root);throw 'INJECTED_IO_FAILURE';Check-NewRoot"));
 const r=x.run('Swap','fault.ps1');assert.equal(r.status,1);assert.match(r.stdout,/RESTORED_STOP/);
 assert.equal(fs.readFileSync(path.join(x.root,'ci-native-writer-b-approved.json'),'utf8'),x.oldScope);
 assert.equal(fs.readFileSync(path.join(x.root,'ci-native-writer-b-installed-proof.json'),'utf8'),x.oldProof);
});
test('terminated native child resumes recovery from intent and backup',{skip:!win,timeout:30000},async()=>{
 const x=fixture(),signal=path.join(x.dir,'paused');
 fs.writeFileSync(path.join(x.dir,'pause.ps1'),x.native.replace('[IO.Directory]::Move($root,$backup)',`[IO.Directory]::Move($root,$backup)\n [IO.File]::WriteAllText(${psq(signal)},'paused');Start-Sleep -Seconds 60`));
 const child=spawn('powershell.exe',['-NoProfile','-File',path.join(x.dir,'pause.ps1'),...x.args,'-Apply'],{env,windowsHide:true,stdio:'ignore'});
 try{const until=Date.now()+15000;while(!fs.existsSync(signal)&&Date.now()<until)await new Promise(r=>setTimeout(r,100));assert.ok(fs.existsSync(signal),'child did not reach rename');
  const concurrent=x.run();assert.equal(concurrent.status,1);assert.match(concurrent.stdout,/BUSY_STOP/);
 }
 finally{await new Promise(resolve=>{child.once('exit',resolve);child.kill();});}
 const r=x.run('Recover');assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/ROLLED_BACK_VERIFIED/);
 assert.equal(fs.readFileSync(path.join(x.root,'ci-native-writer-b-approved.json'),'utf8'),x.oldScope);
});
