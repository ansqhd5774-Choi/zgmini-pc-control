import {createHash} from 'node:crypto';
const SHA=/^[a-f0-9]{40}$/;
const digest=(alg,bytes)=>createHash(alg).update(bytes).digest('hex');
const pathValid=p=>typeof p==='string'&&p.length>0&&p.length<=1024&&
 p.split('/').every(s=>s&&s!=='.'&&s!=='..'&&!/[. ]$/.test(s)&&
  !Array.from(s).some(c=>c.charCodeAt(0)<32||'\\:<>"|?*'.includes(c)));
// Scope comes exclusively from a verified selected release manifest, never arbitrary request input.
export async function collectRemoteInventory({sourceSha,expectedPaths,readCommitTree,readBlob,
 maxFiles=100000,maxBytes=256*1024*1024,concurrency=8}={}){
 const unknown=code=>({complete:false,status:'STATE_UNKNOWN',code});
 if(!SHA.test(sourceSha??'')||!Array.isArray(expectedPaths)||expectedPaths.length<1||
  expectedPaths.length>maxFiles||expectedPaths.some(p=>!pathValid(p))||
  new Set(expectedPaths.map(p=>p.toLowerCase())).size!==expectedPaths.length||
  typeof readCommitTree!=='function'||typeof readBlob!=='function')return unknown('INVALID_SCOPE');
 const wanted=new Set(expectedPaths),scopePaths=[...wanted].sort();
 const scopePathsSha256=digest('sha256',JSON.stringify(scopePaths));
 try{
  const tree=await readCommitTree(sourceSha);
  if(tree?.sourceSha!==sourceSha||tree.truncated!==false||!Array.isArray(tree.entries)||
   tree.entries.length>maxFiles)return unknown('TREE_UNVERIFIED');
  const selected=new Map(),seen=new Set();let total=0;
  for(const e of tree.entries){
   if(e?.type==='tree')continue;
   if(typeof e?.path!=='string')return unknown('TREE_UNVERIFIED');
   if(!wanted.has(e.path))continue;
   if(seen.has(e.path))return unknown('TREE_PATH_DUPLICATE');
   seen.add(e.path);
   if(e.type!=='blob'||!['100644','100755'].includes(e.mode)||
    !SHA.test(e.sha??'')||!Number.isSafeInteger(e.size)||e.size<0)
    return unknown('SCOPED_ENTRY_UNVERIFIED');
   total+=e.size;if(total>maxBytes)return unknown('BYTE_BUDGET_EXCEEDED');
   selected.set(e.path,e);
  }
  const matched=[];
  for(const path of scopePaths){
   const e=selected.get(path);
   if(e)matched.push({path,e}); // Missing path is an explicit missingOnGitHub, never a fabricated hash.
  }
  const results=new Array(matched.length);
  let nextIdx=0,failedCode=null;
  const workerCount=Math.max(1,Math.min(Number.isSafeInteger(concurrency)&&concurrency>0?concurrency:1,matched.length||1));
  const worker=async()=>{
   while(!failedCode){
    const idx=nextIdx++;
    if(idx>=matched.length)break;
    const {path,e}=matched[idx];
    const bytes=await readBlob(e.sha);
    if(!Buffer.isBuffer(bytes)||bytes.length!==e.size||
     digest('sha1',Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]))!==e.sha){
      failedCode='BLOB_UNVERIFIED';
      return;
    }
    results[idx]={path,size:bytes.length,sha256:digest('sha256',bytes)};
   }
  };
  await Promise.all(Array.from({length:workerCount},()=>worker()));
  if(failedCode)return unknown(failedCode);
  const files=results;
  return {complete:true,sourceSha,scope:'NATIVE_RELEASE_MANIFEST_ONLY',scopePathsSha256,
   expectedPathCount:scopePaths.length,fileCount:files.length,
   inventorySha256:digest('sha256',JSON.stringify(files)),files};
 }catch{return unknown('REMOTE_READ_FAILED');}
}
