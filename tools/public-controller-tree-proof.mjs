// Pure source proof only. The caller must independently authenticate the approved
// immutable Git revision and provide its complete tree and raw blob bytes.
// Never use host.json as the source of expected hashes or authorize execution here.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {INSTALLABLE_FILES,deployableControllerTreePaths,manifestFingerprint,validateControllerSelectivePin,prepareControllerUpdateRequest,validateUpdateRequest,validateControllerOnlyInstallDelta,CONTROL_ACTOR} from './maintenance-contract.mjs';
const sha40=/^[a-f0-9]{40}$/;
const sha256=/^[a-f0-9]{64}$/;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export function buildControllerTreeProof({sourceSha,tree,readBlob}={}){
 if(typeof sourceSha!=='string'||!sha40.test(sourceSha)||!Array.isArray(tree)||tree.length>256||typeof readBlob!=='function')throw Error('TREE_PROOF_INPUT');
 const paths=deployableControllerTreePaths(tree.map(x=>x?.path));
 const files=Object.create(null);
 for(const rel of paths){
  const entry=tree.find(x=>x.path===rel);
  if(entry.type!=='blob'||!['100644','100755'].includes(entry.mode)||!sha40.test(entry.sha??''))throw Error('TREE_PROOF_ENTRY');
  const bytes=readBlob(entry.sha);
  if(!Buffer.isBuffer(bytes)||bytes.length>4*1024*1024)throw Error('TREE_PROOF_BYTES');
  const gitHash=createHash('sha1').update('blob '+bytes.length+'\\0'.replace('\\0','\0')).update(bytes).digest('hex');
  if(gitHash!==entry.sha)throw Error('TREE_PROOF_BLOB_MISMATCH');
  files[rel]=digest(bytes);
 }
 for(const rel of INSTALLABLE_FILES)if(!Object.hasOwn(files,rel))throw Error('TREE_PROOF_REQUIRED_FILE');
 return {sourceSha,files};
}
export function matchesControllerTreeProof(proof,host){
 if(!proof||!sha40.test(proof.sourceSha??'')||host?.controllerSourceSha!==proof.sourceSha)return false;
 const a=proof.files,b=host.controllerFiles;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)||Array.isArray(b))return false;
 const keys=Object.keys(a);
 return INSTALLABLE_FILES.every(k=>Object.hasOwn(a,k))&&keys.length===Object.keys(b).length&&keys.every(k=>typeof a[k]==='string'&&sha256.test(a[k])&&Object.hasOwn(b,k)&&b[k]===a[k]);
}

/** Read immutable objects from an existing trusted Git checkout.
 * This proves object contents, not approval lineage. No fetch or candidate execution.
 */
export function readControllerGitTreeProof({sourceSha,git}={}){
 if(typeof sourceSha!=='string'||!sha40.test(sourceSha)||typeof git!=='function')throw Error('GIT_PROOF_INPUT');
 const commit=git(['rev-parse','--verify',sourceSha+'^{commit}']);
 if(!Buffer.isBuffer(commit)||commit.toString('ascii').trim()!==sourceSha)throw Error('GIT_PROOF_COMMIT');
 const listing=git(['ls-tree','-r','-z','--full-tree',sourceSha,'--','controller','config']);
 if(!Buffer.isBuffer(listing)||listing.length>1024*1024||listing.at(-1)!==0)throw Error('GIT_PROOF_LISTING');
 const tree=listing.toString('utf8').slice(0,-1).split('\0').map(line=>{
  const m=/^([0-7]{6}) (blob|commit|tree) ([a-f0-9]{40})\t([^\r\n\t]+)$/.exec(line);
  if(!m)throw Error('GIT_PROOF_ENTRY');
  return {mode:m[1],type:m[2],sha:m[3],path:m[4]};
 });
 return buildControllerTreeProof({sourceSha,tree,readBlob:sha=>git(['cat-file','blob',sha])});
}

/** Read-only selective approval evidence. Caller supplies a trusted Main commit,
 * Git object port (replacement objects disabled), and authenticated PR metadata.
 * Does not create a maintenance request or authorize host execution.
 */
