// Explicitly supplied private writer credential; never used by the observer.
import {createHash} from 'node:crypto';
const repo='ansqhd5774-Choi/zgmini-private-results',path='monitor/7057/inventory.json';
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function createMonitorLedgerGithubWriter({token,branch,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token.trim()||typeof branch!=='string'||! /^[a-zA-Z0-9][a-zA-Z0-9/_-]{0,100}$/.test(branch))throw Error('WRITER_CONFIG_INVALID');
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 async function readPinned(revision){
  if(!sha(revision))throw Error('REVISION_INVALID');
  const r=await fetchImpl('https://api.github.com/repos/'+repo+'/contents/'+path+'?ref='+revision,{headers,redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('READ_FAILED');
  const x=await r.json();
  if(x.type!=='file'||x.path!==path||x.encoding!=='base64'||typeof x.content!=='string'||!Number.isSafeInteger(x.size)||x.size<1||x.size>1048576)throw Error('FILE_INVALID');
  const encoded=x.content.replace(/\n/g,'');const bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||bytes.length!==x.size||blob(bytes)!==x.sha)throw Error('FILE_INVALID');
  return {revision,blobSha:x.sha,bytes};
 }
 async function compareAndSwap({expectedBlobSha,expectedRevision,bytes}={}){
  if(!sha(expectedBlobSha)||!sha(expectedRevision)||!Buffer.isBuffer(bytes)||bytes.length>1048576||bytes.length<1)return {status:'UNKNOWN'};
  const prior=await readPinned(expectedRevision);
  if(prior.blobSha!==expectedBlobSha)return {status:'CONFLICT'};
  const query='mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}';
  const input={branch:{repositoryNameWithOwner:repo,branchName:branch},expectedHeadOid:expectedRevision,message:{headline:'#7057 append authenticated monitor receipt'},fileChanges:{additions:[{path,contents:bytes.toString('base64')}]}};
  const r=await fetchImpl('https://api.github.com/graphql',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{input}}),redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok)return {status:'UNKNOWN'};
  const x=await r.json();
  if(x.errors?.length)return {status:'UNKNOWN'};
  const revision=x.data?.createCommitOnBranch?.commit?.oid;
  if(!sha(revision)||revision===expectedRevision)return {status:'UNKNOWN'};
  return {status:'COMMITTED',revision,blobSha:blob(bytes)};
 }
 return {readPinned,compareAndSwap};
}
