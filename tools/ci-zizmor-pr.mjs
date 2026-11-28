// GitHub Actions security audit (source-only) on the existing isolated Windows CI.
// Public MIT tool zizmorcore/zizmor v1.33.1, official x64 Windows release.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {changedFiles} from './c996-source-checks.mjs';
import {assessPublicSourceCi} from './public-source-ci-guard.mjs';
import {verifyPublicMergeCheckout,publicMergeChangedPaths} from './public-ci-merge-tree.mjs';

export const ZIZMOR_VERSION='1.33.1';
export const ZIZMOR_ZIP_SHA256='f02ebeedf651da468b4de19d31f0609050af74e11be41dc46d82e355cf44f68b';
const URL='https://github.com/zizmorcore/zizmor/releases/download/v1.33.1/zizmor-x86_64-pc-windows-msvc.zip';
export const ZIZMOR_LINUX_SHA256='3e6a301c7a820a2501915f5a9de8c0486da82bdec7965f068477538a98743d43';
const LINUX_URL='https://github.com/zizmorcore/zizmor/releases/download/v1.33.1/zizmor-x86_64-unknown-linux-gnu.tar.gz';
export function selectZizmorRelease(env,event,platform=process.platform,arch=process.arch){
 if(env?.RUNNER_OS==='Windows'&&platform==='win32'&&arch==='x64')
  return {url:URL,sha256:ZIZMOR_ZIP_SHA256,archive:'zizmor.zip',curl:'curl.exe',tar:'tar.exe',platform};
 if(env?.RUNNER_OS==='Linux'&&env.RUNNER_ARCH==='X64'&&platform==='linux'&&arch==='x64'&&assessPublicSourceCi({event,env}).status==='PASS')
  return {url:LINUX_URL,sha256:ZIZMOR_LINUX_SHA256,archive:'zizmor.tar.gz',curl:'curl',tar:'tar',platform};
 throw Error('ZIZMOR_ISOLATED_PR_REQUIRED');
}


export function selectChangedActionFiles(paths,exists=fs.existsSync){
 if(!Array.isArray(paths))throw Error('ZIZMOR_CHANGED_SCOPE_UNVERIFIED');
 return [...new Set(paths)].filter(p=>
   typeof p==='string'&&!p.includes('..')&&
   (/^\.github\/workflows\/[\w.-]+\.ya?ml$/.test(p)||
    /^\.github\/actions\/[\w./-]+\/action\.ya?ml$/.test(p))&&
   exists(p)).sort();
}
export function verifyZizmorArchive(content,expected=ZIZMOR_ZIP_SHA256){
 const hash=crypto.createHash('sha256').update(content).digest('hex');
 if(hash!==expected)throw Error('ZIZMOR_ARCHIVE_SHA256_MISMATCH');
 return true;
}
// Print only validated rule identifiers when a strict offline audit fails.
// Never expose the original findings, source excerpts, files or matched literals.
export function summarizeZizmorRuleIds(stdout,stderr){
 const texts=[stdout,stderr];
 if(texts.some(t=>typeof t!=='string'||t.length>8*1024*1024))
   return [];
 const ids=new Set();
 for(const source of texts){
  for(const match of source.matchAll(/(?:^|\n)\s*(?:error|warning|note|info)\[([A-Za-z][A-Za-z0-9._-]{0,127})\]/gi)){
   if(ids.size>=64)break;
   ids.add(match[1]);
  }
 }
 return [...ids].sort();
}

// Extract only rule identity and validated repository-relative source locations.
// Never copy SARIF/JSON messages, snippets, or feature text into Actions logs.
const SAFE_REPO_PATH=/^[A-Za-z0-9._/-]{1,240}$/;
// When a finding's location is unsafe or incomplete, retain only its validated rule ID.
// This keeps diagnostics useful without logging file paths, excerpts, descriptions or literals.
export function classifyZizmorJsonStreams(...streams){
 return streams.map(source=>{
  if(typeof source!=='string'||!source.length)return 'empty';
  if(source.length>8*1024*1024)return 'oversized';
  let rows;try{rows=JSON.parse(source);}catch{return 'non-json';}
  if(!Array.isArray(rows))return 'non-array-json';
  if(rows.length>1000)return 'oversized-array';
  if(rows.every(x=>typeof x?.ident==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(x.ident)))return 'array-valid';
  return 'array-invalid-rule-id';
 });
}