export function verifySelectiveControllerApproval({sourceSha,mainSha,git,pr}={}){
 const fail=()=>{throw Error('SELECTIVE_APPROVAL_PROOF');};
 if(![sourceSha,mainSha,pr?.merge_commit_sha].every(x=>typeof x==='string'&&sha40.test(x))||
    typeof git!=='function'||pr?.merged!==true||pr.base?.ref!=='main'||
    pr.base?.repo?.full_name!=='ansqhd5774-Choi/zgmini-pc-control'||
    !Number.isSafeInteger(pr.number)||pr.number<1)fail();
 const ancestor=(a,b)=>{
  const out=git(['merge-base','--is-ancestor',a,b]);
  if(!Buffer.isBuffer(out)||out.length!==0)fail();
 };
 const read=(rev,path)=>{
  const bytes=git(['show',rev+':'+path]);
  if(!Buffer.isBuffer(bytes)||bytes.length===0||bytes.length>32768)fail();
  return JSON.parse(bytes.toString('utf8'));
 };
 ancestor(pr.merge_commit_sha,mainSha);
 const manifest=read(mainSha,'approvals/controller-updates/'+sourceSha+'.json');
 if(manifest.schema!=='ZGMINI_PC_UPDATE_V1'||manifest.targetSha!==sourceSha||
    !sha40.test(manifest.installedSha??'')||manifest.installedSha===sourceSha||
    manifest.purpose!=='pc-controller-maintenance'||manifest.controllerOnlyInstall!==true||
    manifest.approval?.grade!=='B'||manifest.approval.scope!=='PC_CONTROL_CONTROLLER_UPDATE'||
    manifest.approval.ref!=='https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/'+pr.number||
    manifest.selectiveSource?.schema!=='ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1'||
    !sha40.test(manifest.selectiveSource.mainSha??'')||!Array.isArray(manifest.selectiveSource.customPaths)||
    manifest.checks?.status!=='PASS'||manifest.checks.targetSha!==sourceSha)fail();
 const fingerprint=manifestFingerprint(manifest.allowFiles);
 if(fingerprint.sha256!==manifest.checks.manifestSha256)fail();
 const normalized={...manifest,selectiveSource:{...manifest.selectiveSource,customPaths:[...manifest.selectiveSource.customPaths].sort()}};
 const pinPath='approvals/controller-selective-targets/'+sourceSha+'.json';
 validateControllerSelectivePin(normalized,read(mainSha,pinPath));
 validateControllerSelectivePin(normalized,read(pr.merge_commit_sha,pinPath));
 ancestor(manifest.selectiveSource.mainSha,mainSha);
 ancestor(manifest.installedSha,sourceSha);
 const delta=git(['diff','--name-only','-z',manifest.installedSha,sourceSha,'--']);
 if(!Buffer.isBuffer(delta)||delta.at(-1)!==0)fail();
 const changed=delta.toString('utf8').slice(0,-1).split('\0').sort();
 if(JSON.stringify(changed)!==JSON.stringify(fingerprint.files.map(x=>x.path).sort()))fail();
 const proof=readControllerGitTreeProof({sourceSha,git});
 for(const item of fingerprint.files){
  if(proof.files[item.path]!==item.sha256)fail();
  if(!normalized.selectiveSource.customPaths.includes(item.path)){
   const bytes=git(['show',normalized.selectiveSource.mainSha+':'+item.path]);
   if(!Buffer.isBuffer(bytes)||digest(bytes)!==item.sha256)fail();
  }
 }
 return {proof,approvalMergeSha:pr.merge_commit_sha,mainSha,executionAuthorized:false};
}

/** Ordinary controller-only maintenance proof, using the existing approved
 * manifest schema and independently authenticated Main/PR/Git inputs.
 * Historical infrastructure-bearing updates remain outside this narrow reader.
 */
