// GitHub-only proactive diagnosis runner. GitHub API reads, bounded evidence,
 // and append-only GitHub diagnostic comments are the only side effects.
import fs from 'node:fs';
import {isLegacyLedgerVerified} from './legacy-ledger-contract.mjs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {isAllowedHandoffRepository,isPublicOwnerIssue} from './contract.mjs';
import {
  SCOUT_POLICY,selectRecentFailures,recordedFor,classifyLogs,
  assertSameRun,buildDiagnosis
} from './proactive-diagnostics.mjs';
import {createGithubApiMetrics} from './github-api-metrics.mjs';
const API_METRICS=createGithubApiMetrics();

export const REPO='ansqhd5774-Choi/zgmini-pc-control';
export const OWNER='ansqhd5774-Choi';
const API='https://api.github.com/repos/'+REPO+'/';
const BOT='github-actions[bot]';
const stop=s=>{throw Error('PROACTIVE_DIAG_RUNNER_'+s);};
const goodId=n=>Number.isSafeInteger(n)&&n>0;
const marker='<!-- ZGMINI_PROACTIVE_DIAGNOSTIC_LEDGER_R1 -->';

export function validateScoutEvent(event,env){
  if(!event||event.repository?.full_name!==REPO||
    !isAllowedHandoffRepository(event.repository)||env.GITHUB_REPOSITORY!==REPO||
    typeof env.GITHUB_EVENT_PATH!=='string'||!env.GITHUB_EVENT_PATH)
    stop('SCOPE_STOP');
  if(env.GITHUB_REF!=='refs/heads/main')stop('MAIN_REF_STOP');
  if(env.GITHUB_EVENT_NAME==='schedule'){
    if(event.schedule!==SCOUT_POLICY.schedule)stop('SCHEDULE_STOP');
  }else if(env.GITHUB_EVENT_NAME==='workflow_dispatch'){
    if(event.sender?.login!==OWNER||event.sender?.id!==327938088||
      env.GITHUB_ACTOR!==OWNER||env.GITHUB_ACTOR_ID!=='327938088')
      stop('DISPATCH_STOP');
  }else if(env.GITHUB_EVENT_NAME==='workflow_run'){
    const run=event.workflow_run;
    if(event.action!=='completed'||run?.conclusion!=='success'||
      !['ZGMINI Handoff Queue Candidate Selector',
        'ZGMINI Agent Handoff PR Evidence CI'].includes(run.name)||
      run.actor?.login!==OWNER||run.actor?.id!==327938088||
      (run.name==='ZGMINI Handoff Queue Candidate Selector'&&
       run.head_branch!=='main'))stop('FALLBACK_WORKFLOW_STOP');
  }else if(env.GITHUB_EVENT_NAME==='issues'){
    if(event.action!=='labeled'||event.label?.name!=='handoff-agent-pending'||
      event.issue?.state!=='open'||event.issue?.user?.login!==OWNER||(event.repository.private===false&&!isPublicOwnerIssue(event.issue))||
      !event.issue?.labels?.some?.(x=>x.name==='agent-handoff')||
      event.sender?.login!==OWNER||event.sender?.id!==327938088||
      env.GITHUB_ACTOR!==OWNER||env.GITHUB_ACTOR_ID!=='327938088')stop('FALLBACK_ISSUE_STOP');
  }else stop('EVENT_TYPE_STOP');
}