export function summarizeZizmorJsonRuleIds(...streams){
 const ids=new Set();let parsed=false;
 for(const source of streams){
  if(typeof source!=='string'||!source.length||source.length>8*1024*1024)continue;
  let rows;try{rows=JSON.parse(source);}catch{continue;}
  if(!Array.isArray(rows)||rows.length>1000)continue;
  const local=new Set();let valid=true;
  for(const finding of rows){
   const id=finding?.ident;
   if(typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id)){
    valid=false;break;
   }
   local.add(id);
  }
  if(valid){parsed=true;for(const id of local)ids.add(id);}
 }
 if(!parsed)throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
 return [...ids].sort();
}

export function summarizeZizmorSarifRuleIds(stdout){
 if(typeof stdout!=='string'||stdout.length>8*1024*1024)
  throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
 let doc;try{doc=JSON.parse(stdout);}catch{throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');}
 if(doc?.version!=='2.1.0'||!Array.isArray(doc.runs)||doc.runs.length>16)
  throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
 const ids=new Set();let count=0;
 for(const run of doc.runs){
  if(!Array.isArray(run?.results)||run.results.length>1000)
   throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
  for(const result of run.results){
   count++;
   const id=result?.ruleId;
   if(count>1000||typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(id))
    throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
   ids.add(id);
  }
 }
 return [...ids].sort();
}

export function summarizeZizmorFindings(stdout){
 if(typeof stdout!=='string'||stdout.length>8*1024*1024)
  throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
 let rows;try{rows=JSON.parse(stdout);}catch{throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');}
 if(!Array.isArray(rows)||rows.length>1000)throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
 const out=[];
 for(const finding of rows){
  const ruleId=finding?.ident;
  if(typeof ruleId!=='string'||!/^[a-z][a-z0-9-]{0,79}$/.test(ruleId))
   throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
  const locs=Array.isArray(finding.locations)?finding.locations:[];
  const primary=locs.find(x=>x?.symbolic?.kind==='Primary')??locs[0];
  const rawPath=primary?.symbolic?.key?.Local?.verbatim_path;
  const row=primary?.concrete?.location?.start_point?.row;
  const file=typeof rawPath==='string'&&rawPath.startsWith('./')?rawPath.slice(2):rawPath;
  if(typeof file!=='string'||!SAFE_REPO_PATH.test(file)||file.startsWith('/')||
     file.split('/').some(part=>!part||part==='.'||part==='..')||
     !Number.isSafeInteger(row)||row<0)
   throw Error('ZIZMOR_FINDING_METADATA_UNSAFE');
  out.push({ruleId,file,line:row+1});
 }
 return [...new Map(out.map(x=>[JSON.stringify([x.ruleId,x.file,x.line]),x])).values()]
  .sort((a,b)=>a.file.localeCompare(b.file)||a.line-b.line||a.ruleId.localeCompare(b.ruleId));
}

function run(cmd,args){
 const p=spawnSync(cmd,args,{windowsHide:true,stdio:'pipe',encoding:'utf8',
   timeout:120000,maxBuffer:8*1024*1024});
 if(p.error||p.status!==0)throw Error('ZIZMOR_SETUP_FAILED');
}
export async function auditChangedActions(){
 if(process.env.GITHUB_REPOSITORY!=='ansqhd5774-Choi/zgmini-pc-control'
   ||process.env.GITHUB_EVENT_NAME!=='pull_request'
   ||!process.env.RUNNER_TEMP)throw Error('ZIZMOR_ISOLATED_PR_REQUIRED');
 const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
 const release=selectZizmorRelease(process.env,event);
 const mergeRange=release.platform==='linux'?verifyPublicMergeCheckout(event,process.env):null;
 const changed=await changedFiles();
 const files=selectChangedActionFiles(mergeRange?publicMergeChangedPaths(mergeRange,changed):changed);
 if(!files.length){console.log('ZIZMOR_NO_CHANGED_WORKFLOWS');return;}
 const folder=fs.mkdtempSync(path.join(process.env.RUNNER_TEMP,'zgmini-zizmor-'));
 try{
   const archive=path.join(folder,release.archive);
   run(release.curl,['--fail','--location','--silent','--show-error',
     '--max-time','90','--output',archive,release.url]);
   verifyZizmorArchive(fs.readFileSync(archive),release.sha256);
   run(release.tar,['-xf',archive,'-C',folder]);
   const binaries=fs.readdirSync(folder,{recursive:true})
     .map(relative=>path.join(folder,relative))
     .filter(file=>path.basename(file)===(release.platform==='win32'?'zizmor.exe':'zizmor')&&fs.lstatSync(file).isFile());
   if(binaries.length!==1)throw Error('ZIZMOR_BINARY_MISSING');
   const exe=binaries[0];
   // Only modified CI configuration; no token, API call, or source leakage.
   const audit=spawnSync(exe,['--offline','--strict-collection',
      '--min-severity=medium','--min-confidence=high','--color=never','--format=json-v1',...files],{
     cwd:process.cwd(),windowsHide:true,stdio:'pipe',encoding:'utf8',
     timeout:120000,maxBuffer:8*1024*1024});
   // Avoid echoing potentially sensitive action YAML excerpts or literals.
   if(audit.error||audit.status!==0){
     let findings=[],jsonRuleIds=[];
     try{findings=summarizeZizmorFindings(audit.stdout??'');}catch{
       try{jsonRuleIds=summarizeZizmorJsonRuleIds(audit.stdout??'',audit.stderr??'');}catch{}
     }
     if(findings.length){
       console.log('ZIZMOR_FINDING_METADATA_ONLY count='+findings.length+
         ' findings='+findings.map(x=>x.ruleId+'@'+x.file+':'+x.line).join(','));
     }else if(jsonRuleIds.length){
       console.log('ZIZMOR_FINDING_RULE_IDS='+jsonRuleIds.join(','));
     }else{
       let ids=summarizeZizmorRuleIds(audit.stdout??'',audit.stderr??'');
       if(!ids.length){
         const plain=spawnSync(exe,['--offline','--strict-collection',
           '--min-severity=medium','--min-confidence=high','--color=never',
           '--format=plain',...files],{
             cwd:process.cwd(),windowsHide:true,stdio:'pipe',encoding:'utf8',
             timeout:120000,maxBuffer:8*1024*1024});
         ids=summarizeZizmorRuleIds(plain.stdout??'',plain.stderr??'');
         console.log('ZIZMOR_PLAIN_DIAGNOSTIC_STATUS='+
           String(plain.error?'EXEC':(plain.status??'UNKNOWN')));
         const plainIds=ids;
         if(!plainIds.length){
           const sarif=spawnSync(exe,['--offline','--strict-collection',
             '--min-severity=medium','--min-confidence=high','--color=never',
             '--format=sarif',...files],{
               cwd:process.cwd(),windowsHide:true,stdio:'pipe',encoding:'utf8',
               timeout:120000,maxBuffer:8*1024*1024});
           let sarifIds=[];
           try{sarifIds=summarizeZizmorSarifRuleIds(sarif.stdout??'');}catch{}
           if(sarifIds.length){ids=sarifIds;console.log('ZIZMOR_DIAGNOSTIC_SOURCE=SARIF');}
           console.log('ZIZMOR_SARIF_DIAGNOSTIC_STATUS='+
             String(sarif.error?'EXEC':(sarif.status??'UNKNOWN')));
           if(!ids.length){
             const perFile=[];
             for(const file of files.slice(0,100)){
               if(typeof file!=='string'||!SAFE_REPO_PATH.test(file)||file.startsWith('/')||
                  file.split('/').some(part=>!part||part==='.'||part==='..'))continue;
               const one=spawnSync(exe,['--offline','--strict-collection',
                 '--min-severity=medium','--min-confidence=high','--color=never',
                 '--format=json-v1',file],{
                   cwd:process.cwd(),windowsHide:true,stdio:'pipe',encoding:'utf8',
                   timeout:120000,maxBuffer:8*1024*1024});
               let oneIds=[];
               try{oneIds=summarizeZizmorJsonRuleIds(one.stdout??'',one.stderr??'');}
               catch{oneIds=summarizeZizmorRuleIds(one.stdout??'',one.stderr??'');}
               const status=one.error?'EXEC':String(one.status??'UNKNOWN');
               perFile.push(file+':'+status+(oneIds.length?'#'+oneIds.join(','):''));
             }
             console.log('ZIZMOR_PER_FILE_SUMMARY='+perFile.join('|'));
           }
         }
         const streams=classifyZizmorJsonStreams(audit.stdout??'',audit.stderr??'');
         console.log('ZIZMOR_JSON_STREAMS stdout='+streams[0]+' stderr='+streams[1]);
       }
       console.log(ids.length?'ZIZMOR_FINDING_RULE_IDS='+ids.join(','):
         'ZIZMOR_FINDING_RULE_IDS_UNAVAILABLE');
     }
     throw Error('ZIZMOR_ACTION_SECURITY_FAILED_'+String(audit.status??'EXEC'));
   }
   console.log('PASS: zizmor audited '+files.length+' modified workflow/action file(s).');
 }finally{
   fs.rmSync(folder,{recursive:true,force:true});
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(fileURLToPath(import.meta.url))){
 auditChangedActions().catch(e=>{console.error(e.message);process.exitCode=1;});
}
