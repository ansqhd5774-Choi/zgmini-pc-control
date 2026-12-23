import {collectRemoteInventory} from './native-release-remote-inventory.mjs';
const BASE='https://api.github.com/repos/ansqhd5774-Choi/zgmini';
const SHA=/^[a-f0-9]{40}$/;
export async function collectGithubReleaseInventory({sourceSha,expectedPaths,token,fetchImpl=fetch}={}){
 const get=async suffix=>{
  const response=await fetchImpl(BASE+suffix,{redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',
    ...(token?{Authorization:'Bearer '+token}:{})}});
  if(!response.ok)throw Error('GITHUB_READ_FAILED');
  return response.json();
 };
 return collectRemoteInventory({sourceSha,expectedPaths,readCommitTree:async sha=>{
  if(!SHA.test(sha))throw Error('INVALID_SHA');
  const c=await get('/git/commits/'+sha);
  if(c.sha!==sha||!SHA.test(c.tree?.sha??''))throw Error('COMMIT_UNVERIFIED');
  const t=await get('/git/trees/'+c.tree.sha+'?recursive=1');
  if(t.sha!==c.tree.sha)return {sourceSha:sha,truncated:true,entries:[]};
  return {sourceSha:sha,truncated:t.truncated,entries:t.tree};
 },readBlob:async sha=>{
  if(!SHA.test(sha))throw Error('INVALID_SHA');
  const b=await get('/git/blobs/'+sha);
  if(b.sha!==sha||b.encoding!=='base64'||typeof b.content!=='string')throw Error('BLOB_UNVERIFIED');
  return Buffer.from(b.content,'base64');
 }});
}