export function verifyStandardControllerApproval({sourceSha,mainSha,git,pr}={}){
 const fail=()=>{throw Error('STANDARD_APPROVAL_PROOF');};
 if(![sourceSha,mainSha,pr?.merge_commit_sha].every(x=>typeof x==='string'&&sha40.test(x))||
    typeof git!=='function'||pr?.merged!==true||pr.base?.ref!=='main'||
    pr.base?.repo?.full_name!=='ansqhd5774-Choi/zgmini-pc-control'||
    !Number.isSafeInteger(pr.number)||pr.number<1)fail();
 const ancestor=(a,b)=>{
  const out=git(['merge-base','--is-ancestor',a,b]);
  if(!Buffer.isBuffer(out)||out.length!==0)fail();
 };
 ancestor(sourceSha,mainSha);
 ancestor(pr.merge_commit_sha,sourceSha);
 const bytes=git(['show',mainSha+':approvals/controller-updates/'+sourceSha+'.json']);
 if(!Buffer.isBuffer(bytes)||bytes.length===0||bytes.length>32768)fail();
 const raw=JSON.parse(bytes.toString('utf8'));
 if(raw.targetSha!==sourceSha||raw.controllerOnlyInstall!==true||raw.selectiveSource||
    raw.infrastructureEvidence||raw.approval?.ref!=='https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/'+pr.number)fail();
 // Build an in-memory schema-validation envelope only; never publish or run it.
 const request=prepareControllerUpdateRequest(bytes,{installedSha:raw.installedSha});
 const {manifest}=validateUpdateRequest(request,bytes,{actor:CONTROL_ACTOR,installedSha:raw.installedSha});
 ancestor(manifest.installedSha,sourceSha);
 const delta=git(['diff','--name-only','-z',manifest.installedSha,sourceSha,'--']);
 if(!Buffer.isBuffer(delta)||delta.at(-1)!==0)fail();
 validateControllerOnlyInstallDelta(delta.toString('utf8').slice(0,-1).split('\0'),manifest.allowFiles);
 const proof=readControllerGitTreeProof({sourceSha,git});
 for(const item of manifest.allowFiles)if(proof.files[item.path]!==item.sha256)fail();
 return {proof,approvalMergeSha:pr.merge_commit_sha,mainSha,executionAuthorized:false};
}

/** Compare installed bytes with an independently authenticated source proof.
 * The caller must establish proof provenance before calling. No execution,
 * installation, new trust pin, or operational authorization is performed here.
 */
export function verifyInstalledControllerProof({root,proof}={}){
 if(typeof root!=='string'||!path.isAbsolute(root)||!proof?.files||
    typeof proof.files!=='object'||Array.isArray(proof.files))throw Error('INSTALLED_PROOF_INPUT');
 const directory=path.resolve(root),keys=Object.keys(proof.files);
 if(keys.length>256||deployableControllerTreePaths(keys).length!==keys.length||
    !keys.every(k=>typeof proof.files[k]==='string'&&sha256.test(proof.files[k])))throw Error('INSTALLED_PROOF_INVENTORY');
 const safeDirectory=dir=>{
  for(let cursor=dir;;cursor=path.dirname(cursor)){
   const st=fs.lstatSync(cursor);
   if(!st.isDirectory()||st.isSymbolicLink())throw Error('INSTALLED_PROOF_PATH_ALIAS');
   if(path.dirname(cursor)===cursor)break;
  }
  if(path.resolve(fs.realpathSync(dir))!==dir)throw Error('INSTALLED_PROOF_PATH_ALIAS');
 };
 const stable=(a,b)=>a.isFile()&&b.isFile()&&!a.isSymbolicLink()&&!b.isSymbolicLink()&&
  a.nlink===1&&b.nlink===1&&['dev','ino','size','mtimeMs','ctimeMs'].every(k=>a[k]===b[k]);
 const read=(rel,limit)=>{
  const file=path.join(directory,rel);
  safeDirectory(path.dirname(file));
  const before=fs.lstatSync(file);
  if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||
     before.size<1||before.size>limit)throw Error('INSTALLED_PROOF_FILE_UNTRUSTED');
  const fd=fs.openSync(file,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW??0));
  try{
   const opened=fs.fstatSync(fd);
   if(!stable(before,opened))throw Error('INSTALLED_PROOF_FILE_CHANGED');
   const bytes=Buffer.alloc(opened.size);
   let offset=0;
   while(offset<bytes.length){
    const n=fs.readSync(fd,bytes,offset,bytes.length-offset,null);
    if(!n)throw Error('INSTALLED_PROOF_FILE_CHANGED');
    offset+=n;
   }
   if(!stable(opened,fs.fstatSync(fd))||!stable(opened,fs.lstatSync(file)))
    throw Error('INSTALLED_PROOF_FILE_CHANGED');
   safeDirectory(path.dirname(file));
   return bytes;
  }finally{fs.closeSync(fd);}
 };
 const hostBytes=read('host.json',131072);
 const host=JSON.parse(hostBytes.toString('utf8'));
 if(host?.schema!=='ZGMINI_PC_HOST_V1'||!matchesControllerTreeProof(proof,host))
  throw Error('INSTALLED_PROOF_HOST_MISMATCH');
 for(const rel of keys)if(digest(read(rel,4*1024*1024))!==proof.files[rel])
  throw Error('INSTALLED_PROOF_BYTES_MISMATCH');
 if(!hostBytes.equals(read('host.json',131072)))throw Error('INSTALLED_PROOF_HOST_CHANGED');
 return {sourceSha:proof.sourceSha,filesVerified:keys.length,executionAuthorized:false,operationalWrites:0};
}

