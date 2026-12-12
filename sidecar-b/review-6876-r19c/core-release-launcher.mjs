// #5900 launcher integration candidate; NOT registered with a Task or operational entrypoint.
// Actual Windows authority/claim/receipt adapter is required; injected fixture cannot authorize execution.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {validCoreExecutionIdentity} from './core-release-approval.mjs';

// #6876 REVIEW CANDIDATE ONLY; not V3-pin installable.
const archiveHandoff6876=(()=>{
// #6876 research only: bind a producer and consumer to one live outer VBS.
 // No file writes, authorization, or production integration.
const OUTER='E:/ZGmini/data/pc-writer/archive-sidecar-r7/run-original-then-archive.vbs';
const INNER='E:/ZGmini/data/pc-writer/cutover-evidence/inflation-r37-2026-10-20T19-39-19-549Z/run-local-core.vbs';
const LEAF=INNER+'.r38-865e799b8991.vbs';
const NODE='E:/ZGmini/runtime/node.exe';
const ENTRY='E:/ZGmini/data/pc-writer/core-release-entry.mjs';
const ARCHIVE='E:/ZGmini/data/pc-writer/archive-sidecar-r7/archive-run.mjs';
const WS='C:/Windows/System32/wscript.exe';
const norm=s=>typeof s==='string'?s.replaceAll('\\','/').toLowerCase():'';
const valid=r=>r&&Number.isSafeInteger(r.pid)&&r.pid>0&&Number.isSafeInteger(r.parentPid)&&Number.isSafeInteger(r.createdMs)&&r.createdMs>0&&Array.isArray(r.argv)&&r.argv.every(s=>typeof s==='string');
const match=(r,exe,args)=>valid(r)&&norm(r.exe)===norm(exe)&&r.argv.length===args.length&&args.every((s,i)=>norm(s)===norm(r.argv[i]));
function observeOuterIdentity({rows,selfPid,role}={}){
 if(!Array.isArray(rows)||!rows.every(valid)||new Set(rows.map(r=>r.pid)).size!==rows.length)return null;
 const byPid=new Map(rows.map(r=>[r.pid,r]));
 const chain=[],seen=new Set();let r=byPid.get(selfPid);
 const depth=role==='producer'?4:role==='consumer'?2:0;
 if(!depth)return null;
 for(let i=0;i<depth;i++){
  if(!r||seen.has(r.pid))return null;
  if(chain.length&&r.createdMs>chain.at(-1).createdMs)return null;
  chain.push(r);seen.add(r.pid);r=byPid.get(r.parentPid);
 }
 const outer=chain.at(-1);
 if(!match(outer,WS,[WS,OUTER]))return null;
 if(role==='producer'){
  if(!match(chain[0],NODE,[NODE,ENTRY,'--publish'])||
     !match(chain[1],WS,[WS,'//B','//Nologo',LEAF])||
     !match(chain[2],WS,[WS,INNER]))return null;
 }else if(!match(chain[0],NODE,[NODE,ARCHIVE,'--quiet']))return null;
 return {outerPid:outer.pid,outerCreatedMs:outer.createdMs,processPid:chain[0].pid,processCreatedMs:chain[0].createdMs};
}
function compareInvocation({producer,consumer,runId,sourceSha}={}){
 const integer=x=>Number.isSafeInteger(x)&&x>0;
 const identity=x=>x&&['outerPid','outerCreatedMs','processPid','processCreatedMs'].every(k=>integer(x[k]))&&x.processCreatedMs>=x.outerCreatedMs;
 const eligible=Boolean(identity(producer)&&identity(consumer)&&producer.outerPid===consumer.outerPid&&producer.outerCreatedMs===consumer.outerCreatedMs&&producer.processPid!==consumer.processPid&&producer.processCreatedMs<=consumer.processCreatedMs&&typeof runId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId)&&typeof sourceSha==='string'&&/^[0-9a-f]{40}$/.test(sourceSha));
 return {eligible,executionAuthorized:false,code:eligible?'SAME_OUTER_IDENTITY_CANDIDATE':'INVOCATION_UNVERIFIED'};
}

// #6876 transport candidate; deliberately no runtime authorization.
const int=x=>Number.isSafeInteger(x)&&x>0;
const identity=x=>x&&['outerPid','outerCreatedMs','processPid','processCreatedMs'].every(k=>int(x[k]))&&x.processCreatedMs>=x.outerCreatedMs;
function filename(root,i){
 if(!identity(i))throw Error('IDENTITY_INVALID');
 return path.join(root,'archive-'+i.outerPid+'-'+i.outerCreatedMs+'.json');
}
function checkRoot(root){
 const p=path.resolve(root),s=fs.lstatSync(p);
 if(!s.isDirectory()||s.isSymbolicLink()||fs.realpathSync.native(p)!==p)throw Error('ROOT_INVALID');
 return p;
}
// Caller must supply a verified, dedicated owner-only directory; no mkdir or
// permissions changes here. Synthetic identity cannot authorize retirement.
function writeInvocationCandidate(root,{producer,runId,sourceSha}){
 const p=filename(checkRoot(root),producer);
 if(!/^[0-9a-f]{40}$/.test(sourceSha??'')||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId??''))throw Error('RUN_INVALID');
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_ARCHIVE_INVOCATION_RESEARCH_V1',producer,runId,sourceSha}));
 const fd=fs.openSync(p,'wx');
 try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 return {status:'CANDIDATE_WRITTEN',executionAuthorized:false};
}
function consumeInvocationCandidate(root,consumer,verifyReceipt){
 try{
  const p=filename(checkRoot(root),consumer),bytes=stableRead(p);
  const r=JSON.parse(bytes.toString('utf8'));
  if(r.schema!=='ZGMINI_ARCHIVE_INVOCATION_RESEARCH_V1'||!compareInvocation({...r,consumer}).eligible||verifyReceipt(r)!==true)throw Error('INVOCATION_INVALID');
  // Exclusive durable claim; no replay even after ambiguous claim write.
  const claim=fs.openSync(p+'.consumed','wx');
  try{fs.writeFileSync(claim,JSON.stringify({consumer,runId:r.runId}));fs.fsyncSync(claim);}finally{fs.closeSync(claim);}
  // Handoff evidence is transient; durable operational evidence remains in
  // the fixed Core receipt and Archive result. Delete only after a successful
  // exclusive consume. Failed/ambiguous records remain for diagnosis.
  fs.unlinkSync(p);
  fs.unlinkSync(p+'.consumed');
  return {status:'CANDIDATE_CONSUMED',executionAuthorized:false};
 }catch{return {status:'CANDIDATE_UNAVAILABLE',executionAuthorized:false};}
}

