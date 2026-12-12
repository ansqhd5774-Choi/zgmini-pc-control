// R10-7 CHANGED SOURCE ENFORCEMENT; runtime sidecar, no repo or schema modifications
// Runs after an existing approved PC collection cycle. Does not collect or
// calculate inputs, change source SHA/config, or create scheduler jobs.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {CNN_KEY,CNN_VERSION,COMP_PREFIX,COMPOSITE_VERSION,cnnGroup,cnnMerge,compositeSample,compositeMerge} from './archive-core-r10.mjs';
import {captureVerifiedCheck,publishVerifiedChecks} from './verified-checks-r10.mjs';
import {evaluateArchiveDuplicateHandoff,LEGACY_APPROVED_BASELINE_6876} from './archive-native-successor-contract-6876.mjs';
const APPROVED='c8ed53a3991212dd1778742cda8a86ac133e0796';
const SRC='E:\\ZGmini\\projects\\zgmini-earnings-history-pc-release';
const HOME='E:\\ZGmini\\data\\pc-writer';
const out=path.join(HOME,'archive-sidecar-r7','last-run.json');
const now=()=>Date.now();
function readJson(f){return JSON.parse(fs.readFileSync(f,'utf8'));}
function fileOrNull(f){try{return readJson(f)}catch{return null}}
function approvedCheck(){
 if(!fs.existsSync(path.join(SRC,'.git'))&&!fs.existsSync(path.join(SRC,'.git','HEAD')))throw Error('SOURCE_REPO_NOT_FOUND');
 const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:SRC,encoding:'utf8',windowsHide:true}).trim();
 if(sha!==APPROVED)throw Error('SOURCE_SHA_CHANGED');
 const diff=execFileSync('git',['status','--porcelain','--untracked-files=no'],{cwd:SRC,encoding:'utf8',windowsHide:true}).trim();
 if(diff)throw Error('SOURCE_DIRTY');
 const cfg=readJson(path.join(HOME,'config.json'));
 if(cfg.source!==APPROVED||cfg.enabled!==true||cfg.collectionTarget!=='pc')throw Error('CONFIG_APPROVAL_MISMATCH');
 return cfg;
}
function activeCycle(){
 const lock=fileOrNull(path.join(HOME,'local-cycle.lock'));
 if(!lock?.pid)return false;
 try{process.kill(Number(lock.pid),0);return true}catch(e){return e.code!=='ESRCH'}
}
function get(db,sql,params=[]){return db.prepare(sql).get(...params)??null}
function all(db,sql,params=[]){return db.prepare(sql).all(...params)}
function count(db,sql){return get(db,sql)?.n??0}
function write(db,sql,params){return db.prepare(sql).run(...params)}
function saveArchive(db,table,key,body,storedAt){
 const encoded=JSON.stringify(body);
 if(Buffer.byteLength(encoded)>1800000)throw Error('ARCHIVE_DAY_SIZE_LIMIT');
 if(table==='CNN')write(db,"INSERT INTO public_feed_snapshots_v1(kind,feed_key,snapshot_key,body,stored_at) VALUES('output',?,?,?,?) ON CONFLICT(kind,feed_key,snapshot_key) DO UPDATE SET body=excluded.body,stored_at=excluded.stored_at WHERE excluded.stored_at>=public_feed_snapshots_v1.stored_at",[CNN_KEY,key,encoded,storedAt]);
 else write(db,"INSERT INTO market_public_snapshots_v1(snapshot_key,body,stored_at) VALUES(?,?,?) ON CONFLICT(snapshot_key) DO UPDATE SET body=excluded.body,stored_at=excluded.stored_at WHERE excluded.stored_at>=market_public_snapshots_v1.stored_at",[key,encoded,storedAt]);
 const row=table==='CNN'?get(db,"SELECT body FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key=? AND snapshot_key=?",[CNN_KEY,key]):get(db,"SELECT body FROM market_public_snapshots_v1 WHERE snapshot_key=?",[key]);
 if(row?.body!==encoded)throw Error('LOCAL_READBACK_MISMATCH');
}
async function publish(db,cfg,report){
 // Existing configured publication must be stable before this independent lane.
 const ledger=fileOrNull(path.join(HOME,'local-publication-ledger.json'));
 const writer=fileOrNull(path.join(HOME,'local-writer-last-run.json'));
 if(ledger?.status!=='VERIFIED'||ledger.source!==APPROVED||writer?.status!=='VERIFIED'||writer.source!==APPROVED){report.publication='WAIT_APPROVED_WRITER';return}
 if(activeCycle()){report.publication='SKIP_ACTIVE_CYCLE';return}
 const d1=await import(pathToFileURL(path.join(SRC,'scripts','pc-writer','d1.mjs')).href);
 const remote=d1.client(cfg,()=>d1.credential(SRC));
 const existingCnn=await remote.query(cfg.core,"SELECT snapshot_key,stored_at FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key=?",[CNN_KEY]);
 const savedCnn=new Map((existingCnn.results??[]).map(row=>[row.snapshot_key,row.stored_at]));
 const cnnRows=all(db,"SELECT snapshot_key,body,stored_at FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key=? ORDER BY snapshot_key ASC",[CNN_KEY]);
 let cnnPublished=0,compositePublished=0;
 for(const row of cnnRows.filter(row=>!savedCnn.has(row.snapshot_key)||savedCnn.get(row.snapshot_key)<row.stored_at).slice(0,24)){
  const value=JSON.parse(row.body);if(value.version!==CNN_VERSION||value.date!==row.snapshot_key||!Array.isArray(value.observations))throw Error('CNN_LOCAL_INVALID');
  let failure=null;
  try{await remote.request(cfg.core,[{sql:"INSERT INTO public_feed_snapshots_v1(kind,feed_key,snapshot_key,body,stored_at) VALUES('output',?,?,?,?) ON CONFLICT(kind,feed_key,snapshot_key) DO UPDATE SET body=excluded.body,stored_at=excluded.stored_at WHERE excluded.stored_at>public_feed_snapshots_v1.stored_at",params:[CNN_KEY,row.snapshot_key,row.body,row.stored_at]}])}catch(e){failure=e}
  const checked=(await remote.query(cfg.core,"SELECT body,stored_at FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key=? AND snapshot_key=?",[CNN_KEY,row.snapshot_key])).results?.[0];
  if(checked?.body!==row.body||checked.stored_at!==row.stored_at)throw failure??Error('CNN_REMOTE_READBACK_MISMATCH');
  cnnPublished++;
 }
 const remoteMarket=(await remote.query(cfg.core,"SELECT stored_at FROM market_public_snapshots_v1 WHERE snapshot_key='current'")).results?.[0];
 if(Number.isSafeInteger(remoteMarket?.stored_at)){
  const savedComp=new Map((await remote.query(cfg.core,"SELECT snapshot_key,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key LIKE 'composite-observed:%'")).results?.map(row=>[row.snapshot_key,row.stored_at])??[]);
  const compRows=all(db,"SELECT snapshot_key,body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key LIKE 'composite-observed:%' ORDER BY snapshot_key ASC");
  for(const row of compRows.filter(row=>row.stored_at<=remoteMarket.stored_at&&(!savedComp.has(row.snapshot_key)||savedComp.get(row.snapshot_key)<row.stored_at)).slice(0,24)){
   const value=JSON.parse(row.body);if(value.version!==COMPOSITE_VERSION||COMP_PREFIX+value.date!==row.snapshot_key||!Array.isArray(value.points))throw Error('COMPOSITE_LOCAL_INVALID');
   let failure=null;
   try{await remote.request(cfg.core,[{sql:"INSERT INTO market_public_snapshots_v1(snapshot_key,body,stored_at) VALUES(?,?,?) ON CONFLICT(snapshot_key) DO UPDATE SET body=excluded.body,stored_at=excluded.stored_at WHERE excluded.stored_at>market_public_snapshots_v1.stored_at",params:[row.snapshot_key,row.body,row.stored_at]}])}catch(e){failure=e}
   const checked=(await remote.query(cfg.core,"SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?",[row.snapshot_key])).results?.[0];
   if(checked?.body!==row.body||checked.stored_at!==row.stored_at)throw failure??Error('COMPOSITE_REMOTE_READBACK_MISMATCH');
   compositePublished++;
  }
 }
 try{report.cnnChecksPublication=await publishVerifiedChecks(db,remote,cfg.core)}catch(error){report.cnnChecksPublication={status:'FAILED',reason:'CNN_R9_REMOTE_READBACK_FAILED'}}
 report.publication='D1_READBACK';report.cnnPublishedDays=cnnPublished;report.compositePublishedDays=compositePublished;
}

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
function consumeInvocationCandidate(root,consumer,verifyReceipt,context){
 try{
  const p=filename(checkRoot(root),consumer),bytes=stableRead(p);
  const r=JSON.parse(bytes.toString('utf8'));
  if(r.schema!=='ZGMINI_ARCHIVE_INVOCATION_RESEARCH_V1'||!compareInvocation({...r,consumer}).eligible||verifyReceipt(r,consumer,context)!==true)throw Error('INVOCATION_INVALID');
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

 function produce(claim,outcome,lane){
  try{
   if(lane!=='core'||outcome.state!=='CHILD_EXIT_OBSERVED'||outcome.exitCode!==0||!protectedRoot())return;
   const producer=observeWindowsArchiveIdentity('producer');
   if(producer&&fresh(producer)&&withinCapacity())writeInvocationCandidate(ROOT,{producer,runId:claim.runId,sourceSha:claim.source});
  }catch{} // Never alter the original Core return.
 }
 function consume(verifyReceipt=()=>false){
  try{
   if(typeof verifyReceipt!=='function'||!protectedRoot())return false;
   const consumer=observeWindowsArchiveIdentity('consumer');
   if(!consumer||!fresh(consumer))return false;
   const context={stableRead,protectedFile,home:HOME6876};
   return consumeInvocationCandidate(ROOT,consumer,verifyReceipt,context).status==='CANDIDATE_CONSUMED';
  }catch{return false}
 }
 return {produce,consume};

})();

