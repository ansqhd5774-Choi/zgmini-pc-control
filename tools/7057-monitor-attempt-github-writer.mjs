import {createHash} from 'node:crypto';
const repo='ansqhd5774-Choi/zgmini-private-results';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const validPath=x=>typeof x==='string'&&/^monitor\/7057\/attempts\/[a-f0-9]{64}\.json$/.test(x);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
export function createAttemptGithubWriter({token,branch,fetchImpl=fetch}={}){
 return createMonitorCreateOnlyWriter({token,branch,fetchImpl,kind:'attempts'});
}
export function createReceiptGithubWriter({token,branch,fetchImpl=fetch}={}){
 const receipt=createMonitorCreateOnlyWriter({token,branch,fetchImpl,kind:'receipts'});
 const attempt=createAttemptGithubWriter({token,branch,fetchImpl});
 return {...receipt,readAttempt:attempt.readPinned};
}
function createMonitorCreateOnlyWriter({token,branch,fetchImpl,kind}){
 const allowed=path=>kind==='attempts'?validPath(path):typeof path==='string'&&/^monitor\/7057\/receipts\/[a-f0-9]{64}\.json$/.test(path);
 if(typeof token!=='string'||!token.trim()||branch!=='main')throw Error('WRITER_CONFIG_INVALID');
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 const request=(url,options={})=>fetchImpl(url,{...options,headers:{...headers,...options.headers},redirect:'error',signal:AbortSignal.timeout(20000)});
 async function readPinned({path,revision}={}){
  if(!allowed(path)||!sha(revision))throw Error('INPUT_INVALID');
  const r=await request('https://api.github.com/repos/'+repo+'/contents/'+path+'?ref='+revision);
  if(!r.ok)throw Error('READ_FAILED');
  const x=await r.json();
  if(x.type!=='file'||x.path!==path||x.encoding!=='base64'||typeof x.content!=='string'||!Number.isSafeInteger(x.size)||x.size<1||x.size>65536)throw Error('FILE_INVALID');
  const encoded=x.content.replace(/\n/g,''),bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||bytes.length!==x.size||blob(bytes)!==x.sha)throw Error('FILE_INVALID');
  return {revision,bytes};
 }
 async function createOnlyCAS({path,expectedRevision,bytes}={}){
  if(!allowed(path)||!sha(expectedRevision)||!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>65536)return {status:'UNKNOWN'};
  const payload=Buffer.from(bytes);
  if(kind==='receipts'&&path!=='monitor/7057/receipts/'+createHash('sha256').update(payload).digest('hex')+'.json')return {status:'UNKNOWN'};
  try{
   // GraphQL object lookup distinguishes an absent path from a missing commit/repository.
   const query='query($expr:String!,$rev:GitObjectID!){repository(owner:"ansqhd5774-Choi",name:"zgmini-private-results"){nameWithOwner isPrivate object(oid:$rev){oid __typename} target:object(expression:$expr){oid __typename}}}';
   const check=await request('https://api.github.com/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables:{expr:expectedRevision+':'+path,rev:expectedRevision}})});
   if(!check.ok)return {status:'UNKNOWN'};
   const x=await check.json(),r=x.data?.repository;
   if(x.errors?.length||r?.nameWithOwner!==repo||r.isPrivate!==true||r.object?.oid!==expectedRevision||r.object.__typename!=='Commit'||!Object.hasOwn(r,'target'))return {status:'UNKNOWN'};
   if(r.target!==null)return {status:'CONFLICT'};
   const mutation='mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}';
   const input={branch:{repositoryNameWithOwner:repo,branchName:branch},expectedHeadOid:expectedRevision,message:{headline:kind==='attempts'?'#7057 register notification attempt':'#7057 store correlation evidence'},fileChanges:{additions:[{path,contents:payload.toString('base64')}]}};
   const response=await request('https://api.github.com/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:mutation,variables:{input}})});
   if(!response.ok)return {status:'UNKNOWN'};
   const result=await response.json(),revision=result.data?.createCommitOnBranch?.commit?.oid;
   if(result.errors?.length||!sha(revision)||revision===expectedRevision)return {status:'UNKNOWN'};
   return {status:'COMMITTED',revision};
  }catch{return {status:'UNKNOWN'};}
 }
 return {createOnlyCAS,readPinned};
}