// #6876 Windows observation adapter, research only. No receipt or effect authority.
// Narrow parser: the known launcher chain uses only quoted or unquoted literal
// paths and switches. Reject escapes, embedded quotes and ambiguous input.
function parseFixedCommandLine(s){
 if(typeof s!=='string'||!s.length||s.length>8192||/[\r\n\0]/.test(s))return null;
 const tokens=[];let i=0;
 while(i<s.length){
  while(i<s.length&&/[ \t]/.test(s[i]))i++;
  if(i===s.length)break;
  const start=i;
  if(s[i]==='"'){
   const end=s.indexOf('"',++i);
   if(end<0||end===i||s[end-1]==='\\')return null;
   tokens.push(s.slice(i,end));i=end+1;
  }else{
   while(i<s.length&&!/[ \t]/.test(s[i]))i++;
   const token=s.slice(start,i);if(token.includes('"'))return null;
   tokens.push(token);
  }
  if(i<s.length&&!/[ \t]/.test(s[i]))return null;
 }
 return tokens.length?tokens:null;
}
function observeWindowsArchiveIdentity(role){
 if(process.platform!=='win32'||!['producer','consumer'].includes(role))return null;
 try{
  // Fixed command, not caller-supplied script; return only the bounded identity.
  const command="$ErrorActionPreference='Stop';$p=@(Get-CimInstance Win32_Process -Filter \"Name='node.exe' OR Name='wscript.exe'\");$s=Get-CimInstance Win32_Service -Filter \"Name='Schedule'\";$r=@($p | Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine,@{n='created';e={$_.CreationDate.ToUniversalTime().ToString('o')}});[ordered]@{rows=$r;schedulePid=$s.ProcessId} | ConvertTo-Json -Depth 5 -Compress";
  const output=execFileSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8',timeout:5000,maxBuffer:1048576});
  const snapshot=JSON.parse(output);const raw=[].concat(snapshot.rows).filter(Boolean);
  const rows=raw.map(r=>({pid:r.ProcessId,parentPid:r.ParentProcessId,exe:r.ExecutablePath,createdMs:Date.parse(r.created),argv:parseFixedCommandLine(r.CommandLine)}));
  // Ignore inaccessible unrelated processes only; a missing ancestor still fails.
  const result=observeOuterIdentity({rows:rows.filter(r=>r.argv&&r.exe&&Number.isSafeInteger(r.createdMs)),selfPid:process.pid,role});
  return result&&Number.isSafeInteger(snapshot.schedulePid)&&snapshot.schedulePid>0&&rows.find(r=>r.pid===result.outerPid)?.parentPid===snapshot.schedulePid?result:null;
 }catch{return null}
}


 // Candidate only: fixed protected directory must already be provisioned by a
 // separately approved installer. No authority from a request or current selector.
 const ROOT='E:/ZGmini/data/pc-writer/archive-invocation-6876';
 const HOME6876='E:/ZGmini/data/pc-writer';
 function protectedRoot(){
  const command="$ErrorActionPreference='Stop';$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;$mask=[int]([Security.AccessControl.FileSystemRights]::Write -bor [Security.AccessControl.FileSystemRights]::Delete -bor [Security.AccessControl.FileSystemRights]::DeleteSubdirectoriesAndFiles -bor [Security.AccessControl.FileSystemRights]::ChangePermissions -bor [Security.AccessControl.FileSystemRights]::TakeOwnership);foreach($p in @('E:\\ZGmini\\data\\pc-writer','E:\\ZGmini\\data\\pc-writer\\archive-invocation-6876')){$a=[System.IO.Directory]::GetAccessControl($p);if($a.GetOwner([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){throw 'OWNER'};foreach($r in $a.Access){if($r.AccessControlType -eq 'Allow' -and (([int]$r.FileSystemRights -band $mask) -ne 0) -and $r.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){throw 'ACL'}}};'PASS'";
  return execFileSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8',timeout:5000,maxBuffer:4096}).trim()==='PASS';
 }

 const MAX_RECEIPT_AGE=24*60*60*1000,MAX_ENTRIES=256;
 function protectedFile(file){
  // Only internally constructed, fixed path or numeric receipt filename.
  const full=path.resolve(file),base=path.resolve(ROOT);
  if(full.toLowerCase()!==path.resolve(HOME6876,'local-core-release-last-run.json').toLowerCase()&&
   !(path.dirname(full).toLowerCase()===base.toLowerCase()&&/^archive-\d+-\d+\.json(?:\.consumed)?$/.test(path.basename(full))))return false;
  const s=fs.lstatSync(full);
  if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||fs.realpathSync.native(full).toLowerCase()!==full.toLowerCase())return false;
  const command="$ErrorActionPreference='Stop';$p='"+full.replaceAll("'","''")+"';$sid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value;$a=Get-Acl -LiteralPath $p;$mask=[int]([Security.AccessControl.FileSystemRights]::Write -bor [Security.AccessControl.FileSystemRights]::Delete -bor [Security.AccessControl.FileSystemRights]::ChangePermissions -bor [Security.AccessControl.FileSystemRights]::TakeOwnership);if($a.GetOwner([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){throw 'OWNER'};foreach($r in $a.Access){if($r.AccessControlType -eq 'Allow' -and (([int]$r.FileSystemRights -band $mask) -ne 0) -and $r.IdentityReference.Translate([Security.Principal.SecurityIdentifier]).Value -notin @($sid,'S-1-5-18')){throw 'ACL'}};'PASS'";
  return execFileSync('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,encoding:'utf8',timeout:5000,maxBuffer:4096}).trim()==='PASS';
 }
 function stableRead(file){
  if(!protectedFile(file))throw Error('FILE_ACL');
  const fd=fs.openSync(file,'r');
  try{
   const s=fs.fstatSync(fd);
   if(!s.isFile()||s.nlink!==1||s.size<1||s.size>4096)throw Error('FILE_SIZE');
   const a=Buffer.alloc(s.size),b=Buffer.alloc(s.size);
   if(fs.readSync(fd,a,0,a.length,0)!==a.length||fs.readSync(fd,b,0,b.length,0)!==b.length||!a.equals(b))throw Error('FILE_DRIFT');
   const end=fs.fstatSync(fd),live=fs.lstatSync(file);
   if([end,live].some(x=>x.dev!==s.dev||x.ino!==s.ino||x.size!==s.size||x.mtimeMs!==s.mtimeMs||x.ctimeMs!==s.ctimeMs))throw Error('FILE_DRIFT');
   if(!protectedFile(file))throw Error('FILE_ACL');
   return a;
  }finally{fs.closeSync(fd)}
 }
 function withinCapacity(){
  // No automatic removal of evidence. An independently approved lifecycle
  // operation is required if full; never delete unknown or active records.
  const dir=checkRoot(ROOT);
  const names=fs.readdirSync(dir);
  return names.length<=MAX_ENTRIES-2&&names.every(n=>/^archive-\d+-\d+\.json(?:\.consumed)?$/.test(n));
 }
 function fresh(identity,now=Date.now()){
  return Number.isSafeInteger(identity?.outerCreatedMs)&&identity.outerCreatedMs<=now&&now-identity.outerCreatedMs<=MAX_RECEIPT_AGE;
 }

 function fixedReceiptMatches(r,consumer){
  const file=path.join(HOME6876,'local-core-release-last-run.json'),s=fs.lstatSync(file);
  if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size<1||s.size>4096||fs.realpathSync.native(file).toLowerCase()!==path.resolve(file).toLowerCase())return false;
  const actual=JSON.parse(stableRead(file).toString('utf8')),at=Date.parse(actual.at);
  return actual.source===r.sourceSha&&actual.runId===r.runId&&actual.status==='CHILD_EXIT_OBSERVED'&&actual.exitCode===0&&Number.isSafeInteger(at)&&at>=r.producer.processCreatedMs&&at<=consumer.processCreatedMs;
 }
 function produce(claim,outcome,lane){
  try{
   if(lane!=='core'||outcome.state!=='CHILD_EXIT_OBSERVED'||outcome.exitCode!==0||!protectedRoot())return;
   const producer=observeWindowsArchiveIdentity('producer');
   if(producer&&fresh(producer)&&withinCapacity())writeInvocationCandidate(ROOT,{producer,runId:claim.runId,sourceSha:claim.source});
  }catch{} // Never alter the original Core return.
 }
 function consume(){
  try{
   if(!protectedRoot())return false;
   const consumer=observeWindowsArchiveIdentity('consumer');
   if(!consumer||!fresh(consumer))return false;
   return consumeInvocationCandidate(ROOT,consumer,r=>fixedReceiptMatches(r,consumer)).status==='CANDIDATE_CONSUMED';
  }catch{return false}
 }
 return {produce,consume};

})();