function verifyArchiveNativeHandoff6876(record,consumer,io){
 try{
  const file=path.join(io.home,'local-core-release-last-run.json');
  const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size<1||stat.size>4096||
     fs.realpathSync.native(file).toLowerCase()!==path.resolve(file).toLowerCase())return false;
  const actual=JSON.parse(io.stableRead(file).toString('utf8'));
  const receiptAt=Date.parse(actual.at);
  if(actual.source!==record.sourceSha||actual.runId!==record.runId||
     actual.status!=='CHILD_EXIT_OBSERVED'||actual.exitCode!==0||
     !Number.isSafeInteger(receiptAt)||receiptAt<record.producer.processCreatedMs||
     receiptAt>consumer.processCreatedMs)return false;

  const cfg=readJson(path.join(HOME,'config.json'));
  const completed=readJson(path.join(HOME,'local-core-completed-last-run.json'));
  const writer=readJson(path.join(HOME,'local-writer-last-run.json'));
  const publication=readJson(path.join(HOME,'local-publication-ledger.json'));

  const legacyHead=execFileSync('git',['rev-parse','HEAD'],{
   cwd:SRC,encoding:'utf8',windowsHide:true
  }).trim();
  const dirty=execFileSync('git',['status','--porcelain','--untracked-files=no'],{
   cwd:SRC,encoding:'utf8',windowsHide:true
  }).trim();
  if(dirty)return false;

  execFileSync('git',['merge-base','--is-ancestor',LEGACY_APPROVED_BASELINE_6876,legacyHead],{
   cwd:SRC,windowsHide:true,stdio:'ignore'
  });
  const log=execFileSync('git',['log','--reverse','--format=%H%x09%P%x09%s',
   LEGACY_APPROVED_BASELINE_6876+'..'+legacyHead],{
   cwd:SRC,encoding:'utf8',windowsHide:true
  }).trim();
  const rows=log?log.split(/\r?\n/):[];
  if(rows.length>512)return false;
  let previous=LEGACY_APPROVED_BASELINE_6876;
  for(const row of rows){
   const first=row.indexOf('\t'),second=row.indexOf('\t',first+1);
   if(first!==40||second<0)return false;
   const commit=row.slice(0,first),parent=row.slice(first+1,second),subject=row.slice(second+1);
   if(!/^[a-f0-9]{40}$/.test(commit)||parent!==previous||
      subject!=='Approved Writer B exact manifest file overlay')return false;
   previous=commit;
  }
  if(previous!==legacyHead)return false;

  const decision=evaluateArchiveDuplicateHandoff({
   legacy:{
    approvedBaseline:LEGACY_APPROVED_BASELINE_6876,
    head:legacyHead,
    configSource:cfg.source,
    approvedDescendant:true,
    worktreeClean:true,
    enabled:cfg.enabled,
    collectionTarget:cfg.collectionTarget
   },
   nativeSelection:cfg.coreRelease,
   completed,
   launchReceipt:actual,
   writer,
   publication,
   producerProcessCreatedAt:record.producer.processCreatedMs,
   consumerProcessCreatedAt:consumer.processCreatedMs
  });
  return decision.eligible===true&&decision.skipDuplicateArchive===true;
 }catch{return false}
}