/** Serialize verified source evidence for the existing maintenance transaction.
 * The digest must be retained by an independently trusted publisher; a digest
 * supplied alongside the envelope by the installed Controller is not trust.
 */
export function encodeControllerProofEvidence(result){
 const {proof,mainSha,approvalMergeSha}=result??{};
 if(![proof?.sourceSha,mainSha,approvalMergeSha].every(x=>typeof x==='string'&&sha40.test(x))||
    result.executionAuthorized!==false||!proof.files||typeof proof.files!=='object'||Array.isArray(proof.files))
  throw Error('CONTROLLER_EVIDENCE_INPUT');
 const keys=Object.keys(proof.files).sort();
 if(keys.length>256||deployableControllerTreePaths(keys).length!==keys.length||
    !INSTALLABLE_FILES.every(k=>Object.hasOwn(proof.files,k))||
    !keys.every(k=>typeof proof.files[k]==='string'&&sha256.test(proof.files[k])))
  throw Error('CONTROLLER_EVIDENCE_INVENTORY');
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_PUBLIC_CONTROLLER_SOURCE_PROOF_V1',
  sourceSha:proof.sourceSha,mainSha,approvalMergeSha,files:Object.fromEntries(keys.map(k=>[k,proof.files[k]]))})+'\n');
 return {bytes,sha256:digest(bytes)};
}

/** Decode only against a digest and identity already authenticated outside the
 * installed Controller. This is transport validation, not a trust publisher.
 */
export function decodeControllerProofEvidence({bytes,expectedSha256,expectedSourceSha}={}){
 if(!Buffer.isBuffer(bytes)||bytes.length<2||bytes.length>131072||
    typeof expectedSha256!=='string'||!sha256.test(expectedSha256)||
    typeof expectedSourceSha!=='string'||!sha40.test(expectedSourceSha)||
    digest(bytes)!==expectedSha256)throw Error('CONTROLLER_EVIDENCE_DIGEST');
 const e=JSON.parse(bytes.toString('utf8'));
 if(e?.schema!=='ZGMINI_PUBLIC_CONTROLLER_SOURCE_PROOF_V1'||e.sourceSha!==expectedSourceSha)
  throw Error('CONTROLLER_EVIDENCE_IDENTITY');
 const result={proof:{sourceSha:e.sourceSha,files:e.files},mainSha:e.mainSha,
  approvalMergeSha:e.approvalMergeSha,executionAuthorized:false};
 if(!encodeControllerProofEvidence(result).bytes.equals(bytes))throw Error('CONTROLLER_EVIDENCE_CANONICAL');
 return result;
}

/** Prepare evidence after the existing approval PR has merged. Do not change
 * the two-file approval publication contract or require a second approval.
 * The caller authenticates Main, PR metadata and Git object access independently.
 */