const SHARD_PREFIX='<!-- ZGMINI_PROACTIVE_DIAGNOSTIC_LEDGER_R2';
const shardTitle=(month,index)=>'ZGMINI Proactive Diagnostics '+month+' #'+index;
const shardMarker=(month,index)=>SHARD_PREFIX+' month:'+month+' shard:'+index+' -->';
const shardMonth=run=>{
  const date=typeof run?.created_at==='string'?run.created_at.slice(0,7):'';
  if(!/^\d{4}-\d\d$/.test(date))stop('SHARD_MONTH_INVALID');
  return date;
};
function assertLegacyLedger(issue){
  if(!isLegacyLedgerVerified(issue,{number:SCOUT_POLICY.ledgerIssueNumber,owner:OWNER,marker}))
    stop('LEDGER_NOT_VERIFIED');
}
// The historical 167 R1 reports are immutable, not a growing shared queue.
// Always read only the prefix ending at a known authenticated bot comment.
export async function readLegacyProactiveArchive(readPage){
  if(typeof readPage!=='function')stop('ARCHIVE_READER_INVALID');
  const rows=[];
  for(let page=1;page<=3;page++){
    const part=await readPage(page);
    if(!Array.isArray(part)||part.length>100)stop('ARCHIVE_PAGE_UNVERIFIED');
    for(const c of part){
      rows.push(c);
      if(c?.id===SCOUT_POLICY.legacyAnchorCommentId){
        if(c.user?.login!==BOT||
           c.body?.split('\n')[0]!=='<!-- ZGMINI_PROACTIVE_DIAG_R1 run:44467706543 attempt:1 -->')
          stop('ARCHIVE_ANCHOR_INVALID');
        const reports=rows.filter(x=>typeof x.body==='string'&&
          x.body.startsWith('<!-- ZGMINI_PROACTIVE_DIAG_R1 run:'));
        if(reports.length!==SCOUT_POLICY.legacyReportCount||
           reports.some(x=>x.user?.login!==BOT||!goodId(x.id)||
             typeof x.created_at!=='string'))
          stop('ARCHIVE_REPORT_INCOMPLETE');
        return rows;
      }
    }
    if(part.length<100)break;
  }
  stop('ARCHIVE_ANCHOR_NOT_FOUND');
}
function assertShard(issue,month,index){
  if(issue?.number<=0||!goodId(issue?.number)||issue.pull_request||
     issue.title!==shardTitle(month,index)||
     typeof issue.body!=='string'||!issue.body.includes(shardMarker(month,index))||
     ![OWNER,BOT].includes(issue.user?.login)||
     !['open','closed'].includes(issue.state))
    stop('SHARD_IDENTITY_UNVERIFIED');
}
function checkedShardList(shards,month){
  if(!Array.isArray(shards)||shards.length>100)stop('SHARD_INDEX_INCOMPLETE');
  const numbers=new Set();
  const entries=shards.map(issue=>{
    const match=typeof issue?.title==='string'?
      issue.title.match(/^ZGMINI Proactive Diagnostics (\d{4}-\d\d) #([1-9]\d*)$/):null;
    if(!match||match[1]!==month)stop('SHARD_INDEX_DRIFT');
    const index=Number(match[2]);
    if(!Number.isSafeInteger(index)||index>100||numbers.has(index))
      stop('SHARD_INDEX_CONFLICT');
    assertShard(issue,month,index);
    numbers.add(index);
    return {issue,index};
  }).sort((a,b)=>a.index-b.index);
  if(entries.some((e,i)=>e.index!==i+1))stop('SHARD_INDEX_GAP');
  return entries;
}
async function loadShardEvidence(io,month,createdShards,foundOverride){
  const found=foundOverride??await io.findShards(month);
  if(!Array.isArray(found))stop('SHARD_INDEX_INCOMPLETE');
  const candidates=[...found];
  // Search indexing is asynchronous. A known creation is authenticated by
  // its exact Issue number and independently refreshed on every missing hit.
  // Keep the normal full index checks, including conflicting shard indexes.
  for(const {number,index} of createdShards?.get(month)??[]){
    if(!candidates.some(issue=>issue?.number===number)){
      const direct=await io.readShard(number);
      assertShard(direct,month,index);
      if(direct.number!==number)stop('SHARD_CREATE_READBACK');
      candidates.push(direct);
    }
  }
  const shards=checkedShardList(candidates,month);
  const entries=[];
  for(const {issue,index} of shards){
    const comments=await io.readShardComments(issue.number);
    if(!Array.isArray(comments)||comments.length>400)
      stop('SHARD_COMMENTS_INCOMPLETE');
    entries.push({issue,index,comments});
  }
  return entries;
}
function recordedInEntries(entries,run){
  let found=false;
  for(const {comments} of entries){
    if(recordedFor(comments,run)){
      if(found)stop('SHARD_DUPLICATE_CROSS_INDEX');
      found=true;
    }
  }
  return found;
}
async function ensureShard(io,month,entries,createdShards){
  const last=entries.at(-1);
  if(last?.issue.state==='open'&&
     last.comments.length<SCOUT_POLICY.maxShardComments)return last.issue;
  const index=(last?.index??0)+1;
  if(index>100)stop('SHARD_INDEX_CAP');
  let result;
  try{result=await io.createShard(month,index,shardTitle(month,index),shardMarker(month,index));}
  catch(error){
    // A timed-out POST may have created an Issue. Never blindly send again.
    const after=await loadShardEvidence(io,month,createdShards);
    const found=after.find(x=>x.index===index);
    if(!found){
      // Preserve an authenticated HTTP denial's fixed phase after readback.
      if(/^PROACTIVE_DIAG_RUNNER_GITHUB_HTTP_(?:401|403)_SHARD_CREATE(?:_(?:RATE_LIMIT_SIGNAL|CAUSE_UNVERIFIED))?$/.test(error?.message??''))throw error;
      stop('SHARD_CREATE_OUTCOME_UNKNOWN');
    }
    return found.issue;
  }
  if(!goodId(result?.number))stop('SHARD_CREATE_RESULT_INVALID');
  const verified=await io.readShard(result.number);
  assertShard(verified,month,index);
  if(verified.number!==result.number)stop('SHARD_CREATE_READBACK');
  return verified;
}
export function lookbackQuery(nowMs){
  const cutoff=new Date(nowMs-SCOUT_POLICY.lookbackDays*86400000);
  if(!Number.isFinite(cutoff.getTime()))stop('CLOCK_INVALID');
  return '>='+cutoff.toISOString().slice(0,10);
}

const RUN_STATUSES=['failure','timed_out'];
// At most 15 empty twelve-hour windows (30 status reads) in seven days.
const RUN_WINDOW_SECONDS=12*60*60;
const RUN_INVENTORY_REQUEST_LIMIT=32;
const sharedReadFailure=error=>/GITHUB_HTTP_(?:401|403|429)(?:_|$)|TOKEN_MISSING|SCAN_BUDGET_STOP/.test(error?.message??'');
const budgetStop=error=>error?.message==='PROACTIVE_DIAG_RUNNER_SCAN_BUDGET_STOP';

// The ledger's authenticated Run/attempt receipts are the durable progress.
// Re-derive overlapping rolling windows on each existing invocation; never
// skip an unverified range merely because a previous scan reached it.
// Every fourth 15-minute time slot reserves first service for an older window.
// No new timer or mutable cursor is required; the remaining order is newest-first.
export function diagnosticWindows(nowMs){
  if(!Number.isFinite(nowMs)||nowMs<Date.UTC(2020,0,1))stop('CLOCK_INVALID');
  const hi=Math.floor(nowMs/1000),lo=Math.ceil((nowMs-SCOUT_POLICY.lookbackDays*86400000)/1000);
  const windows=[];
  for(let end=hi;end>=lo;){
    const start=Math.max(lo,Math.floor(end/RUN_WINDOW_SECONDS)*RUN_WINDOW_SECONDS);
    windows.push({lo:start,hi:end});
    end=start-1;
  }
  const slot=Math.floor(nowMs/900000);
  if(slot%4===3&&windows.length>1){
    const index=1+Math.floor(slot/4)%(windows.length-1);
    windows.unshift(...windows.splice(index,1));
  }
  return windows;
}

// readPage is the existing authenticated GitHub GET port. Each time window
// has disjoint inclusive second bounds. A result with >=1000 rows is split
// before requesting the next page (GitHub filtered-list limit).
export function createRunInventory(readPage,nowMs,{maxRequests=RUN_INVENTORY_REQUEST_LIMIT,canRead=()=>true,windows=diagnosticWindows(nowMs)}={}){
  if(typeof readPage!=='function'||!Number.isSafeInteger(maxRequests)||maxRequests<1||
     !Array.isArray(windows)||typeof canRead!=='function')stop('INVENTORY_PORT_INVALID');
  const pending=windows.map(w=>({...w})),gaps=[],seen=new Set();
  const ordered=[...pending].sort((a,b)=>a.lo-b.lo);
  if(ordered.some((w,i)=>!Number.isSafeInteger(w.lo)||!Number.isSafeInteger(w.hi)||w.lo>w.hi||
     (i>0&&ordered[i-1].hi>=w.lo)))stop('INVENTORY_WINDOW_INVALID');
  let requests=0,active=null;
  const gap=(w,status,code)=>gaps.push({...w,status,code});
  async function readStatus(w,status){
    const rows=[],ids=new Set();let expected=null;
    for(let page=1;page<=10;page++){
      if(requests>=maxRequests||!canRead())return {deferred:true};
      requests++;
      let data;
      try{data=await readPage(status,w.lo,w.hi,page);}
      catch(error){
        if(budgetStop(error))return {deferred:true};
        if(sharedReadFailure(error))throw error;
        return {gap:'RUN_WINDOW_READ_UNVERIFIED'};
      }
      const n=data?.total_count,part=data?.workflow_runs;
      if(!Number.isSafeInteger(n)||n<0||!Array.isArray(part)||part.length>100)
        return {gap:'RUN_WINDOW_RESPONSE_INVALID'};
      if(expected===null){expected=n;if(n>=1000)return {saturated:true};}
      if(n!==expected||part.length!==Math.min(100,Math.max(0,expected-rows.length)))
        return {gap:'RUN_WINDOW_PAGE_DRIFT'};
      for(const run of part){
        const at=Date.parse(run?.created_at),sec=Math.floor(at/1000);
        if(!goodId(run?.id)||!goodId(run?.run_attempt)||run.status!=='completed'||
           run.conclusion!==status||!Number.isFinite(at)||sec<w.lo||sec>w.hi||ids.has(run.id))
          return {gap:'RUN_WINDOW_IDENTITY_UNVERIFIED'};
        ids.add(run.id);rows.push(run);
      }
      if(rows.length===expected)return {rows};
    }
    return {saturated:true};
  }
  return {
    async next(){
      if(active)stop('RUN_WINDOW_ACK_REQUIRED');
      while(pending.length&&requests<maxRequests&&canRead()){
        const w=pending.shift(),parts=[];
        for(const status of RUN_STATUSES){
          const part=await readStatus(w,status);
          if(part.deferred){pending.unshift(w);return null;}
          parts.push({status,...part});
          if(part.saturated&&w.lo<w.hi)break;
        }
        if(parts.some(p=>p.saturated)&&w.lo<w.hi){
          const mid=Math.floor((w.lo+w.hi)/2);
          pending.unshift({lo:mid+1,hi:w.hi},{lo:w.lo,hi:mid});
          continue;
        }
        const candidates=parts.flatMap(p=>p.rows??[]),counts=new Map();
        for(const run of candidates)counts.set(run.id,(counts.get(run.id)??0)+1);
        const runs=[];
        for(const run of candidates){
          if(counts.get(run.id)!==1||seen.has(run.id)){
            gap(w,run.conclusion,'RUN_WINDOW_DUPLICATE_IDENTITY');
            continue;
          }
          seen.add(run.id);runs.push(run);
        }
        for(const p of parts){
          if(p.saturated||p.gap)gap(w,p.status,p.gap??'RUN_WINDOW_MINIMUM_SATURATED');
        }
        active=w;
        return {runs,window:{...w}};
      }
      return null;
    },
    ack(){if(!active)stop('RUN_WINDOW_ACK_INVALID');active=null;},
    progress(){return {state:active||pending.length||gaps.length?'PARTIAL':'COMPLETE',
      requests,pending:[...(active?[active]:[]),...pending].map(w=>({...w})),
      gaps:gaps.filter((g,i)=>gaps.findIndex(x=>x.lo===g.lo&&x.hi===g.hi&&x.status===g.status&&x.code===g.code)===i)};}
  };
}

export async function scanLatest(io,nowMs){
  if(!io||(typeof io.openInventory!=='function'&&typeof io.listRuns!=='function')||['getRun','getJobs','getLog','readLedger','readLegacyComments',
    'findShards','findShardsForCreate','readShard','readShardComments','createShard','postComment']
    .some(k=>typeof io[k]!=='function'))stop('IO_REQUIRED');
  const canContinue=()=>typeof io.canContinue!=='function'||io.canContinue();
  // Legacy injected listRuns remains for callers/tests; production uses windows.
  let legacyInventoryRead=false;
  const inventory=typeof io.openInventory==='function'?io.openInventory(nowMs):{
    async next(){if(legacyInventoryRead)return null;legacyInventoryRead=true;return {runs:await io.listRuns(lookbackQuery(nowMs))};},
    ack(){},progress(){return {state:'LEGACY_LIST',requests:null,pending:[],gaps:[]};}
  };
  let existing=0,posted=0,unverified=0,scanned=0,recentFailures=0,excludedOld=0;
  const observed=[],unverifiedRuns=[];
  const noteUnverified=(run,code)=>{unverified++;if(unverifiedRuns.length<100)unverifiedRuns.push({runId:run.id,attempt:run.run_attempt,code});};
  // Reuse authenticated month evidence for early dedup checks only.
  // A missing marker still requires a fresh pre-write readback below.
  const checkedMonths=new Map();
  const createdShards=new Map();
  let effectPending=false,stopReason=null;
  try{
  assertLegacyLedger(await io.readLedger());
  const legacy=await io.readLegacyComments();
  if(!Array.isArray(legacy)||!legacy.some(x=>x.id===SCOUT_POLICY.legacyAnchorCommentId))
    stop('ARCHIVE_NOT_VERIFIED');
  scan: while(posted<SCOUT_POLICY.maxNewComments&&canContinue()){
    const batch=await inventory.next();if(!batch)break;
    const selected=selectRecentFailures(batch.runs,nowMs);
    scanned+=batch.runs.length;recentFailures+=selected.recent.length;excludedOld+=selected.excludedOld;unverified+=selected.unverified;
    for(const run of selected.recent){
    if(posted>=SCOUT_POLICY.maxNewComments||!canContinue())break scan;
    if(recordedFor(legacy,run)){existing++;continue;}
    const month=shardMonth(run);
    let shards=checkedMonths.get(month);
    if(!shards){
      shards=await loadShardEvidence(io,month,createdShards);
      checkedMonths.set(month,shards);
    }
    if(recordedInEntries(shards,run)){existing++;continue;}
    let live,jobs;
    try{
      live=await io.getRun(run.id);
      assertSameRun(run,live);
      jobs=await io.getJobs(run.id,run.run_attempt);
      if(!Array.isArray(jobs)||jobs.length>SCOUT_POLICY.maxJobsPerRun)
        stop('JOBS_INCOMPLETE');
    }catch(error){
      // A different Run remains independently reviewable. Never publish this
      // run without verified identity and complete jobs.
      if(budgetStop(error))break scan;
      if(sharedReadFailure(error))throw error;
      noteUnverified(run,'RUN_OR_JOBS_UNVERIFIED');continue;
    }
    let unavailable=false;
    const hints=[];
    const failed=jobs.filter(j=>['failure','timed_out'].includes(j.conclusion)).slice(0,2);
    for(const job of failed){
      if(!goodId(job.id)){unavailable=true;continue;}
      try{hints.push(...classifyLogs(await io.getLog(job.id)));}
      catch(error){
        if(budgetStop(error))break scan;
        if(sharedReadFailure(error))throw error;
        unavailable=true;
      }
    }
    let report;
    try{report=buildDiagnosis(live,jobs,hints,nowMs,{logsUnavailable:unavailable});}
    catch{noteUnverified(run,'DIAGNOSIS_UNVERIFIED');continue;}
    if(!canContinue())break scan;
    // Before a GitHub write, independently verify Run and immutable archive.
    assertLegacyLedger(await io.readLedger());
    try{const fresh=await io.getRun(run.id);assertSameRun(live,fresh);}
    catch(error){if(budgetStop(error))break scan;if(sharedReadFailure(error))throw error;
      noteUnverified(run,'PREWRITE_RUN_UNVERIFIED');continue;}
    if(recordedFor(legacy,run)){existing++;continue;}
    shards=await loadShardEvidence(io,month,createdShards);
    if(recordedInEntries(shards,run)){existing++;continue;}
    if(!canContinue())break scan;
    // Before a new shard POST, reconcile the search index with a bounded
    // non-search repository issue listing. This covers earlier scans too.
    const last=shards.at(-1);
    if(!last||last.issue.state!=='open'||last.comments.length>=SCOUT_POLICY.maxShardComments){
      const direct=checkedShardList(await io.findShardsForCreate(month),month);
      const known=direct.map(({issue,index})=>({number:issue.number,index}));
      if(shards.some(({issue,index})=>!known.some(x=>x.number===issue.number&&x.index===index)))
        stop('SHARD_INDEX_DRIFT');
      createdShards.set(month,known);
      shards=await loadShardEvidence(io,month,createdShards,direct.map(x=>x.issue));
      if(recordedInEntries(shards,run)){existing++;continue;}
      if(!canContinue())break scan;
    }
    // A create can have an effect before its readback. Never convert an
    // exhausted readback budget into a successful partial disposition.
    effectPending=true;
    const target=await ensureShard(io,month,shards,createdShards);
    effectPending=false;
    // The immediately preceding pre-write readback already authenticated
    // a reused shard. Only a new shard requires another full index read.
    if(!shards.some(x=>x.issue.number===target.number)){
      const known=createdShards.get(month)??[];
      known.push({number:target.number,index:(shards.at(-1)?.index??0)+1});
      createdShards.set(month,known);
      shards=await loadShardEvidence(io,month,createdShards);
    }
    if(recordedInEntries(shards,run)){existing++;continue;}
    const actual=shards.find(x=>x.issue.number===target.number);
    if(!actual||actual.issue.state!=='open'||actual.comments.length>=
      SCOUT_POLICY.maxShardComments)stop('SHARD_WRITE_SCOPE_DRIFT');
    if(!canContinue())break scan;
    let after;
    effectPending=true;
    try{await io.postComment(target.number,report);}
    catch(error){
      after=await loadShardEvidence(io,month,createdShards);
      if(!recordedInEntries(after,run)){
        // Preserve fixed HTTP denial phase without retrying an uncertain POST.
        if(/^PROACTIVE_DIAG_RUNNER_GITHUB_HTTP_(?:401|403)_COMMENT_WRITE(?:_(?:RATE_LIMIT_SIGNAL|CAUSE_UNVERIFIED))?$/.test(error?.message??''))throw error;
        stop('WRITE_RESULT_UNKNOWN');
      }
    }
    // A reconciled lost ACK already supplied the exact authenticated readback.
    after??=await loadShardEvidence(io,month,createdShards);
    if(!recordedInEntries(after,run))stop('WRITE_READBACK_STOP');
    effectPending=false;
    // A verified write must update the early-dedup snapshot for later runs.
    checkedMonths.set(month,after);
    posted++;
    observed.push({runId:run.id,attempt:run.run_attempt,
      shardIssue:target.number,classification:'EVIDENCE_REVIEW'});
    }
    inventory.ack();
  }
  }catch(error){
    if(!budgetStop(error))throw error;
    if(effectPending)stop('WRITE_READBACK_BUDGET_UNKNOWN');
    stopReason='WORK_BUDGET';
  }
  const inventoryProgress=inventory.progress();
  stopReason??=posted>=SCOUT_POLICY.maxNewComments?'REPORT_LIMIT':!canContinue()?'WORK_BUDGET':
    inventoryProgress.state==='PARTIAL'?'INVENTORY_PARTIAL':null;
  const diagnosticState=unverified||inventoryProgress.state==='PARTIAL'||stopReason==='WORK_BUDGET'?'PARTIAL':'COMPLETE';
  return Object.freeze({schema:SCOUT_POLICY.version,diagnosticState,stopReason,
    cutoff:new Date(nowMs-SCOUT_POLICY.lookbackDays*86400000).toISOString(),scanned,
    recentFailures,excludedOld,
    unverified,unverifiedRuns,inventoryProgress,alreadyRecorded:existing,newReports:posted,
    limit:SCOUT_POLICY.maxNewComments,observed,
    pcOperationalWrites:0,aiCalls:0,automaticRetries:0,
    legacyLedgerIssue:SCOUT_POLICY.ledgerIssueNumber,reportStore:'MONTHLY_SHARDED_ISSUES'});
}

// Report only a fixed API phase; never print query strings, tokens or response bodies.
export function githubRequestPhase(resource,method='GET'){
  if(resource.startsWith('actions/runs?'))return 'RUN_INVENTORY';
  if(/^actions\/runs\/\d+\/attempts\/\d+\/jobs\?/.test(resource))return 'RUN_JOBS';
  if(/^actions\/runs\/\d+$/.test(resource))return 'RUN_IDENTITY';
  if(/^actions\/jobs\/\d+\/logs$/.test(resource))return 'JOB_LOG';
  if(resource.startsWith('search/issues?')||resource.startsWith('issues?'))return 'SHARD_INDEX';
  if(/^issues\/\d+\/comments\?/.test(resource))return 'LEDGER_COMMENTS';
  if(/^issues\/\d+\/comments$/.test(resource))return method==='POST'?'COMMENT_WRITE':'LEDGER_COMMENTS';
  if(/^issues\/\d+$/.test(resource))return 'ISSUE_IDENTITY';
  if(resource==='issues'&&method==='POST')return 'SHARD_CREATE';
  return 'OTHER';
}
// Only authenticated response headers are used; never log raw headers/body.
export function github403Signal(headers){
  if(headers?.get?.('x-ratelimit-remaining')==='0'||
     headers?.get?.('retry-after')!=null)return 'RATE_LIMIT_SIGNAL';
  return 'CAUSE_UNVERIFIED';
}
// Keep only 128 KiB of private log content in memory (16 KiB head and
// 112 KiB tail). Consume at most 4 MiB of transport; beyond that, report
// evidence as unavailable rather than misrepresenting an incomplete tail.
// Never return raw log text to GitHub Issues or workflow stdout.
export async function readBoundedLogEvidence(reader,{maxBytes=4194304}={}){
  if(typeof reader?.read!=='function'||!Number.isSafeInteger(maxBytes)||maxBytes<131072)
    stop('LOG_READER_INVALID');
  const head=new Uint8Array(16384),tail=new Uint8Array(114688);
  let headLen=0,tailLen=0,total=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    if(!(value instanceof Uint8Array))stop('LOG_CHUNK_INVALID');
    total+=value.length;
    if(total>maxBytes)stop('LOG_READ_LIMIT');
    if(headLen<head.length){
      const n=Math.min(value.length,head.length-headLen);
      head.set(value.subarray(0,n),headLen);headLen+=n;
    }
    if(value.length>=tail.length){
      tail.set(value.subarray(value.length-tail.length));tailLen=tail.length;
    }else if(tailLen+value.length<=tail.length){
      tail.set(value,tailLen);tailLen+=value.length;
    }else{
      const excess=tailLen+value.length-tail.length;
      tail.copyWithin(0,excess,tailLen);
      tail.set(value,tailLen-excess);
      tailLen=tail.length;
    }
  }
  if(total===0)stop('LOG_EMPTY');
  const decoder=new TextDecoder();
  if(total<=131072){
    // The ring holds only 112 KiB. A 112-128 KiB response needs its first
    // bytes from head before the tail, otherwise the initial error is lost.
    if(total<=tail.length)return decoder.decode(tail.subarray(0,tailLen));
    const prefix=total-tailLen;
    const full=new Uint8Array(total);
    full.set(head.subarray(0,prefix));
    full.set(tail.subarray(0,tailLen),prefix);
    return decoder.decode(full);
  }
  // Drop cut boundary lines, preventing fabricated words across joined parts.
  const headText=decoder.decode(head.subarray(0,headLen));
  const tailText=decoder.decode(tail.subarray(0,tailLen));
  const headEnd=headText.lastIndexOf('\n');
  const tailStart=tailText.indexOf('\n');
  return (headEnd<0?'':headText.slice(0,headEnd+1))+'\n'+
    (tailStart<0?'':tailText.slice(tailStart+1));
}
async function requestGithub(resource,{method='GET',body,text=false}={},deadline=Infinity){
  const remaining=deadline-performance.now();
  if(remaining<=0)stop('SCAN_BUDGET_STOP');
  if(!process.env.GITHUB_TOKEN)stop('TOKEN_MISSING');
  const endpoint=resource.startsWith('search/')?'https://api.github.com/':API;
  const ticket=API_METRICS.begin(resource,method);
  let res;
  try{res=await fetch(endpoint+resource,{
    method,headers:{'Authorization':'Bearer '+process.env.GITHUB_TOKEN,
      'Accept':'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28',
      ...(body?{'Content-Type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{}),
    signal:AbortSignal.timeout(Math.max(1,Math.floor(Math.min(20000,remaining))))
  });API_METRICS.finish(ticket,res.status);
  }catch(error){API_METRICS.fail(ticket);throw error;}
  if(!res.ok)stop('GITHUB_HTTP_'+res.status+'_'+githubRequestPhase(resource,method)+
    (res.status===403?'_'+github403Signal(res.headers):''));
  if(!text)return res.json();
  if(!res.body)stop('LOG_EMPTY');
  const reader=res.body.getReader();
  try{return await readBoundedLogEvidence(reader);}
  finally{await reader.cancel().catch(()=>{});}
}
async function listPaged(resource,limit,request){
  const out=[];
  for(let page=1;page<=limit;page++){
    const sep=resource.includes('?')?'&':'?';
    const rows=await request(resource+sep+'per_page=100&page='+page);
    if(!Array.isArray(rows))stop('PAGE_FORMAT_STOP');
    out.push(...rows);
    if(rows.length<100)return out;
  }
  stop('PAGE_LIMIT_STOP');
}
// Repository issue listing is independent of the search index. Shards may
// be created after their report month; scan from newest to its start.
// A bounded or inconsistent listing is not evidence of absence.
export async function findShardsBeforeCreate(month,readPage,{maxPages=50}={}){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>50)
    stop('SHARD_LIST_INVALID');
  const cutoff=Date.parse(month+'-01T00:00:00Z');
  let previous=Infinity;
  const ids=new Set(),matches=[];
  for(let page=1;page<=maxPages;page++){
    const rows=await readPage(page);
    if(!Array.isArray(rows)||rows.length>100)stop('SHARD_LIST_INCOMPLETE');
    let older=false;
    for(const issue of rows){
      const time=Date.parse(issue?.created_at);
      if(!goodId(issue?.number)||ids.has(issue.number)||!Number.isFinite(time)||time>previous)
        stop('SHARD_LIST_UNSTABLE');
      ids.add(issue.number);previous=time;
      if(time<cutoff){older=true;continue;}
      if(!issue.pull_request&&typeof issue.title==='string'&&issue.title.startsWith('ZGMINI Proactive Diagnostics '+month+' #'))
        matches.push(issue);
    }
    if(older||rows.length<100)return matches;
  }
  stop('SHARD_LIST_INCOMPLETE');
}
export async function main(env=process.env){
  if(!env.GITHUB_EVENT_PATH)stop('EVENT_PATH_MISSING');
  const event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
  validateScoutEvent(event,env);
  const issue=SCOUT_POLICY.ledgerIssueNumber;
  // Existing workflow timeout is six minutes. Keep reserve for a write's
  // authenticated readback; an uncertain write still stops, never retries.
  const deadline=performance.now()+330000,workDeadline=deadline-60000;
  const request=async(resource,options)=>{
    try{return await requestGithub(resource,options,deadline);}
    catch(error){if((options?.method??'GET')==='GET'&&performance.now()>=deadline)stop('SCAN_BUDGET_STOP');throw error;}
  };
  const canContinue=()=>performance.now()<workDeadline;
  const readPage=(status,lo,hi,page)=>request('actions/runs?status='+status+'&created='+
    encodeURIComponent(new Date(lo*1000).toISOString()+'..'+new Date(hi*1000).toISOString())+
    '&per_page=100&page='+page);
  const result=await scanLatest({
    canContinue,openInventory:now=>createRunInventory(readPage,now,{canRead:canContinue}),
    getRun:id=>request('actions/runs/'+id),
    getJobs:async(id,attempt)=>{
      // Pin attempt rather than silently reading a newer retry's job evidence.
      const first=await request('actions/runs/'+id+'/attempts/'+attempt+'/jobs?per_page=100&page=1');
      if(!Array.isArray(first.jobs)||first.jobs.length>=100||first.total_count!==first.jobs.length)stop('JOBS_PAGE_STOP');
      return first.jobs;
    },
    getLog:id=>request('actions/jobs/'+id+'/logs',{text:true}),
    readLedger:()=>request('issues/'+issue),
    readLegacyComments:()=>readLegacyProactiveArchive(page=>
      request('issues/'+issue+'/comments?per_page=100&page='+page)),
    findShards:async month=>{
      const q='repo:'+REPO+' in:title "ZGMINI Proactive Diagnostics '+month+'"';
      const all=[];
      for(let page=1;page<=2;page++){
        const result=await request('search/issues?q='+encodeURIComponent(q)+
          '&per_page=100&page='+page);
        if(!Array.isArray(result?.items)||result.total_count>200)
          stop('SHARD_SEARCH_INCOMPLETE');
        all.push(...result.items);
        if(result.items.length<100)break;
      }
      return all.filter(x=>!x.pull_request&&
        typeof x.title==='string'&&
        x.title.startsWith('ZGMINI Proactive Diagnostics '+month+' #'));
    },
    findShardsForCreate:month=>findShardsBeforeCreate(month,page=>request(
      'issues?state=all&sort=created&direction=desc&per_page=100&page='+page)),
    readShard:n=>request('issues/'+n),
    readShardComments:n=>listPaged('issues/'+n+'/comments',SCOUT_POLICY.maxShardPages,request),
    createShard:(month,index,title,body)=>request('issues',{method:'POST',
      body:{title,body:body+'\n\nVerified GitHub Actions failures for '+month+
        '. Append-only diagnostic evidence. No PC action.',
        labels:[]}}),
    postComment:(n,body)=>request('issues/'+n+'/comments',{method:'POST',
      body:{body}})
  },Date.now());
  const message='# ZGMINI 능동 GitHub 진단\n\n'+
    '- 조회된 최근 7일 후보: '+result.recentFailures+'\n'+
    '- 목록 관측 상태: '+result.inventoryProgress.state+' / 미처리 구간 '+result.inventoryProgress.pending.length+' / 미확인 구간 '+result.inventoryProgress.gaps.length+'\n'+
    '- 진단 상태: '+result.diagnosticState+' / 미검증 Run '+result.unverified+' / 중단 범위 '+(result.stopReason??'없음')+'\n'+
    '- 새 진단 댓글: '+result.newReports+'\n'+
    '- 이미 기록된 실행: '+result.alreadyRecorded+'\n'+
    '- 역사 보관 원장(읽기 전용): #'+issue+'\n'+
    '- 운영 PC 쓰기/재실행: 0\n';
  if(env.GITHUB_STEP_SUMMARY)fs.appendFileSync(env.GITHUB_STEP_SUMMARY,message,'utf8');
  process.stdout.write(JSON.stringify(result)+'\n');
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)
  main().catch(e=>{process.stderr.write(e.message+'\n');process.exitCode=1;})
    .finally(()=>process.stdout.write('ZGMINI_GITHUB_API_METRICS='+JSON.stringify(API_METRICS.snapshot())+'\n'));
