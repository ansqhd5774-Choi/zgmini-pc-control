// Pure source proof only. The caller must independently authenticate the approved
// immutable Git revision and provide its complete tree and raw blob bytes.
// Never use host.json as the source of expected hashes or authorize execution here.
import {createHash} from 'node:crypto';
import {INSTALLABLE_FILES,deployableControllerTreePaths} from './maintenance-contract.mjs';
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
