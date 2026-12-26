// Read-only candidate evidence. Never evaluates candidate modules or grants authority.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {SourceTextModule,SyntheticModule,createContext} from 'node:vm';
import {relativeModuleReferences} from '../writer-b/import-availability.mjs';
import path from 'node:path';
import {createLockedPackageReader} from './package-integrity.mjs';
import {isBuiltin} from 'node:module';
import {validatePreimageApproval} from '../controller/preimage-manifest-contract.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const need=(ok,code)=>{if(!ok)throw Error(code);};
const safe=p=>typeof p==='string'&&/^[A-Za-z0-9_./@-]+$/.test(p)&&!p.startsWith('/')&&p.split('/').every(s=>s&&s!=='.'&&s!=='..');
const modulePath=p=>/\.(?:mjs|js)$/.test(p);
export function collectChangedFiles({base,target,gitBuffer}){
 need(/^[a-f0-9]{40}$/.test(base)&&/^[a-f0-9]{40}$/.test(target)&&base!==target,'INVALID_SOURCE_PINS');
 const raw=gitBuffer(['diff','--name-status','--no-renames','-z',base,target,'--']);
 need(Buffer.isBuffer(raw),'GIT_BYTES_REQUIRED');
 const parts=raw.toString('utf8').split('\0');
 need(parts.pop()===''&&parts.length%2===0&&parts.length>0&&parts.length<=64,'DIFF_SCOPE_INVALID');
 const rows=[],seen=new Set();
 for(let i=0;i<parts.length;i+=2){
  const [change,file]=parts.slice(i,i+2);
  need(['A','M'].includes(change)&&safe(file)&&!seen.has(file.toLowerCase()),'DIFF_CHANGE_UNSUPPORTED');
  seen.add(file.toLowerCase());
  const read=sha=>{const entry=gitBuffer(['ls-tree','-z',sha,'--',file]).toString('utf8');need(/^100(?:644|755) blob [a-f0-9]{40}\t/.test(entry)&&entry.endsWith('\t'+file+'\0'),'SOURCE_NOT_REGULAR_FILE');const b=gitBuffer(['show',sha+':'+file]);need(Buffer.isBuffer(b),'GIT_BYTES_REQUIRED');return b;};
  rows.push({path:file,change,beforeSha256:change==='M'?hash(read(base)):null,afterSha256:hash(read(target))});
 }
 return rows;
}
export function repositoryGit(repoRoot){
 return args=>execFileSync('git',['-C',repoRoot,...args],{encoding:null,maxBuffer:32*1024*1024});
}
// Node's ESM linker validates actual named/default exports and reexports without
// evaluating source. External packages, CJS, TS and computed imports are not
// silently accepted: unsupported dependency types stop this initial gate.
export async function verifyRelativeClosure({files,readTarget,readPackageEntry=null,lockedPackages=null}){
 need(typeof SourceTextModule==='function','VM_MODULES_REQUIRED');
 need(readPackageEntry===null,'UNVERIFIED_PACKAGE_ENTRY_FORBIDDEN');
 const packages=lockedPackages?createLockedPackageReader(lockedPackages):null;
 const context=createContext(Object.create(null)),cache=new Map(),visited=new Set();
 const read=file=>{need(safe(file),'IMPORT_PATH_INVALID');if(file.startsWith('node_modules/'))need(packages,'EXTERNAL_IMPORT_UNVERIFIED');const bytes=file.startsWith('node_modules/')?packages.read(file):readTarget(file);need(Buffer.isBuffer(bytes),'IMPORT_MISSING');return bytes;};
 function load(file){
  if(cache.has(file))return cache.get(file);
  need(cache.size<1024&&modulePath(file),'MODULE_TYPE_UNSUPPORTED');
  const bytes=read(file);
  const mod=new SourceTextModule(new TextDecoder('utf-8',{fatal:true}).decode(bytes),{context,identifier:file});
  cache.set(file,mod);return mod;
 }
 function resolve(from,spec){
  need(spec.startsWith('./')||spec.startsWith('../'),'EXTERNAL_IMPORT_UNVERIFIED');
  need(!/[\\?#\0]/.test(spec),'IMPORT_PATH_INVALID');
  const file=path.posix.normalize(path.posix.join(path.posix.dirname(from),spec));
  need(safe(file),'IMPORT_PATH_INVALID');return file;
 }
 function walk(file){
  if(visited.has(file))return;
  need(visited.size<1024,'IMPORT_SCOPE_LIMIT');visited.add(file);
  const bytes=read(file);load(file);
  for(const dep of relativeModuleReferences(file,bytes))walk(dep);
 }
 for(const row of files){
  if(modulePath(row.path))walk(row.path);
  else need(!/\.(?:ts|mts|cts|cjs|jsx|tsx)$/.test(row.path),'MODULE_TYPE_UNSUPPORTED');
 }
 for(const file of visited){
  const mod=load(file);
  if(mod.status==='unlinked')await mod.link(async(spec,from)=>{
   if(isBuiltin(spec)){
    const key='builtin:'+spec;
    if(!cache.has(key)){
     const ns=await import(spec.startsWith('node:')?spec:'node:'+spec);
     cache.set(key,new SyntheticModule(Object.keys(ns),()=>{}, {context,identifier:key}));
    }
    return cache.get(key);
   }
   if(!spec.startsWith('./')&&!spec.startsWith('../')){
    need(packages,'EXTERNAL_IMPORT_UNVERIFIED');
    const entry=packages.resolve(spec);
    need(typeof entry==='string'&&entry.startsWith('node_modules/')&&safe(entry),'EXTERNAL_IMPORT_UNVERIFIED');
    return load(entry);
   }
   const resolved=resolve(from.identifier,spec);
   if(from.identifier.startsWith('node_modules/')){
    const parts=from.identifier.split('/');const root=parts.slice(0,parts[1].startsWith('@')?3:2).join('/')+'/';
    need(resolved.startsWith(root),'PACKAGE_IMPORT_ESCAPE');
   }
   return load(resolved);
  });
  need(mod.status==='linked','IMPORT_LINK_FAILED');
 }
 return {status:'PASS',checkedModules:visited.size,missing:0,executionAuthorized:false,evidenceLevel:'LITERAL_RELATIVE_ESM_LINK_ONLY'};
}

 // Only validates supplied bytes; approval must come from the existing owner route.
export function validatePreimageCandidate(bytes,manifestPath){
 return validatePreimageApproval(bytes,{expectedSha256:hash(bytes),manifestPath});
}

 // Draft generation does not attest owner approval or operational preimage.
export function buildPreimageCandidate({rows,manifestPath}){
 const manifest={schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',files:rows.map(({path,change})=>({path,change})),allowOtherPaths:false};
 const bytes=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
 validatePreimageCandidate(bytes,manifestPath);
 return {bytes,sha256:hash(bytes),executionAuthorized:false};
}
export async function buildNativeEffectCandidate({rows,target,preimage}){
 const {validateNativeCoreEffect}=await import('../writer-b/native-core-release.mjs');
 const effect={schema:'ZGMINI_WRITER_NATIVE_CORE_EFFECT_V1',mode:'ACTIVATE',sourceRepository:'ansqhd5774-Choi/zgmini',candidateSourceSha:target,preimageIssueNumber:preimage.issueNumber,preimageRequestId:preimage.requestId,preimageManifestPath:preimage.manifestPath,preimageManifestSha256:preimage.manifestSha256,preimageExecutionSha:preimage.executionSha,files:rows.map(({path,change,afterSha256,insertions,candidateSha256})=>{
  const composite=insertions!==undefined||candidateSha256!==undefined;
  if(composite)need(change==='M'&&Array.isArray(insertions)&&/^[a-f0-9]{64}$/.test(candidateSha256??''),'NATIVE_EFFECT_COMPOSITE_SCOPE_INVALID');
  return {path,change,afterSha256,...(composite?{insertions,candidateSha256}:{})};
 })};
 validateNativeCoreEffect(effect);
 const bytes=Buffer.from(JSON.stringify(effect,null,2)+'\n');
 return {bytes,sha256:hash(bytes),executionAuthorized:false};
}
 // Explicit required keys from reviewed environment delta; never inspect real secrets.
export function verifyFixtureKeys({requiredKeys,fixtureKeys}){
 need(Array.isArray(requiredKeys)&&Array.isArray(fixtureKeys)&&[...requiredKeys,...fixtureKeys].every(k=>typeof k==='string'&&/^[A-Z][A-Z0-9_]*$/.test(k)),'FIXTURE_KEY_CONTRACT');
 const missing=[...new Set(requiredKeys)].filter(k=>!fixtureKeys.includes(k));
 need(missing.length===0,'FIXTURE_KEYS_MISSING');
 return {status:'PASS',checkedKeys:new Set(requiredKeys).size,executionAuthorized:false};
}

export const SCHEDULED_FIXTURE_PATH='scripts/check-candidate-writer-scheduled-r3.mjs';
// Bounded literal-access audit, not a general JavaScript dataflow proof.
export function extractLiteralEnvironmentKeys(source){
 need(typeof source==='string','ENV_SOURCE_REQUIRED');
 const keys=new Set();
 for(const m of source.matchAll(/\b(?:process\.env|env)\s*(?:\.\s*([A-Z][A-Z0-9_]*)|\[\s*['"]([A-Z][A-Z0-9_]*)['"]\s*\])/g))keys.add(m[1]??m[2]);
 for(const m of source.matchAll(/\{([^{}]+)\}\s*=\s*(?:process\.env|env)\b/g)){
  for(const field of m[1].split(',')){
   const key=field.trim().match(/^([A-Z][A-Z0-9_]*)(?:\s*[:=].*)?$/);
   need(key,'ENV_DESTRUCTURING_UNVERIFIED');keys.add(key[1]);
  }
 }
 for(const m of source.matchAll(/\b(?:process\.env|env)\s*\[([^\]]+)\]/g)){
  need(/^\s*['"][A-Z][A-Z0-9_]*['"]\s*$/.test(m[1]),'ENV_COMPUTED_ACCESS_UNVERIFIED');
 }
 return [...keys].sort();
}
export function verifyScheduledFixtureDelta({rows,readBase,readTarget}){
 const required=new Set();
 for(const row of rows){
 if(row.path===SCHEDULED_FIXTURE_PATH||!/\.(?:mjs|js|ts|mts|cjs)$/.test(row.path))continue;
 const after=readTarget(row.path),before=row.change==='M'?readBase(row.path):Buffer.from('');
 need(Buffer.isBuffer(after)&&Buffer.isBuffer(before),'ENV_SOURCE_REQUIRED');
 const old=new Set(extractLiteralEnvironmentKeys(before.toString('utf8')));
 for(const k of extractLiteralEnvironmentKeys(after.toString('utf8')))if(!old.has(k)&&/(?:KEY|TOKEN|SECRET|PASSWORD)/.test(k))required.add(k);
 }
 const fixture=readTarget(SCHEDULED_FIXTURE_PATH);
 need(Buffer.isBuffer(fixture),'SCHEDULED_FIXTURE_MISSING');
 const match=fixture.toString('utf8').match(/\bconfig\.vars\s*=\s*\{([^{}]*)\}/g);
 need(match?.length===1,'SCHEDULED_FIXTURE_UNRECOGNIZED');
 const body=match[0].slice(match[0].indexOf('{')+1,-1);
 const keys=[];
 for(const entry of body.split(',').filter(x=>x.trim())){
 const m=entry.match(/^\s*([A-Z][A-Z0-9_]*)\s*:\s*['"]local-fixture-not-a-key['"]\s*$/);
 need(m,'SCHEDULED_FIXTURE_UNRECOGNIZED');keys.push(m[1]);
 }
 return {...verifyFixtureKeys({requiredKeys:[...required],fixtureKeys:keys}),fixtureSha256:hash(fixture),evidenceLevel:'NEW_LITERAL_CREDENTIAL_KEYS_ONLY'};
}
