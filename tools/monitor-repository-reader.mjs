// Read-only repository access; policy must be supplied by the trusted caller.
export function createRepositoryReader({token,repositories,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token))throw Error('AUTH_REQUIRED');
 if(!Array.isArray(repositories)||!repositories.length||repositories.length>32)throw Error('REPOSITORY_POLICY');
 const policy=new Map();
 for(const p of repositories){
  if(!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(p?.name??'')||p.name.split('/').some(x=>x==='.'||x==='..')||typeof p.private!=='boolean'||(p.id!==undefined&&(!Number.isSafeInteger(p.id)||p.id<1))||policy.has(p.name))throw Error('REPOSITORY_POLICY');
  policy.set(p.name,Object.freeze({...p}));
 }
 async function get(repo,path,params={}){
  const p=policy.get(repo);if(!p)throw Error('REPOSITORY_DENIED');
  if(path==='@issue-search'){if(p.issueSearch!==true)throw Error('REPOSITORY_DENIED');}
  else if(typeof path!=='string'||(path!==''&&!path.split('/').every(x=>/^[a-zA-Z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..')))throw Error('PATH_INVALID');
  const url=new URL(path==='@issue-search'?'https://api.github.com/search/issues':'https://api.github.com/repos/'+repo+'/'+path);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
  const res=await fetchImpl(url.href,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('GITHUB_HTTP_'+res.status);
  return {data:await res.json(),link:res.headers.get('link')};
 }
 async function repositoryIdentity(repo){
  const {data}=await get(repo,'');const p=policy.get(repo);
  if(data.full_name!==repo||data.private!==p.private)throw Error('REPOSITORY_IDENTITY');
  return {id:data.id,fullName:data.full_name,private:data.private};
 }
 async function repositorySnapshot(){
  const revisions={};
  for(const [repo,p] of policy){
   const identity=await repositoryIdentity(repo);
   if(!Number.isSafeInteger(identity.id)||identity.id<1||(p.id!==undefined&&identity.id!==p.id))throw Error('REPOSITORY_IDENTITY');
   const {data}=await get(repo,'git/ref/heads/main');
   if(data.ref!=='refs/heads/main'||data.object?.type!=='commit'||! /^[a-f0-9]{40}$/.test(data.object.sha??''))throw Error('SNAPSHOT_REF');
   revisions[repo]=data.object.sha;
  }
  return Object.freeze(revisions);
 }
 async function file(repo,path,ref){
  if(typeof path!=='string'||!path.split('/').every(x=>/^[a-zA-Z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..')||! /^[a-f0-9]{40}$/.test(ref??''))throw Error('FILE_IDENTITY');
  const {data}=await get(repo,'contents/'+path,{ref});
  if(data.type!=='file'||data.path!==path||data.encoding!=='base64'||typeof data.content!=='string'||! /^[a-f0-9]{40}$/.test(data.sha??''))throw Error('FILE_RESPONSE');
  const encoded=data.content.replace(/\s/g,'');const bytes=Buffer.from(encoded,'base64');
  if(bytes.toString('base64')!==encoded||bytes.length!==data.size||bytes.length>1048576)throw Error('FILE_BYTES');
  return {bytes,blobSha:data.sha};
 }
 async function snapshotFile(snapshot,repo,path){
  if(!policy.has(repo)||!Object.hasOwn(snapshot??{},repo))throw Error('SNAPSHOT_REPOSITORY');
  const revision=snapshot[repo];return {...await file(repo,path,revision),revision};
 }
 return Object.freeze({get,repositoryIdentity,repositorySnapshot,file,snapshotFile});
}
