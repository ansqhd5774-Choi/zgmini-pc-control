// Diagnostic only. Never imported by installed Watchdog; never starts a job.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const REPO='ansqhd5774-Choi/zgmini-pc-control',OWNER='ansqhd5774-Choi',OWNER_ID=327938088,REPO_ID=1442936296;
const gh='C:/Program Files/GitHub CLI/gh.exe';
const need=(v,code)=>{if(!v)throw Object.assign(Error(code),{code});};
const hash=s=>createHash('sha256').update(s).digest('hex');
function scopeLabel(scope){need(['independent','all'].includes(scope),'WATCHDOG_PROBE_SCOPE_INVALID');return scope==='independent'?'pc-independent':null;}
export function discoveryQuery(scope){
 const label=scopeLabel(scope);
 return 'query WatchdogDiscovery($cursor:String){viewer{login databaseId} repository(owner:"ansqhd5774-Choi",name:"zgmini-pc-control"){nameWithOwner databaseId isPrivate owner{__typename login ... on User{databaseId}} issues(first:100,after:$cursor,states:[OPEN],orderBy:{field:CREATED_AT,direction:DESC}'+(label?',labels:["pc-independent"]':'')+'){totalCount pageInfo{hasNextPage endCursor} nodes{number title state body author{__typename login ... on User{databaseId}} labels(first:100){totalCount pageInfo{hasNextPage} nodes{name}}}}} rateLimit{cost remaining resetAt}}';
}
export function readWatchdogGraphql(scope,readPage){
 const label=scopeLabel(scope),issues=[],ids=new Set(),cursors=new Set();
 let cursor=null,total=null,privacy=null,cost=0,remaining=null,resetAt=null;
 for(let p=1;p<=10;p++){
  const envelope=readPage(cursor);
  need(envelope&&(!Object.hasOwn(envelope,'errors')||Array.isArray(envelope.errors)&&envelope.errors.length===0),'WATCHDOG_GRAPHQL_RESPONSE_ERROR');
  const {viewer,repository,rateLimit}=envelope.data??{};
  need(viewer?.login===OWNER&&viewer.databaseId===OWNER_ID&&repository?.nameWithOwner===REPO&&repository.databaseId===REPO_ID&&
    repository.owner?.__typename==='User'&&repository.owner.login===OWNER&&repository.owner.databaseId===OWNER_ID&&
    typeof repository.isPrivate==='boolean'&&(privacy===null||privacy===repository.isPrivate),'WATCHDOG_GRAPHQL_IDENTITY_MISMATCH');
  privacy=repository.isPrivate;
  need(Number.isSafeInteger(rateLimit?.cost)&&rateLimit.cost>0&&Number.isSafeInteger(rateLimit.remaining)&&rateLimit.remaining>=0&&
    Number.isFinite(Date.parse(rateLimit.resetAt)),'WATCHDOG_GRAPHQL_RATE_EVIDENCE_INVALID');
  cost+=rateLimit.cost;remaining=rateLimit.remaining;resetAt=rateLimit.resetAt;
  const page=repository.issues;
  need(Number.isSafeInteger(page?.totalCount)&&page.totalCount>=0&&page.totalCount<=1000&&
    (total===null||total===page.totalCount)&&Array.isArray(page.nodes)&&page.nodes.length<=100&&
    typeof page.pageInfo?.hasNextPage==='boolean','WATCHDOG_GRAPHQL_INVENTORY_INCOMPLETE');
  total=page.totalCount;
  for(const i of page.nodes){
   const labels=i?.labels,author=i?.author;
   need(Number.isSafeInteger(i?.number)&&i.number>0&&!ids.has(i.number)&&i.state==='OPEN'&&typeof i.title==='string'&&typeof i.body==='string'&&
    Array.isArray(labels?.nodes)&&labels.nodes.length===labels.totalCount&&labels.nodes.length<=100&&labels.pageInfo?.hasNextPage===false&&
    labels.nodes.every(l=>typeof l?.name==='string')&&(!label||labels.nodes.some(l=>l.name===label)),'WATCHDOG_GRAPHQL_ISSUE_INCOMPLETE');
   if(author?.login===OWNER||author?.databaseId===OWNER_ID)
    need(author.__typename==='User'&&author.login===OWNER&&author.databaseId===OWNER_ID,'WATCHDOG_GRAPHQL_AUTHOR_MISMATCH');
   ids.add(i.number);
   issues.push({number:i.number,title:i.title,state:'open',body:i.body,
    user:author?{login:author.login,id:author.__typename==='User'?author.databaseId:null,actorType:author.__typename}:null,
    labels:labels.nodes.map(l=>({name:l.name}))});
  }
  if(!page.pageInfo.hasNextPage){
   need(issues.length===total,'WATCHDOG_GRAPHQL_INVENTORY_INCOMPLETE');
   return {issues,private:privacy,pages:p,cost,remaining,resetAt};
  }
  need(remaining>0&&page.nodes.length>0&&issues.length<total&&typeof page.pageInfo.endCursor==='string'&&
    page.pageInfo.endCursor.length>0&&!cursors.has(page.pageInfo.endCursor),'WATCHDOG_GRAPHQL_CURSOR_OR_QUOTA_INVALID');
  cursor=page.pageInfo.endCursor;cursors.add(cursor);
 }
 throw Object.assign(Error('WATCHDOG_GRAPHQL_INVENTORY_INCOMPLETE'),{code:'WATCHDOG_GRAPHQL_INVENTORY_INCOMPLETE'});
}
export function normalizeRestProbeIssue(i){
 need(i&&typeof i==='object'&&(i.body===null||typeof i.body==='string'),'WATCHDOG_REST_ISSUE_INCOMPLETE');
 return i.body===null?{...i,body:''}:i;
}
function project(i){
 return JSON.stringify({number:i.number,title:i.title,state:i.state,bodySha256:hash(i.body),
  ownerVerified:i.user?.id===OWNER_ID&&i.user?.login===OWNER,login:i.user?.login??null,labels:i.labels.map(l=>l.name).sort()});
}
export function compareWatchdogInventories(rest,gql){
 const a=rest.filter(i=>!i.pull_request).map(normalizeRestProbeIssue),b=gql;
 const map=rows=>new Map(rows.map(i=>[i.number,project(i)]));
 const left=map(a),right=map(b),missing=[...left.keys()].filter(n=>!right.has(n)),
  extra=[...right.keys()].filter(n=>!left.has(n)),changed=[...left.keys()].filter(n=>right.has(n)&&left.get(n)!==right.get(n));
 const rightRows=new Map(b.map(i=>[i.number,i]));
 // Diagnostic metadata only: do not normalize execution bodies or weaken
 // parity. Distinguish newline representation from substantive body changes.
 const changedFields=a.filter(i=>changed.includes(i.number)).map(i=>{
  const other=rightRows.get(i.number),p=JSON.parse(project(i)),q=JSON.parse(project(other));
  const fields=Object.keys(p).filter(k=>JSON.stringify(p[k])!==JSON.stringify(q[k]));
  return {number:i.number,fields,...(fields.includes('bodySha256')?{
   body:{restBytes:Buffer.byteLength(i.body),graphqlBytes:Buffer.byteLength(other.body),
    newlineOnly:i.body.replace(/\r\n/g,'\n')===other.body.replace(/\r\n/g,'\n'),
    restCRLF:(i.body.match(/\r\n/g)??[]).length,graphqlCRLF:(other.body.match(/\r\n/g)??[]).length}
  }:{})};
 });
 const orderEqual=a.length===b.length&&a.every((i,n)=>i.number===b[n].number);
 const unique=left.size===a.length&&right.size===b.length;
 // Known GitHub Actions representation only, observed on 12 live issues.
 // Preserve raw parity and all owner/body/label comparisons. This diagnostic
 // grants no authority; no general suffix removal or bot impersonation.
 const leftRows=new Map(a.map(i=>[i.number,i]));
 const botDisplayOnly=changedFields.filter(d=>{
  const x=leftRows.get(d.number),y=rightRows.get(d.number);
  return d.fields.length===1&&d.fields[0]==='login'&&
   x.user?.type==='Bot'&&x.user.id===41898282&&x.user.login==='github-actions[bot]'&&
   y.user?.actorType==='Bot'&&y.user.id===null&&y.user.login==='github-actions'&&
   x.labels.length===0&&y.labels.length===0;
 }).map(d=>d.number);
 const unexplainedChanges=changed.filter(n=>!botDisplayOnly.includes(n));
 const admissionParity=unique&&orderEqual&&!missing.length&&!extra.length&&!unexplainedChanges.length;
 const special=rows=>({controller:rows.filter(i=>i.labels.some(l=>l.name==='pc-independent')).length,
   cas:rows.filter(i=>i.title==='pc-independent-cas-readonly').length,
   installedRecovery:rows.filter(i=>i.title==='pc-independent-installed-recovery').length});
 return {parity:unique&&orderEqual&&!missing.length&&!extra.length&&!changed.length,
  admissionParity,botDisplayOnly,unexplainedChanges,
  restIssues:a.length,graphqlIssues:b.length,restPullRequests:rest.length-a.length,missing,extra,changed,changedFields,orderEqual,
  restCandidates:special(a),graphqlCandidates:special(b)};
}
function ghJson(args){
 const out=execFileSync(gh,['api',...args],{encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:8*1024*1024,stdio:['ignore','pipe','pipe']});
 return JSON.parse(out);
}
function readRest(scope){
 const label=scopeLabel(scope),user=ghJson(['user']),repo=ghJson(['repos/'+REPO]);
 need(user?.id===OWNER_ID&&user.login===OWNER&&repo?.id===REPO_ID&&repo.full_name===REPO&&repo.owner?.id===OWNER_ID&&
  repo.owner.login===OWNER&&typeof repo.private==='boolean','WATCHDOG_REST_IDENTITY_MISMATCH');
 const issues=[],ids=new Set();
 for(let page=1;page<=10;page++){
  const rows=ghJson(['repos/'+REPO+'/issues?state=open&per_page=100&page='+page+(label?'&labels='+label:'')]);
  need(Array.isArray(rows)&&rows.length<=100,'WATCHDOG_REST_INVENTORY_INCOMPLETE');
  for(const i of rows){
   need(Number.isSafeInteger(i?.number)&&i.number>0&&!ids.has(i.number)&&i.state==='open'&&typeof i.title==='string'&&
    (i.body===null||typeof i.body==='string')&&Array.isArray(i.labels)&&i.labels.every(l=>typeof l?.name==='string')&&
    (!label||i.labels.some(l=>l.name===label)),'WATCHDOG_REST_ISSUE_INCOMPLETE');
   ids.add(i.number);issues.push(i);
  }
  if(rows.length<100)return {issues,private:repo.private,requests:2+page};
 }
 throw Object.assign(Error('WATCHDOG_REST_INVENTORY_INCOMPLETE'),{code:'WATCHDOG_REST_INVENTORY_INCOMPLETE'});
}
export function probeWatchdogDiscovery(scope){
 const gql=readWatchdogGraphql(scope,cursor=>{
  const args=['graphql','--method','POST','-f','query='+discoveryQuery(scope)];
  if(cursor!==null)args.push('-f','cursor='+cursor);
  return ghJson(args);
 });
 const rest=readRest(scope);
 need(rest.private===gql.private,'WATCHDOG_VISIBILITY_MISMATCH');
 return {scope,...compareWatchdogInventories(rest.issues,gql.issues),private:gql.private,restDiscoveryCalls:rest.requests,
   graphqlRequests:gql.pages,graphqlCost:gql.cost,graphqlRemaining:gql.remaining,graphqlResetAt:gql.resetAt,
   operationalWrites:0,executionAuthorized:false,originalRequestRetried:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const scope=process.argv[2];scopeLabel(scope);
  const result=probeWatchdogDiscovery(scope);console.log(JSON.stringify(result,null,2));
  if(!result.parity)process.exitCode=2;
 }catch(e){
  console.log(JSON.stringify({status:'BLOCKED',code:/^WATCHDOG_[A-Z_]+$/.test(e?.code??'')?e.code:'WATCHDOG_PROBE_TRANSPORT_FAILED',
   operationalWrites:0,executionAuthorized:false},null,2));process.exitCode=2;
 }
}
