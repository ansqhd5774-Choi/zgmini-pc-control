// Pure source proof only. The caller must independently authenticate the approved
// immutable Git revision and provide its complete tree and raw blob bytes.
// Never use host.json as the source of expected hashes or authorize execution here.
import {createHash} from 'node:crypto';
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
