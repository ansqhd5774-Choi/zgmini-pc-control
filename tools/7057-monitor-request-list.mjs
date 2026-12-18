import {reconcileRequestScope} from './7057-monitor-inventory.mjs';
const REPO='ansqhd5774-Choi/zgmini-pc-control';
const BASE='https://api.github.com/repos/'+REPO;
const OPS=new Set(['cline-development-proposal','cline-development-isolated-verify']);
// Direct enumeration is discovery only. An independently authenticated snapshot
// must establish completeness; mutable issue listings cannot certify themselves.
export async function collectDirectRequestInventory({token,from,to,authoritative,fetchImpl=fetch,maxPages=100}={}){
 const fail=reason=>({complete:false,ids:[],reason});
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(x)&&Number.isFinite(Date.parse(x));
 if(!date(from)||!date(to)||from>=to||typeof token!=='string'||!token.trim()||/[\r\n]/.test(token)||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>1000)return fail('INPUT_INVALID');
 const get=async url=>{
  const r=await fetchImpl(url,{method:'GET',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('QUERY_FAILED');return {data:await r.json(),link:r.headers.get('link')};
 };
 try{
  const {data:repo}=await get(BASE);
  if(repo.id!==1442936296||repo.full_name!==REPO||repo.owner?.id!==327938088||repo.private!==false)return fail('REPOSITORY_IDENTITY');
  const seen=new Set(),ids=[],identities=[];let last=null;
  for(let page=1;page<=maxPages;page++){
   const params=new URLSearchParams({state:'all',sort:'created',direction:'desc',per_page:'100',page:String(page)});
   const {data,link}=await get(BASE+'/issues?'+params);
   if(!Array.isArray(data)||data.length>100)return fail('PAGE_INVALID');
   for(const x of data){
    if(!Number.isSafeInteger(x.number)||x.number<1||seen.has(x.number)||x.repository_url!==BASE||!date(x.created_at)||(last!==null&&x.created_at>last))return fail('ISSUE_SEQUENCE_INVALID');
    seen.add(x.number);last=x.created_at;
    if(x.pull_request||x.created_at<from||x.created_at>=to||x.user?.id!==327938088)continue;
    let b;try{b=JSON.parse(x.body);}catch{if(x.title==='pc-job')return fail('REQUEST_BODY_INVALID');continue;}
    if(!OPS.has(b?.operation))continue;
    if(x.title!=='pc-job'||x.user.login!=='ansqhd5774-Choi'||b.schema!=='ZGMINI_PC_JOB_V1'||x.body!==JSON.stringify(b)||!Array.isArray(x.labels)||!x.labels.some(l=>l.name==='pc-job')||! /^[a-zA-Z0-9-]{1,100}$/.test(b.requestId??'')||! /^[a-f0-9]{40}$/.test(b.sourceSha??''))return fail('REQUEST_IDENTITY_INVALID');
    if(identities.some(i=>i.requestId===b.requestId))return fail('REQUEST_ID_CONFLICT');
    ids.push(String(x.number));identities.push({issueId:String(x.number),requestId:b.requestId,sourceSha:b.sourceSha});
   }
   const links=link===null?[]:link.split(',').map(s=>s.trim());
   if(links.some(s=>!/^<[^>]+>;\s*rel="[^"]+"$/.test(s)))return fail('PAGE_LINK_INVALID');
   const next=links.filter(s=>/;\s*rel="next"$/.test(s));
   if(next.length>1)return fail('PAGE_LINK_INVALID');
   if(next.length){
    const u=new URL(next[0].match(/^<([^>]+)>/)[1]);
    if(u.origin!=='https://api.github.com'||u.pathname!=='/repos/'+REPO+'/issues'||u.searchParams.size!==5||[...params].some(([k,v])=>u.searchParams.get(k)!==(k==='page'?String(page+1):v))||data.length!==100)return fail('PAGE_LINK_INVALID');
   }
   if(!next.length||(last!==null&&last<from)){
    if(authoritative?.repository!==REPO||authoritative.from!==from||authoritative.to!==to||! /^[a-f0-9]{40}$/.test(authoritative.revision??''))return fail('AUTHORITATIVE_SCOPE_UNVERIFIED');
    const result=reconcileRequestScope(ids,authoritative);
    if(!result.complete)return fail('AUTHORITATIVE_SCOPE_MISMATCH');
    return {...result,identities,revision:authoritative.revision};
   }
  }
  return fail('PAGE_LIMIT');
 }catch{return fail('QUERY_OR_EVIDENCE_FAILED');}
}