function launchPinnedCore({lane='core',authority,runtime,spawn=spawnSync,fs:io=fs,path:paths=path.win32}){
 const stop=code=>{throw Object.assign(Error(code),{code})};
 const args={core:['--publish'],korea:['--publish','--korea'],'cnn-minute':['--cnn-minute','--publish']};
 if(!Object.hasOwn(args,lane))stop('CORE_LANE_UNSUPPORTED');
 if(runtime.platform!=='win32')stop('CORE_LAUNCH_WINDOWS_REQUIRED');
 if(typeof authority?.claimSelectedRelease!=='function'||typeof authority?.verifyLaunchClaim!=='function'||typeof authority?.recordLaunchOutcome!=='function'||typeof authority?.reconcileUnverifiedClaim!=='function')stop('CORE_LAUNCH_AUTHORITY_REQUIRED');
 // The installed authority must atomically select and pin the approved release
 // against activation/retirement and existing admission, using protected state.
 // No input path, arguments or approval may come from a request or environment.
 let claim;
 // A missing/malformed response cannot prove a durable claim did not occur.
 // Trusted adapter resolves its own protected invocation/ledger, never releases
 // solely on the returned identity. No second claim or spawn is attempted.
 try{claim=authority.claimSelectedRelease(lane);}
 catch{
  const outcome={state:'CLAIM_UNVERIFIED',code:'CORE_LAUNCH_CLAIM_RESPONSE_UNKNOWN'};
  authority.reconcileUnverifiedClaim({lane,claim:null,outcome});
  return outcome;
 }
 if(!validCoreExecutionIdentity(claim)||claim.lane!==lane||!paths.isAbsolute(claim.canonicalRoot)){
  const outcome={state:'CLAIM_UNVERIFIED',code:'CORE_LAUNCH_CLAIM_INVALID'};
  authority.reconcileUnverifiedClaim({lane,claim,outcome});
  return outcome;
 }
 let childAttempted=false,outcome;
 try{
  const root=io.realpathSync(claim.canonicalRoot);
  const entry=paths.join(root,'scripts','pc-writer','local-cycle.mjs');
  const equal=(a,b)=>paths.normalize(a).toLowerCase()===paths.normalize(b).toLowerCase();
  const base=io.realpathSync(runtime.projectsRoot);
  // Bind the execution identity to the exact directory produced by the
  // Controller's materializeInitialPinnedWorktree, not any project checkout.
  const fixedProjects=String.raw`E:\ZGmini\projects`;
  const expectedRoot=paths.join(fixedProjects,'core-releases',claim.source);
  if(!equal(base,fixedProjects)||!equal(runtime.projectsRoot,fixedProjects)||
     !equal(root,claim.canonicalRoot)||!equal(root,expectedRoot))stop('CORE_RELEASE_ROOT_INVALID');
  if(!equal(io.realpathSync(entry),entry)||!io.statSync(entry).isFile())stop('CORE_RELEASE_ENTRY_INVALID');
  const node=io.realpathSync(runtime.nodePath);
  // Match the existing fixed Node binary used by the Windows ancestry probe.
  if(!equal(node,String.raw`E:\ZGmini\runtime\node.exe`)||
     !equal(node,runtime.nodePath)||!equal(node,io.realpathSync(runtime.execPath))||!io.statSync(node).isFile())stop('CORE_NODE_IDENTITY_INVALID');
  // Last trusted verification binds pin, launch authority, immutable closure,
  // live policy and actual process identity. Must prevent release/retire races
  // until the child outcome is reconciled. Merely returning true is not proof.
  if(authority.verifyLaunchClaim(claim,{root,entry,node})!==true)stop('CORE_LAUNCH_CLAIM_UNVERIFIED');
  childAttempted=true;
  const child=spawn(node,[entry,...args[lane]],{cwd:root,windowsHide:true,shell:false,stdio:'inherit'});
  if(child?.error||child?.signal||!Number.isInteger(child?.status))outcome={state:'OUTCOME_UNKNOWN',code:'CORE_CHILD_OUTCOME_UNKNOWN'};
  else outcome={state:'CHILD_EXIT_OBSERVED',exitCode:child.status};
 }catch(error){
  outcome={state:childAttempted?'OUTCOME_UNKNOWN':'PRESPAWN_STOP',code:childAttempted?'CORE_CHILD_OUTCOME_UNKNOWN':(/^[A-Z0-9_]+$/.test(error?.code??'')?error.code:'CORE_LAUNCH_PRECHECK_FAILED')};
 }
 // Receipt is not a completion/effect proof and does not authorize retry.
 // The authority must preserve the pin if outcome or descendants are unknown.
 authority.recordLaunchOutcome(claim,outcome);
 archiveHandoff6876.produce(claim,outcome,lane);
 return outcome;
}
export {launchPinnedCore};