export async function run({dryRun=false,publishRemote=true}={}){
 const report={version:'ZGMINI_ARCHIVE_ACTIVATION_R7',at:new Date().toISOString(),status:'CHECKING',mode:dryRun?'READ_ONLY':'ARCHIVE_LOCAL_AND_D1',approvedSha:APPROVED,providerCalls:0,sourceChanges:0,configChanges:0,taskChanges:0};
 let db;
 try{
  if(!dryRun&&publishRemote&&process.argv.slice(2).join(' ')==='--quiet'&&!activeCycle()&&archiveHandoff6876.consume(verifyArchiveNativeHandoff6876)){
   report.status='RETIRED_NATIVE_DUPLICATE';return report;
  }
  const cfg=approvedCheck();
  if(!dryRun && activeCycle()){report.status='SKIPPED_ACTIVE_CYCLE';return report}
  db=new DatabaseSync(path.join(HOME,'storage','core.sqlite'),{readOnly:dryRun});
  db.exec('PRAGMA busy_timeout=3000');
  const cnn=get(db,"SELECT body,stored_at FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key='fear-greed' AND snapshot_key='current'");
  const market=get(db,"SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key='current'");
  report.cnnInput=cnn?'PRESENT':'MISSING';report.compositeInput=market?'PRESENT':'MISSING';
  report.cnnDaysBefore=count(db,"SELECT COUNT(*) AS n FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key='fear-greed-observed'");
  report.compositeDaysBefore=count(db,"SELECT COUNT(*) AS n FROM market_public_snapshots_v1 WHERE snapshot_key LIKE 'composite-observed:%'");
  let cnnAdded=0,compAdded=0;
  if(cnn){
   const groups=cnnGroup(JSON.parse(cnn.body),now());
   report.cnnVerifiedDays=groups.size;
   for(const [date,points] of groups){
    const old=get(db,"SELECT body FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key=? AND snapshot_key=?",[CNN_KEY,date]);
    const merged=cnnMerge(old?JSON.parse(old.body):null,date,points,now());
    if(merged.changed){cnnAdded++;if(!dryRun)saveArchive(db,'CNN',date,merged.body,now())}
   }
  }
  if(market){
   const sample=compositeSample(JSON.parse(market.body),market.stored_at,now());
   report.compositeVerified=Boolean(sample);
   if(sample){
    const date=sample.calculatedAt.slice(0,10),key=COMP_PREFIX+date;
    const old=get(db,"SELECT body FROM market_public_snapshots_v1 WHERE snapshot_key=?",[key]);
    // R10: consult the latest verified point from the previous UTC day.
const previousDay=old?null:get(db,"SELECT body FROM market_public_snapshots_v1 WHERE snapshot_key LIKE ? AND snapshot_key<? ORDER BY snapshot_key DESC LIMIT 1",[COMP_PREFIX+'%',key]);
const lastAcrossDay=previousDay?JSON.parse(previousDay.body).points?.at(-1):null;
const merged=compositeMerge(old?JSON.parse(old.body):null,date,sample,lastAcrossDay);
    if(merged.changed){compAdded++;if(!dryRun)saveArchive(db,'COMPOSITE',key,merged.body,market.stored_at)}
   }
  }
  try{report.cnnChecks=await captureVerifiedCheck(db,cnn,now(),{dryRun})}catch(error){report.cnnChecks={status:'FAILED',reason:'CNN_R9_LOCAL_ARCHIVE_FAILED'}}
  report.cnnDaysChanged=cnnAdded;report.compositeDaysChanged=compAdded;
  report.cnnDaysAfter=dryRun?report.cnnDaysBefore:count(db,"SELECT COUNT(*) AS n FROM public_feed_snapshots_v1 WHERE kind='output' AND feed_key='fear-greed-observed'");
  report.compositeDaysAfter=dryRun?report.compositeDaysBefore:count(db,"SELECT COUNT(*) AS n FROM market_public_snapshots_v1 WHERE snapshot_key LIKE 'composite-observed:%'");
  if(dryRun){report.status='PREFLIGHT_PASS';return report}
  if(publishRemote){try{await publish(db,cfg,report)}catch(e){report.publication='FAILED';report.publicationError=/^[A-Z0-9_]+$/.test(e?.message??'')?e.message:e?.code??'D1_ERROR';}}
  report.status=report.publication==='FAILED'?'LOCAL_STORED_REMOTE_FAILED':'LOCAL_STORED';
  return report;
 }catch(e){report.status='BLOCKED';report.reason=/^[A-Z0-9_]+$/.test(e?.message??'')?e.message:e?.code??'ARCHIVE_EXECUTION_FAILED';return report}
 finally{if(db)db.close();if(!dryRun&&fs.existsSync(path.dirname(out))){try{const tmp=out+'.tmp';fs.writeFileSync(tmp,JSON.stringify(report,null,2));fs.renameSync(tmp,out)}catch{}}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const result=await run({dryRun:process.argv.includes('--dry-run'),publishRemote:!process.argv.includes('--local-only')});
 if(!process.argv.includes('--quiet'))console.log(JSON.stringify(result));
 if(result.status==='BLOCKED'||result.status==='LOCAL_STORED_REMOTE_FAILED')process.exitCode=2;
}
