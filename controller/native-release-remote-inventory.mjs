import {createHash} from 'node:crypto';
const sha=/^[a-f0-9]{40}$/;
const digest=(algorithm,bytes)=>createHash(algorithm).update(bytes).digest('hex');
// Adapters must fetch the fixed repository, immutable commit and raw Git blobs.
export async function collectRemoteInventory({sourceSha,readCommitTree,readBlob,maxFiles=100000,maxBytes=256*1024*1024}={}){
 const unknown=code=>({complete:false,status:'STATE_UNKNOWN',code});
 if(!sha.test(sourceSha??'')||typeof readCommitTree!=='function'||typeof readBlob!=='function')return unknown('INVALID_INPUT');
 try{
  const tree=await readCommitTree(sourceSha);
  if(tree?.sourceSha!==sourceSha||tree.truncated!==false||!Array.isArray(tree.entries)||tree.entries.length>maxFiles)return unknown('TREE_UNVERIFIED');
  const files=[],seen=new Set();let total=0;
  for(const e of tree.entries){
   if(e.type==='tree')continue;
   if(e.type!=='blob'||!['100644','100755'].includes(e.mode)||typeof e.path!=='string'||!e.path||seen.has(e.path)||!sha.test(e.sha??'')||!Number.isSafeInteger(e.size)||e.size<0)return unknown('UNSUPPORTED_TREE_ENTRY');
   seen.add(e.path);total+=e.size;if(total>maxBytes)return unknown('BYTE_BUDGET_EXCEEDED');
   const b=await readBlob(e.sha);
   if(!Buffer.isBuffer(b)||b.length!==e.size||digest('sha1',Buffer.concat([Buffer.from('blob '+b.length+'\0'),b]))!==e.sha)return unknown('BLOB_UNVERIFIED');
   files.push({path:e.path,size:b.length,sha256:digest('sha256',b)});
  }
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return {complete:true,sourceSha,fileCount:files.length,inventorySha256:digest('sha256',JSON.stringify(files)),files};
 }catch{return unknown('REMOTE_READ_FAILED');}
}
