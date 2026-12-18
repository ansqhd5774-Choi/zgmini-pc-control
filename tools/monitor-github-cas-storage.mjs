import {createHash} from 'node:crypto';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
// Trusted caller policy; this is not an authorization or receipt verifier.
export function createGithubCasStorage({token,repository,branch,namespace,maxBytes,kind,headline,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token)||! /^[\w.-]+\/[\w.-]+$/.test(repository??'')||repository.split('/').some(x=>x==='.'||x==='..')||! /^[a-zA-Z0-9][a-zA-Z0-9/_-]{0,100}$/.test(branch??'')||! /^[a-zA-Z0-9-]{1,64}$/.test(namespace??'')||!['inventory','attempts','receipts'].includes(kind)||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>1048576||typeof headline!=='string'||!headline.trim()||/[\r\n]/.test(headline))throw Error('WRITER_CONFIG_INVALID');
 const root='monitor/'+namespace+'/',prefix=root+kind+'/';
 const allowed=p=>typeof p==='string'&&(kind==='inventory'?p===root+'inventory.json':p.startsWith(prefix)&&/^[a-f0-9]{64}\.json$/.test(p.slice(prefix.length)));
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 const request=(url,options={})=>fetchImpl(url,{...options,headers:{...headers,...options.headers},redirect:'error',signal:AbortSignal.timeout(20000)});
 const graphql=(query,variables)=>request('https://api.github.com/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query,variables})});
 async function readPinned({path,revision}={}){
  if(!allowed(path)||!sha(revision))throw Error('INPUT_INVALID');
  const r=await request('https://api.github.com/repos/'+repository+'/contents/'+path+'?ref='+revision);
  if(!r.ok)throw Error('READ_FAILED');
  const x=await r.json();
  if(x.type!=='file'||x.path!==path||x.encoding!=='base64'||typeof x.content!=='string'||!Number.isSafeInteger(x.size)||x.size<1||x.size>maxBytes)throw Error('FILE_INVALID');
  const encoded=x.content.replace(/\n/g,''),bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||bytes.length!==x.size||blob(bytes)!==x.sha)throw Error('FILE_INVALID');
  return {revision,blobSha:x.sha,bytes};
 }
 async function commit(path,expectedRevision,payload){
  const query='mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}';
  const input={branch:{repositoryNameWithOwner:repository,branchName:branch},expectedHeadOid:expectedRevision,message:{headline},fileChanges:{additions:[{path,contents:payload.toString('base64')}]}};
  const r=await graphql(query,{input});if(!r.ok)return {status:'UNKNOWN'};
  const x=await r.json(),revision=x.data?.createCommitOnBranch?.commit?.oid;
  if(x.errors?.length||!sha(revision)||revision===expectedRevision)return {status:'UNKNOWN'};
  return {status:'COMMITTED',revision,blobSha:blob(payload)};
 }
 const valid=(path,rev,bytes)=>allowed(path)&&sha(rev)&&Buffer.isBuffer(bytes)&&bytes.length>=1&&bytes.length<=maxBytes;
 async function compareAndSwap({path,expectedBlobSha,expectedRevision,bytes}={}){
  if(kind!=='inventory'||!sha(expectedBlobSha)||!valid(path,expectedRevision,bytes))return {status:'UNKNOWN'};
  const payload=Buffer.from(bytes),prior=await readPinned({path,revision:expectedRevision});
  if(prior.blobSha!==expectedBlobSha)return {status:'CONFLICT'};
  try{return await commit(path,expectedRevision,payload);}catch{return {status:'UNKNOWN'};}
 }
 async function createOnlyCAS({path,expectedRevision,bytes}={}){
  if(kind==='inventory'||!valid(path,expectedRevision,bytes))return {status:'UNKNOWN'};
  const payload=Buffer.from(bytes);
  if(kind==='receipts'&&path!==prefix+createHash('sha256').update(payload).digest('hex')+'.json')return {status:'UNKNOWN'};
  try{
   const [owner,name]=repository.split('/');
   const query='query($owner:String!,$name:String!,$expr:String!,$rev:GitObjectID!){repository(owner:$owner,name:$name){nameWithOwner isPrivate object(oid:$rev){oid __typename} target:object(expression:$expr){oid __typename}}}';
   const check=await graphql(query,{owner,name,expr:expectedRevision+':'+path,rev:expectedRevision});
   if(!check.ok)return {status:'UNKNOWN'};
   const x=await check.json(),r=x.data?.repository;
   if(x.errors?.length||r?.nameWithOwner!==repository||r.isPrivate!==true||r.object?.oid!==expectedRevision||r.object.__typename!=='Commit'||!Object.hasOwn(r,'target'))return {status:'UNKNOWN'};
   if(r.target!==null)return {status:'CONFLICT'};
   const result=await commit(path,expectedRevision,payload);
   return result.status==='COMMITTED'?{status:result.status,revision:result.revision}:result;
  }catch{return {status:'UNKNOWN'};}
 }
 // First-record creation is separate from ordinary append and create-only evidence.
 async function bootstrapInventory({path,expectedRevision,bytes,verifyReceipt}={}){
  if(kind!=='inventory'||branch!=='main'||!valid(path,expectedRevision,bytes)||typeof verifyReceipt!=='function')return {status:'BLOCKED'};
  const payload=Buffer.from(bytes);
  try{
   const ledger=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload));
   if(ledger?.schema!=='ZGMINI_CLINE_MONITOR_LEDGER_V2'||!Array.isArray(ledger.records)||ledger.records.length!==1||verifyReceipt(ledger.records[0])!==true)return {status:'BLOCKED'};
   const [owner,name]=repository.split('/');
   const query='query($owner:String!,$name:String!,$expr:String!,$rev:GitObjectID!){repository(owner:$owner,name:$name){nameWithOwner isPrivate object(oid:$rev){oid __typename} target:object(expression:$expr){oid __typename} ref(qualifiedName:"refs/heads/main"){target{oid __typename}}}}';
   const check=await graphql(query,{owner,name,expr:expectedRevision+':'+path,rev:expectedRevision});
   if(!check.ok)return {status:'UNKNOWN'};
   const x=await check.json(),r=x.data?.repository;
   if(x.errors?.length||r?.nameWithOwner!==repository||r.isPrivate!==true||r.object?.oid!==expectedRevision||r.object.__typename!=='Commit'||!Object.hasOwn(r,'target')||r.ref?.target?.__typename!=='Commit')return {status:'UNKNOWN'};
   if(r.target!==null&&(!r.target||!sha(r.target.oid)||!['Blob','Tree','Commit','Tag'].includes(r.target.__typename)))return {status:'UNKNOWN'};
   if(!sha(r.ref.target.oid))return {status:'UNKNOWN'};
   if(r.target!==null||r.ref.target.oid!==expectedRevision)return {status:'CONFLICT'};
   return await commit(path,expectedRevision,payload);
  }catch{return {status:'UNKNOWN'};}
 }
 return Object.freeze({readPinned,compareAndSwap,createOnlyCAS,bootstrapInventory});
}
