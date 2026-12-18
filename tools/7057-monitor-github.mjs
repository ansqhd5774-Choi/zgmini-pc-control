// Fixed-repository, GET-only GitHub transport. No retries or redirects.
const CONTROL='ansqhd5774-Choi/zgmini-pc-control';
const PRIVATE='ansqhd5774-Choi/zgmini-private-results';
export function createMonitorGithubReader({token,fetchImpl=fetch}={}){
 if(typeof token!=='string'||!token.trim()||/[\r\n]/.test(token))throw Error('AUTH_REQUIRED');
 async function get(repo,path,params={}){
  if(![CONTROL,PRIVATE].includes(repo))throw Error('REPOSITORY_DENIED');
  const url=new URL(path==='@issue-search'&&repo===CONTROL?'https://api.github.com/search/issues':'https://api.github.com/repos/'+repo+'/'+path);
  for(const [k,v] of Object.entries(params))url.searchParams.set(k,String(v));
  const res=await fetchImpl(url.href,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('GITHUB_HTTP_'+res.status);
  return {data:await res.json(),link:res.headers.get('link')};
 }
 // Runs endpoint supplies total_count; issues endpoint does not, so do not
 // fabricate a total or claim complete issue coverage from this adapter.
 async function runPage(cursor){
  const page=cursor===null?1:Number(cursor);
  if(!Number.isSafeInteger(page)||page<1||page>1000||(cursor!==null&&String(page)!==cursor))throw Error('PAGE_CURSOR');
  const {data,link}=await get(CONTROL,'actions/runs',{per_page:100,page});
  if(!Number.isSafeInteger(data.total_count)||data.total_count<0||!Array.isArray(data.workflow_runs)||data.workflow_runs.length>100)throw Error('PAGE_RESPONSE');
  const ids=data.workflow_runs.map(x=>{if(!Number.isSafeInteger(x.id)||x.id<1)throw Error('RUN_ID');return String(x.id);});
  const links=link===null?[]:link.split(',').map(x=>x.trim());
  const next=links.filter(x=>/;\s*rel="next"$/.test(x));
  if(next.length>1||links.some(x=>!/^<[^>]+>;\s*rel="[^"]+"$/.test(x)))throw Error('PAGE_LINK');
  if(next.length){
   const u=new URL(next[0].match(/^<([^>]+)>/)[1]);
   if(u.origin!=='https://api.github.com'||u.pathname!=='/repos/'+CONTROL+'/actions/runs'||u.searchParams.get('page')!==String(page+1)||u.searchParams.get('per_page')!=='100')throw Error('PAGE_LINK');
  }
  const terminal=next.length===0;
  return {cursor,nextCursor:terminal?null:String(page+1),ids,total:data.total_count,evidenceComplete:true,terminalVerified:terminal&&((page-1)*100+ids.length===data.total_count)};
 }
 return {
  runPage,
  // Resolve each repository independently for each observation cycle.
  async repositorySnapshot(){
   const revisions={};
   for(const repo of [CONTROL,PRIVATE]){
    const identity=await this.repositoryIdentity(repo);
    if(!Number.isSafeInteger(identity.id)||identity.id<1||(repo===CONTROL&&identity.id!==1442936296))throw Error('REPOSITORY_IDENTITY');
    const {data}=await get(repo,'git/ref/heads/main');
    if(data.ref!=='refs/heads/main'||data.object?.type!=='commit'||! /^[a-f0-9]{40}$/.test(data.object.sha??''))throw Error('SNAPSHOT_REF');
    revisions[repo]=data.object.sha;
   }
   return Object.freeze(revisions);
  },
  async snapshotFile(snapshot,repo,path){
   if(![CONTROL,PRIVATE].includes(repo)||!Object.hasOwn(snapshot??{},repo))throw Error('SNAPSHOT_REPOSITORY');
   const revision=snapshot[repo];
   const file=await this.file(repo,path,revision);
   return {...file,revision};
  },
  // Bounded indexed search; never claim global coverage or a consistent snapshot.
  async requestSearchPage(cursor,from,to){
   const validDate=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(x)&&Number.isFinite(Date.parse(x));
   if(!validDate(from)||!validDate(to)||Date.parse(from)>=Date.parse(to))throw Error('SEARCH_WINDOW');
   const page=cursor===null?1:Number(cursor);
   if(!Number.isSafeInteger(page)||page<1||page>10||(cursor!==null&&String(page)!==cursor))throw Error('PAGE_CURSOR');
   const q='repo:'+CONTROL+' is:issue label:pc-job created:'+from+'..'+to;
   const {data,link}=await get(CONTROL,'@issue-search',{q,sort:'created',order:'asc',per_page:100,page});
   if(data.incomplete_results!==false||!Number.isSafeInteger(data.total_count)||data.total_count<0||data.total_count>1000||!Array.isArray(data.items)||data.items.length>100)throw Error('SEARCH_INCOMPLETE');
   const ids=data.items.map(x=>{if(x.repository_url!=='https://api.github.com/repos/'+CONTROL||x.pull_request||!Number.isSafeInteger(x.number)||x.number<1)throw Error('ISSUE_IDENTITY');return String(x.number);});
   const links=link===null?[]:link.split(',').map(x=>x.trim());
   if(links.some(x=>!/^<[^>]+>;\s*rel="[^"]+"$/.test(x)))throw Error('PAGE_LINK');
   const next=links.filter(x=>/;\s*rel="next"$/.test(x));
   if(next.length>1)throw Error('PAGE_LINK');
   if(next.length){const u=new URL(next[0].match(/^<([^>]+)>/)[1]);if(u.origin!=='https://api.github.com'||u.pathname!=='/search/issues'||u.searchParams.get('q')!==q||u.searchParams.get('page')!==String(page+1)||u.searchParams.get('per_page')!=='100'||u.searchParams.get('sort')!=='created'||u.searchParams.get('order')!=='asc')throw Error('PAGE_LINK');}
   return {cursor,nextCursor:next.length?String(page+1):null,ids,total:data.total_count,evidenceComplete:false,terminalVerified:!next.length&&((page-1)*100+ids.length===data.total_count),indexedOnly:true};
  },
  async inventorySnapshot(ref,expectedSha256){
   if(! /^[a-f0-9]{64}$/.test(expectedSha256??''))throw Error('INVENTORY_DIGEST');
   const file=await this.file(PRIVATE,'monitor/7057/inventory.json',ref);
   return {bytes:file.bytes,expectedSha256};
  },
  async repositoryIdentity(repo){const {data}=await get(repo,'');if(data.full_name!==repo||data.private!==(repo===PRIVATE))throw Error('REPOSITORY_IDENTITY');return {id:data.id,fullName:data.full_name,private:data.private};},
  async issue(number){if(!Number.isSafeInteger(number)||number<1)throw Error('ISSUE_ID');return (await get(CONTROL,'issues/'+number)).data;},
  async requestIdentity(issueId){
   if(typeof issueId!=='string'||!/^[1-9][0-9]*$/.test(issueId)||!Number.isSafeInteger(Number(issueId)))throw Error('ISSUE_ID');
   const data=await this.issue(Number(issueId));
   if(data.number!==Number(issueId)||data.repository_url!=='https://api.github.com/repos/'+CONTROL||data.pull_request||data.title!=='pc-job'||!Array.isArray(data.labels)||!data.labels.some(x=>x.name==='pc-job')||typeof data.body!=='string'||data.body.length>65536)throw Error('REQUEST_IDENTITY');
   let body;try{body=JSON.parse(data.body);}catch{throw Error('REQUEST_BODY');}
   if(body?.schema!=='ZGMINI_PC_JOB_V1'||typeof body.requestId!=='string'||!/^[a-zA-Z0-9-]{1,100}$/.test(body.requestId)||! /^[a-f0-9]{40}$/.test(body.sourceSha??'')||typeof body.operation!=='string'||!body.operation)throw Error('REQUEST_BODY');
   return {issueId,requestId:body.requestId,sourceSha:body.sourceSha,operation:body.operation};
  },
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
