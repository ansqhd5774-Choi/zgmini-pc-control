import {nativeCoreForDataRoot} from './core-native-readonly.mjs';
/** Read-only trace of the registered PC Core launcher to its real Git source. */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourceFiles=[
 'scripts/pc-writer/local-cycle.mjs',
 'scripts/pc-writer/run-local.mjs',
 'scripts/pc-writer/us-breadth-provisional-cycle.mjs',
 'scripts/pc-writer/us-breadth-provisional-publication.mjs',
 'scripts/pc-writer/quota-fetch.mjs',
 'lib/market-breadth/us-provisional-r1.mjs',
];
const writerInventoryLimit=Object.freeze({files:256,fileBytes:2_000_000,totalBytes:32_000_000});
const validSha=value=>typeof value==='string'&&/^[0-9a-f]{40}$/i.test(value);

function xmlDecode(value){
 return value.replace(/&(amp|quot|apos|lt|gt);/g,(_,kind)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>'})[kind]);
}
function xmlText(xml){
 if(!Buffer.isBuffer(xml))return String(xml);
 if(xml.length>=2){
  if(xml[0]===0xff&&xml[1]===0xfe)return xml.toString('utf16le').replace(/^\uFEFF/,'');
  if(xml[0]===0xfe&&xml[1]===0xff)return Buffer.from(xml).swap16().toString('utf16le').replace(/^\uFEFF/,'');
 }
 // schtasks /XML may return BOM-less UTF-16LE on Windows.
 if(xml.length>=4&&xml[1]===0&&xml[3]===0)return xml.toString('utf16le');
 return xml.toString('utf8').replace(/^\uFEFF/,'');
}
export function taskAction(xml){
 const value=xmlText(xml);
 const get=tag=>xmlDecode(value.match(new RegExp(`<${tag}>([^<]*)<\\/${tag}>`,'i'))?.[1]??'');
 return {command:get('Command'),arguments:get('Arguments'),workingDirectory:get('WorkingDirectory')};
}

export function candidatePaths(text){
 // Find only script references. Never interpret a discovered command or execute it.
 const matches=String(text).match(/(?:[A-Za-z]:\\[^\r\n"'<>|]*?|(?:\.\.?[\\/])?[A-Za-z0-9_.-]+(?:[\\/][A-Za-z0-9_.-]+)*)\.(?:cmd|bat|vbs|js|ps1|mjs)(?![A-Za-z0-9_.-])/gi)??[];
 return [...new Set(matches.map(s=>s.trim()))].slice(0,32);
}

function launcherText(bytes){
 if(bytes.length>=2&&bytes[0]===0xff&&bytes[1]===0xfe)
  return bytes.subarray(2).toString('utf16le');
 if(bytes.length>=2&&bytes[0]===0xfe&&bytes[1]===0xff)
  return Buffer.from(bytes.subarray(2)).swap16().toString('utf16le');
 if(bytes.length>=4&&bytes[1]===0&&bytes[3]===0)
  return bytes.toString('utf16le');
 return bytes.toString('utf8');
}

/** The installed A request is fixed-schema: it must not accept arbitrary file paths.
 * Return only names and digests for bounded, flat Writer JS files. This is a
 * candidate checkout inventory, not proof that the active Core executes it.
 */
export function inspectWriterSourceInventory(sourceRoot,{realpath=p=>fs.realpathSync.native(p),
 read=p=>fs.readFileSync(p),dirtyPaths=null}={}){
 const unavailable=code=>({status:'STATE_UNKNOWN',code,complete:false,
  directory:'scripts/pc-writer',files:[],issues:[],totalBytes:0});
 const dir=path.join(sourceRoot,'scripts','pc-writer');
 let canonical;
 try{
  canonical=realpath(dir);
  if(canonical.toLowerCase()!==path.resolve(dir).toLowerCase()||
   !fs.lstatSync(dir).isDirectory()||fs.lstatSync(dir).isSymbolicLink())
   return unavailable('WRITER_SOURCE_DIRECTORY_UNVERIFIED');
 }catch{return unavailable('WRITER_SOURCE_DIRECTORY_UNAVAILABLE');}
 let names;
 try{
  const all=fs.readdirSync(dir);
  names=all.filter(x=>/\.mjs$/i.test(x)).sort();
 }
 catch{return unavailable('WRITER_SOURCE_DIRECTORY_UNREADABLE');}
 if(names.length>writerInventoryLimit.files)return unavailable('WRITER_SOURCE_FILE_COUNT_LIMIT');
 // A missing Git status is unknown, not evidence that the file is clean.
 const dirty=Array.isArray(dirtyPaths)?new Set(dirtyPaths):null;
 const files=[],issues=[];let totalBytes=0;
 for(const name of names){
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}\.mjs$/i.test(name)){
   // An unsafe name is not echoed or opened, but must not hide safe siblings.
   issues.push({code:'WRITER_SOURCE_FILENAME_UNVERIFIED'});
   continue;
  }
  const p=path.join(dir,name);
  const relative='scripts/pc-writer/'+name;
  try{
   const lstat=fs.lstatSync(p),canonicalFile=realpath(p);
   if(!lstat.isFile()||lstat.isSymbolicLink()||
       canonicalFile.toLowerCase()!==path.resolve(p).toLowerCase()){
    issues.push({path:relative,code:'WRITER_SOURCE_FILE_UNVERIFIED'});
    continue;
   }
   if(lstat.size>writerInventoryLimit.fileBytes){
    issues.push({path:relative,code:'WRITER_SOURCE_FILE_BYTES_LIMIT'});
    continue;
   }
   totalBytes+=lstat.size;
   if(totalBytes>writerInventoryLimit.totalBytes)
    return unavailable('WRITER_SOURCE_TOTAL_BYTES_LIMIT');
   const bytes=read(p);
   if(!Buffer.isBuffer(bytes)||bytes.length!==lstat.size){
    issues.push({path:relative,code:'WRITER_SOURCE_FILE_READ_MISMATCH'});
    continue;
   }
   files.push({path:relative,sha256:sha256(bytes),trackedDirty:dirty?dirty.has(relative):null});
  }catch{issues.push({path:relative,code:'WRITER_SOURCE_FILE_UNAVAILABLE'});}
 }
 const complete=issues.length===0;
 return {status:complete?'PASS':'PARTIAL',
  code:complete?'WRITER_SOURCE_INVENTORY_COMPLETE':'WRITER_SOURCE_INVENTORY_PARTIAL',
  complete,directory:'scripts/pc-writer',files,issues,totalBytes};
}

/**
 * Optional, bounded dependency-module inventory for the already-identified
 * Writer checkout. Direct lib/ and worker/ files only, no arbitrary paths,
 * recursive traversal, source contents, DB, keys, provider calls or writes.
 * Missing directories are observed ABSENT; read errors remain PARTIAL.
 */
export function inspectWriterModuleInventory(sourceRoot,{
 realpath=p=>fs.realpathSync.native(p),read=p=>fs.readFileSync(p)
}={}){
 const output={status:'PASS',code:'WRITER_MODULE_INVENTORY_COMPLETE',
  complete:true,evidenceLevel:'CHECKOUT_FILESYSTEM_NOT_CORE_RUNTIME',
  directories:[],files:[],issues:[],totalBytes:0};
 const issue=(code,relative)=>output.issues.push({code,...(relative?{path:relative}:{})});
 const wanted=/\.(?:mjs|cjs|js|ts|mts|cts)$/i;
 const safeName=/^[a-z0-9][a-z0-9._-]{0,127}\.(?:mjs|cjs|js|ts|mts|cts)$/i;
 try{
  const rootReal=realpath(sourceRoot);
  if(rootReal.toLowerCase()!==path.resolve(sourceRoot).toLowerCase()||
     !fs.lstatSync(sourceRoot).isDirectory()||
     fs.lstatSync(sourceRoot).isSymbolicLink())
   throw Error('UNVERIFIED');
 }catch{
  return {...output,status:'STATE_UNKNOWN',
   code:'WRITER_MODULE_SOURCE_UNVERIFIED',complete:false};
 }
 for(const dirName of ['lib','worker']){
  const dir=path.join(sourceRoot,dirName);
  let stat;
  try{stat=fs.lstatSync(dir);}
  catch(e){
   if(e?.code==='ENOENT'){output.directories.push({path:dirName,present:false});continue;}
   issue('WRITER_MODULE_DIRECTORY_UNREADABLE',dirName);continue;
  }
  try{
   if(!stat.isDirectory()||stat.isSymbolicLink()||
      realpath(dir).toLowerCase()!==path.resolve(dir).toLowerCase())
    throw Error('UNVERIFIED');
  }catch{issue('WRITER_MODULE_DIRECTORY_UNVERIFIED',dirName);continue;}
  output.directories.push({path:dirName,present:true});
  let names;
  try{names=fs.readdirSync(dir).filter(n=>wanted.test(n)).sort();}
  catch{issue('WRITER_MODULE_DIRECTORY_UNREADABLE',dirName);continue;}
  if(names.length>256){
   issue('WRITER_MODULE_FILE_COUNT_LIMIT',dirName);continue;
  }
  for(const name of names){
   if(!safeName.test(name)){issue('WRITER_MODULE_FILENAME_UNVERIFIED',dirName);continue;}
   const relative=dirName+'/'+name,p=path.join(dir,name);
   try{
    const file=fs.lstatSync(p);
    if(!file.isFile()||file.isSymbolicLink()||
       file.size<1||file.size>2_000_000||
       realpath(p).toLowerCase()!==path.resolve(p).toLowerCase()){
     issue('WRITER_MODULE_FILE_UNVERIFIED',relative);continue;
    }
    if(output.totalBytes+file.size>24_000_000||
       output.files.length>=400){
     issue('WRITER_MODULE_TOTAL_LIMIT',relative);continue;
    }
    const bytes=read(p);
    if(!Buffer.isBuffer(bytes)||bytes.length!==file.size){
     issue('WRITER_MODULE_FILE_READ_MISMATCH',relative);continue;
    }
    output.totalBytes+=bytes.length;
    output.files.push({path:relative,sha256:sha256(bytes),trackedDirty:null});
   }catch{issue('WRITER_MODULE_FILE_UNAVAILABLE',relative);}
  }
 }
 if(output.issues.length){output.status='PARTIAL';
  output.code='WRITER_MODULE_INVENTORY_PARTIAL';output.complete=false;}
 return output;
}

// One pinned module needed by the existing Writer B single-file CAS contract.
// Unlike the aggregate direct-lib/ inventory, this includes lib/market-score/.
// A checked-out file digest is never treated as active Core process evidence.
export function inspectFixedCreditR2Source(sourceRoot,{
 realpath=p=>fs.realpathSync.native(p),read=p=>fs.readFileSync(p),
}={}){
 const pathName='lib/market-score/credit-r2.mjs';
 const unknown=()=>({status:'STATE_UNKNOWN',code:'CREDIT_R2_MODULE_PREIMAGE_UNVERIFIED',
  path:pathName,sha256:null,evidenceLevel:'CHECKOUT_FILE_NOT_CORE_RUNTIME'});
 if(typeof sourceRoot!=='string'||!path.isAbsolute(sourceRoot))return unknown();
 const filename=path.join(sourceRoot,...pathName.split('/'));
 try{
  const root=path.resolve(sourceRoot);
  const expected=path.resolve(filename);
  const canonicalRoot=realpath(root),canonicalFile=realpath(expected);
  const stat=fs.lstatSync(filename);
  if(canonicalRoot.toLowerCase()!==root.toLowerCase()||
     canonicalFile.toLowerCase()!==expected.toLowerCase()||
     !canonicalFile.toLowerCase().startsWith((canonicalRoot+path.sep).toLowerCase())||
     !stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>2_000_000)
   return unknown();
  const bytes=read(filename);
  if(!Buffer.isBuffer(bytes)||bytes.length!==stat.size)return unknown();
  return {status:'PASS',code:'CREDIT_R2_CHECKOUT_FILE_HASH_READONLY',
   path:pathName,sha256:sha256(bytes),fileBytes:bytes.length,
   evidenceLevel:'CHECKOUT_FILE_NOT_CORE_RUNTIME',
   gitTrackedProven:null,providerCalls:0,d1Writes:0,operationalWrites:0};
 }catch{return unknown();}
}

/** Injectable dependencies keep fixture tests independent from a real Windows PC. */
// Internal read-only caller option: keep identity evidence, skip inventories
// that the scoped preimage response neither consumes nor returns.
// All existing full source diagnostics keep their default behavior.
export function inspectPcSource({dataRoot,coreTaskXml,includeInventory=true,observeNative=false,exists=fs.existsSync,
 realpath=p=>fs.realpathSync.native(p),read=p=>fs.readFileSync(p),
 git=(cwd,args)=>{
  // The isolated Runner child has a Node-only PATH. Use only fixed Git install locations.
  const binary=process.platform==='win32'?
   ['C:\\Program Files\\Git\\cmd\\git.exe','C:\\Program Files (x86)\\Git\\cmd\\git.exe'].find(fs.existsSync):'git';
  if(!binary)throw Error('PC_SOURCE_GIT_UNAVAILABLE');
  return execFileSync(binary,['--no-optional-locks','-c','core.fsmonitor=false',
   '-c','core.untrackedCache=false','-C',cwd,...args],
   {windowsHide:true,timeout:10000,maxBuffer:65536,encoding:'utf8',
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0'}});
 }}={}){
 const native=observeNative?nativeCoreForDataRoot(dataRoot):null;if(native?.selected?.status==='VERIFIED'){return {status:native.status,code:native.status==='PASS'?'PC_NATIVE_SOURCE_PREFLIGHT_VERIFIED':'PC_NATIVE_SOURCE_OBSERVATION_PARTIAL',evidenceLevel:'NATIVE_MANIFEST_TASK_AND_PROCESS',runtimeSourceVerified:native.active?.verified===true,sourceResolved:true,sourceHead:native.active?.sourceSha??native.selected.sourceSha,configApprovedSha:native.active?.sourceSha??native.selected.sourceSha,legacyConfigApprovedSha:native.legacySourceSha,nativeCore:native,operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false};}
 const base=path.dirname(realpath(dataRoot)),root=path.resolve(base);
 const inside=p=>p.toLowerCase().startsWith((root+path.sep).toLowerCase());
 const relative=p=>path.relative(root,p).replaceAll('\\','/');
 const action=taskAction(coreTaskXml),queue=[];
 for(const part of [action.command,action.arguments,action.workingDirectory])
  for(const raw of candidatePaths(part))queue.push({raw,base:root});
 const visited=new Set(),files=[];let sourceRoot=null;
 while(queue.length&&visited.size<24){
  const {raw,base:origin}=queue.shift();
  // No arbitrary task arguments, URL, environment expansion, glob or shell.
  if(raw.includes('%')||raw.includes('$')||raw.includes('*')||raw.includes('?'))continue;
  const bases=[origin,root];
  // WSH/VBS uses backslashes even when the diagnostic fixture runs on POSIX.
  // Do not interpret the reference as a command; resolve only canonical files.
  const portableRaw=raw.replace(/[\\/]/g,path.sep);
  const candidates=path.isAbsolute(portableRaw)?[portableRaw]:bases.map(b=>path.resolve(b,portableRaw));
  for(const candidate of candidates){
   let real;try{real=realpath(candidate);}catch{continue;}
   if(!inside(real)||visited.has(real.toLowerCase())||!exists(real))continue;
   let stat;try{stat=fs.statSync(real);}catch{continue;}
   if(!stat.isFile()||stat.size>65536)continue;
   const bytes=read(real);visited.add(real.toLowerCase());
   files.push({absolute:real,path:relative(real),sha256:sha256(bytes)});
   for(const found of candidatePaths(launcherText(bytes)))
    queue.push({raw:found,base:path.dirname(real)});
   let dir=path.dirname(real);
   while(inside(dir)){
    if(exists(path.join(dir,'.git'))&&exists(path.join(dir,'scripts','pc-writer','local-cycle.mjs'))){sourceRoot=dir;break;}
    dir=path.dirname(dir);
   }
   if(sourceRoot)break;
  }
  if(sourceRoot)break;
 }
 const safeFiles=files.map(({path,sha256})=>({path,sha256}));
 const result={status:'PASS',code:'PC_SOURCE_READONLY_DIAGNOSIS',
  evidenceLevel:'STATIC_LAUNCHER_TRACE_ONLY',runtimeSourceVerified:false,
  coreTaskAction:{commandFile:path.basename(action.command),scriptFiles:candidatePaths(action.arguments).map(p=>path.basename(p)).slice(0,8)},
  tracedLaunchers:safeFiles,sourceResolved:!!sourceRoot,
  sourceRoot:sourceRoot?relative(sourceRoot):null,
  sourceHead:null,trackedDirty:null,requiredFiles:[],providerCalls:0,d1Writes:0,sqliteOpened:false};

 // No config body is returned: source identity is extracted from the fixed
 // existing Writer config only. This does not prove Runtime source identity.
 result.configApprovedSha=null;
 result.sourceHeadMatchesConfig=null;
 try{
  const configPath=path.join(root,'data','pc-writer','config.json');
  const actual=realpath(configPath);
  if(inside(actual)&&exists(actual)&&fs.lstatSync(actual).isFile()&&
      fs.statSync(actual).size<=131072){
   const config=JSON.parse(read(actual).toString('utf8'));
   const candidates=[config?.source?.sha,config?.source?.commit,
    config?.source?.commitSha,config?.source,config?.sourceSha];
   const approved=candidates.find(validSha);
   if(approved)result.configApprovedSha=approved.toLowerCase();
  }
 }catch{} // Unavailable or malformed config is unknown, not an invented SHA.

 // The already-running Writer records Git rev-parse HEAD in a fixed checkpoint.
 // Report only bounded status metadata; never return the file's other fields.
 const writerFile=path.join(root,'data','pc-writer','local-writer-last-run.json');
 try{
  const real=realpath(writerFile);
  if(inside(real)&&exists(real)&&fs.statSync(real).size<=131072){
   const saved=JSON.parse(read(real).toString('utf8'));
   if(typeof saved?.source==='string'&&/^[0-9a-f]{40}$/.test(saved.source)){
    result.lastWriterEvidence={
     evidenceLevel:'STORED_WRITER_RUNTIME_CHECKPOINT',
     sourceHead:saved.source,
     at:typeof saved.at==='string'&&Number.isFinite(Date.parse(saved.at))?saved.at:null,
     status:typeof saved.status==='string'&&/^[A-Z0-9_]{1,80}$/.test(saved.status)?saved.status:null,
    };
   }
  }
 }catch{} // Missing/malformed historical checkpoint is not a fresh runtime failure.
 // A historical path verified by the 2026-10-31 PC Core runbook.
 // Check it only when the current launcher chain did not resolve a checkout.
 // A matching Git HEAD is NOT proof that the current Core Task executes it.
 if(!sourceRoot){
  const historical=path.join(root,'projects','zgmini-earnings-history-pc-release');
  try{
   const real=realpath(historical);
   if(inside(real)&&fs.statSync(real).isDirectory()){
    const gitMark=realpath(path.join(real,'.git'));
    if(!inside(gitMark))throw Error('GIT_MARK_OUTSIDE_ROOT');
    const markStat=fs.statSync(gitMark);
    if(markStat.isFile()){
     if(markStat.size>2048)throw Error('GIT_MARK_TOO_LARGE');
     const text=read(gitMark).toString('utf8').trim();
     const ref=/^gitdir:\s*(.+)$/i.exec(text);
     if(!ref)throw Error('GIT_MARK_INVALID');
     const dir=realpath(path.resolve(real,ref[1]));
     if(!inside(dir)||!fs.statSync(dir).isDirectory())throw Error('GIT_DIR_OUTSIDE_ROOT');
    }else if(!markStat.isDirectory())throw Error('GIT_MARK_INVALID');
    const sourceFile=realpath(path.join(real,'scripts','pc-writer','local-cycle.mjs'));
    if(!inside(sourceFile)||!fs.statSync(sourceFile).isFile())throw Error('NOT_A_WRITER_CHECKOUT');
    const candidate={
     evidenceLevel:'HISTORICAL_CHECKOUT_NOT_CORE_RUNTIME',
     sourceRoot:relative(real),gitVerified:false,head:null,trackedDirty:null,
     matchesWriterCheckpoint:null,requiredFiles:[],
    };
    try{
     const head=git(real,['rev-parse','--verify','HEAD']).trim();
     const status=git(real,['status','--porcelain','--untracked-files=no']);
     if(/^[a-f0-9]{40}$/i.test(head)&&typeof status==='string'){
      candidate.gitVerified=true;candidate.head=head.toLowerCase();
      candidate.trackedDirty=status.trim().length>0;
      if(result.lastWriterEvidence){
       candidate.matchesWriterCheckpoint=
        candidate.head===result.lastWriterEvidence.sourceHead;
      }
     }
    }catch{} // Unreadable Git evidence must remain unverified.
    if(includeInventory!==false)for(const name of sourceFiles){
     const filename=path.join(real,...name.split('/'));
     let file=null;
     try{file=realpath(filename);}catch{}
     const safe=!!file&&inside(file)&&exists(file);
     let present=false,hash=null;
     if(safe){
      try{
       const stat=fs.statSync(file);
       present=stat.isFile();
       if(present&&stat.size<=1048576)hash=sha256(read(file));
      }catch{}
     }
     candidate.requiredFiles.push({path:name,exists:present,sha256:hash});
    }
    // This fixed checkout is corroborated by the approved config and a prior
    // Writer checkpoint. Inventory is valuable, but must stay labeled as a
    // historical candidate rather than an active Core Runtime source.
    if(includeInventory!==false&&candidate.gitVerified&&candidate.head===result.configApprovedSha&&
       candidate.matchesWriterCheckpoint===true){
     candidate.writerSourceInventory=inspectWriterSourceInventory(real,{realpath,read,
      // `--untracked-files=no` does not establish each inventory file is
      // tracked. A candidate-level clean status cannot prove per-file clean.
      dirtyPaths:null});
     candidate.moduleSourceInventory=inspectWriterModuleInventory(real,{realpath,read});
      candidate.creditR2Module=inspectFixedCreditR2Source(real,{realpath,read});
    }
    result.historicalCheckoutCandidate=candidate;
   }
  }catch{} // Missing, escaped or invalid historical checkout: no inferred source.
  return result;
 }

 try{
  result.sourceHead=git(sourceRoot,['rev-parse','HEAD']).trim();
  const dirty=git(sourceRoot,['status','--porcelain','--untracked-files=no']);
  const changed=dirty.split(/\r?\n/).filter(Boolean).map(x=>x.slice(3));
  result.trackedDirty=changed.slice(0,30);
  result.trackedDirtyTruncated=changed.length>30;
  if(validSha(result.sourceHead)&&result.configApprovedSha)
   result.sourceHeadMatchesConfig=result.sourceHead.toLowerCase()===result.configApprovedSha;
  if(includeInventory!==false){
   result.writerSourceInventory=inspectWriterSourceInventory(sourceRoot,{realpath,read,dirtyPaths:changed});
   result.moduleSourceInventory=inspectWriterModuleInventory(sourceRoot,{realpath,read});
   // Only a source-resolved checkout whose HEAD matches approved Writer config.
   if(result.sourceHeadMatchesConfig===true)
    result.creditR2Module=inspectFixedCreditR2Source(sourceRoot,{realpath,read});
  }
 }catch{result.code='PC_SOURCE_GIT_READ_UNVERIFIED';return result;}
 if(includeInventory!==false)for(const name of sourceFiles){
  const p=path.join(sourceRoot,...name.split('/'));
  let safe=null;
  try{safe=realpath(p);}catch{}
  const present=!!safe&&inside(safe)&&exists(safe);
  result.requiredFiles.push({path:name,exists:present,sha256:present?sha256(read(safe)):null});
 }
 return result;
}