export function prepareApprovedControllerEvidence({sourceSha,mainSha,git,pr}={}){
 if(![sourceSha,mainSha].every(x=>typeof x==='string'&&sha40.test(x))||typeof git!=='function')
  throw Error('APPROVED_EVIDENCE_INPUT');
 const raw=git(['show',mainSha+':approvals/controller-updates/'+sourceSha+'.json']);
 if(!Buffer.isBuffer(raw)||raw.length<2||raw.length>32768)throw Error('APPROVED_EVIDENCE_MANIFEST');
 const manifest=JSON.parse(raw.toString('utf8'));
 if(manifest?.targetSha!==sourceSha)throw Error('APPROVED_EVIDENCE_TARGET');
 const verify=manifest.selectiveSource?verifySelectiveControllerApproval:verifyStandardControllerApproval;
 const result=verify({sourceSha,mainSha,git,pr});
 return {...encodeControllerProofEvidence(result),sourceSha,mainSha,
  approvalMergeSha:result.approvalMergeSha,executionAuthorized:false,operationalWrites:0};
}

/** Existing authenticated GitHub read port + immutable local Git objects.
 * No fetch, checkout, publication or host access. Missing objects are a
 * source acquisition failure, not a Controller failure.
 */
export async function readApprovedControllerEvidence({sourceSha,getJson,git}={}){
 if(typeof sourceSha!=='string'||!sha40.test(sourceSha)||typeof getJson!=='function'||typeof git!=='function')
  throw Error('APPROVED_SOURCE_INPUT');
 const base='repos/ansqhd5774-Choi/zgmini-pc-control';
 const branch=await getJson(base+'/branches/main');
 const mainSha=branch?.commit?.sha;
 if(branch?.name!=='main'||typeof mainSha!=='string'||!sha40.test(mainSha))
  throw Error('APPROVED_SOURCE_MAIN');
 let local;try{local=git(['rev-parse','--verify',mainSha+'^{commit}']);}
 catch{throw Error('APPROVED_SOURCE_LOCAL_MAIN');}
 if(!Buffer.isBuffer(local)||local.toString('ascii').trim()!==mainSha)
  throw Error('APPROVED_SOURCE_LOCAL_MAIN');
 const bytes=git(['show',mainSha+':approvals/controller-updates/'+sourceSha+'.json']);
 if(!Buffer.isBuffer(bytes)||bytes.length<2||bytes.length>32768)throw Error('APPROVED_SOURCE_MANIFEST');
 const manifest=JSON.parse(bytes.toString('utf8'));
 const match=/^https:\/\/github\.com\/ansqhd5774-Choi\/zgmini-pc-control\/pull\/([1-9][0-9]*)$/.exec(manifest?.approval?.ref??'');
 if(manifest?.targetSha!==sourceSha||!match||!Number.isSafeInteger(Number(match[1])))
  throw Error('APPROVED_SOURCE_REFERENCE');
 const number=Number(match[1]),pr=await getJson(base+'/pulls/'+number);
 if(pr?.number!==number||pr?.base?.repo?.id!==1442936296||pr?.base?.repo?.owner?.id!==327938088)
  throw Error('APPROVED_SOURCE_REPOSITORY');
 return prepareApprovedControllerEvidence({sourceSha,mainSha,git,pr});
}

// Read-only executable adapter. Run only from a trusted source checkout,
// with the existing authenticated gh session. No candidate code is imported.
export async function approvedEvidenceFromCli(args,{cwd=process.cwd(),run=execFileSync}={}){
 if(!Array.isArray(args)||args.length!==2||args[0]!=='--source-sha'||!sha40.test(args[1]??''))
  throw Error('APPROVED_SOURCE_USAGE');
 const env={...process.env,GIT_NO_REPLACE_OBJECTS:'1',GIT_TERMINAL_PROMPT:'0',GH_PROMPT_DISABLED:'1'};
 const options={cwd,env,windowsHide:true,timeout:15000,maxBuffer:8*1024*1024};
 const git=args=>run('git',['--no-replace-objects',...args],options);
 const getJson=async route=>JSON.parse(run('gh',['api','--hostname','github.com','--method','GET',route],options).toString('utf8'));
 return readApprovedControllerEvidence({sourceSha:args[1],git,getJson});
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const result=await approvedEvidenceFromCli(process.argv.slice(2));
  process.stdout.write(result.bytes);
 }catch(error){
  process.stderr.write(JSON.stringify({status:'BLOCKED',code:/^[A-Z0-9_]{1,100}$/.test(error?.message??'')?error.message:'APPROVED_SOURCE_READ_FAILED'})+'\n');
  process.exitCode=1;
 }
}
