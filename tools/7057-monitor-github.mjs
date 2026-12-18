// Fixed-repository, GET-only GitHub transport. No retries or redirects.
const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRIVATE='ansqhd5774-Choi/zgmini-private-results';
export function createMonitorGithubReader({token,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token))throw Error('AUTH_REQUIRED');
 async function get(repo,path,params={}){
  if(![CONTROL,PRIVATE].includes(repo))throw Error('REPOSITORY_DENIED');
  const url=new URL('https://api.github.com/repos/'+repo+'/'+path);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
  const res=await fetchImpl(url.href,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('GITHUB_HTTP_'+res.status);
  return {data:await res.json(),link:res.headers.get('link')};
 }
 return {
  async repositoryIdentity(repo){const {data}=await get(repo,'');if(data.full_name!==repo||data.private!==(repo===PRIVATE))throw Error('REPOSITORY_IDENTITY');return {id:data.id,fullName:data.full_name,private:data.private};},
  async issue(number){if(!Number.isSafeInteger(number)||number<1)throw Error('ISSUE_ID');return (await get(CONTROL,'issues/'+number)).data;},
  async run(id){if(!Number.isSafeInteger(id)||id<1)throw Error('RUN_ID');return (await get(CONTROL,'actions/runs/'+id)).data;},
  async file(repo,path,ref){
   if(typeof path!=='string'||!path.split('/').every(x=>/^[a-zA-Z0-9_.-]+$/.test(x)&&x!=='.'&&x!=='..')||! /^[a-f0-9]{40}$/.test(ref??''))throw Error('FILE_IDENTITY');
   const {data}=await get(repo,'contents/'+path,{ref});
   if(data.type!=='file'||data.path!==path||data.encoding!=='base64'||typeof data.content!=='string'||! /^[a-f0-9]{40}$/.test(data.sha??''))throw Error('FILE_RESPONSE');
   const encoded=data.content.replace(/\s/g,'');const bytes=Buffer.from(encoded,'base64');
   if(bytes.toString('base64')!==encoded||bytes.length!==data.size||bytes.length>1048576)throw Error('FILE_BYTES');
   return {bytes,blobSha:data.sha};
  }
 };
}
