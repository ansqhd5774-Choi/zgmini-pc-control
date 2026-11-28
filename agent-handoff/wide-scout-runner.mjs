// Isolated GitHub-only monitoring runner. Reads only control-repo metadata,
// writes only bounded bot summaries to authenticated monthly shard issues.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {isAllowedHandoffRepository,isPublicOwnerIssue} from './contract.mjs';
import {
  WIDE_POLICY,CONTROL_REPO,OWNER,HANDOFF_SCHEDULE_WORKFLOWS,
  reportDecision,evaluateWideSnapshot,snapshotMarker,renderWideReport
} from './wide-scout.mjs';
import {createGithubApiMetrics} from './github-api-metrics.mjs';
const API_METRICS=createGithubApiMetrics();
const ROOT='https://api.github.com/repos/'+CONTROL_REPO+'/';
const stop=x=>{throw Error('WIDE_SCOUT_RUNNER_'+x)};
const workflowFiles=['agent-handoff-queue-board.yml',
  'agent-handoff-proactive-diagnostics.yml','agent-handoff-deep-diagnostics.yml'];
const BOT='github-actions[bot]';
const MARKER='<!-- ZGMINI_WIDE_SCOUT_LEDGER_R4';
const shardTitle=(month,index)=>'ZGMINI Wide Scout '+month+' #'+index;
const shardMarker=(month,index)=>MARKER+' month:'+month+' shard:'+index+' -->';
const goodId=n=>Number.isSafeInteger(n)&&n>0;
const monthFor=now=>new Date(now).toISOString().slice(0,7);
const previousMonth=now=>{
  const d=new Date(now);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-1);
  return monthFor(d.getTime());
};
function validateShard(x,month,index){
  if(!goodId(x?.number)||x.pull_request||!['open','closed'].includes(x.state)||
    x.title!==shardTitle(month,index)||![OWNER,BOT].includes(x.user?.login)||
    typeof x.body!=='string'||!x.body.includes(shardMarker(month,index)))
    stop('SHARD_IDENTITY');
}
async function loadShards(io,month){
  const list=await io.findShards(month);
  if(!Array.isArray(list)||list.length>100)stop('SHARD_INDEX_LIMIT');
  const seen=new Set(),shards=[];
  for(const issue of list){
    const match=issue?.title?.match(/^ZGMINI Wide Scout (\d{4}-\d\d) #([1-9]\d*)$/);
    if(!match||match[1]!==month)stop('SHARD_INDEX');
    const index=Number(match[2]);
    if(!goodId(index)||index>100||seen.has(index))stop('SHARD_INDEX_CONFLICT');
    seen.add(index);
    validateShard(issue,month,index);
    const comments=await io.readShardComments(issue.number);
    if(!Array.isArray(comments)||comments.length>WIDE_POLICY.maxComments)
      stop('SHARD_COMMENTS_LIMIT');
    shards.push({issue,index,comments});
  }
  shards.sort((a,b)=>a.index-b.index);
  if(shards.some((x,i)=>x.index!==i+1))stop('SHARD_INDEX_GAP');
  return shards;
}
function recentComments(shards){
  return shards.flatMap(x=>x.comments).sort((a,b)=>
    Date.parse(a.created_at)-Date.parse(b.created_at)).slice(-WIDE_POLICY.maxComments);
}
async function ensureShard(io,month,shards){
  const latest=shards.at(-1);
  if(latest?.issue.state==='open'&&latest.comments.length<WIDE_POLICY.maxComments)
    return latest.issue;
  const index=(latest?.index??0)+1;
  if(index>100)stop('SHARD_INDEX_LIMIT');
  let created;
  try{created=await io.createShard(month,index,shardTitle(month,index),shardMarker(month,index));}
  catch(e){
    const after=await loadShards(io,month);
    const recovered=after.find(x=>x.index===index);
    if(!recovered)stop('SHARD_CREATE_OUTCOME_UNKNOWN');
    return recovered.issue;
  }
  validateShard(await io.readShard(created?.number),month,index);
  return created;
}
export function validateWideEvent(event,env){
  if(event?.repository?.full_name!==CONTROL_REPO||
    !isAllowedHandoffRepository(event.repository)||env.GITHUB_REPOSITORY!==CONTROL_REPO||
    env.GITHUB_REF!=='refs/heads/main'||!env.GITHUB_EVENT_PATH)stop('SCOPE');
  const kind=env.GITHUB_EVENT_NAME;
  if(kind==='schedule'){
    if(event.schedule!==WIDE_POLICY.schedule)stop('SCHEDULE');
  }else if(kind==='workflow_dispatch'){
    if(event.sender?.login!==OWNER||env.GITHUB_ACTOR!==OWNER)stop('OWNER');
  }else if(kind==='issues'){
    if(event.action!=='labeled'||event.label?.name!=='handoff-agent-pending'||
      event.issue?.user?.login!==OWNER||(event.repository.private===false&&!isPublicOwnerIssue(event.issue))||event.issue.state!=='open'||
      !event.issue?.labels?.some?.(x=>x.name==='agent-handoff')||
      env.GITHUB_ACTOR!==OWNER)stop('ISSUE_PROVENANCE');
  }else stop('EVENT');
}
async function request(resource,{body=null}={}){
  if(!process.env.GITHUB_TOKEN)stop('TOKEN');
  const endpoint=resource.startsWith('search/')?'https://api.github.com/':ROOT;
  const method=body===null?'GET':'POST';
  const ticket=API_METRICS.begin(resource,method);
  let response;
  try{response=await fetch(endpoint+resource,{
    method,
    headers:{
      Authorization:'Bearer '+process.env.GITHUB_TOKEN,
      Accept:'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28',
      ...(body!==null?{'Content-Type':'application/json'}:{})
    },
    ...(body!==null?{body:JSON.stringify(body)}:{}),
    signal:AbortSignal.timeout(20000)
  });API_METRICS.finish(ticket,response.status);
  }catch(error){API_METRICS.fail(ticket);throw error;}
  if(response.status===404&&body===null)return null;
  if(!response.ok)stop('GITHUB_HTTP_'+response.status);
  return response.json();
}
async function paged(resource,maxPages,stopAfterOlder,now){
  const result=[];
  let complete=false;
  for(let p=1;p<=maxPages;p++){
    const sep=resource.includes('?')?'&':'?';
    const values=await request(resource+sep+'per_page=100&page='+p);
    if(!Array.isArray(values))stop('PAGE_FORMAT');
    result.push(...values);
    if(values.length<100){complete=true;break;}
    if(stopAfterOlder){
      const cutoff=now-WIDE_POLICY.lookbackDays*86400000;
      const oldest=Date.parse(values.at(-1)?.created_at||'');
      if(Number.isFinite(oldest)&&oldest<cutoff){complete=true;break;}
    }
  }
  return {items:result,complete};
}
export const RUN_STATUS_PARTITIONS=Object.freeze([
  'failure','timed_out','cancelled','action_required',
  'queued','waiting','in_progress','pending'
]);
export function countHandoffScheduleRuns(runs){
  if(!Array.isArray(runs))stop('SCHEDULE_RUN_INVENTORY');
  return HANDOFF_SCHEDULE_WORKFLOWS.map(file=>({
    file,
    count:runs.filter(run=>run?.event==='schedule'&&
      run?.path==='.github/workflows/'+file).length
  }));
}
// Overflow is resolved by at most eight day-scoped partitions, not by
// increasing the regular scan of every status or removing coverage limits.
// The first (partial) UTC day is retained; reports exclude pre-cutoff items.
export async function recentRuns(now,requestRuns=request){
  const cutoff=now-WIDE_POLICY.lookbackDays*86400000;
  const firstDay=new Date(cutoff).toISOString().slice(0,10);
  const lastDay=new Date(now).toISOString().slice(0,10);
  const dateDays=[];
  for(let d=Date.parse(firstDay+'T00:00:00Z');
      d<=Date.parse(lastDay+'T00:00:00Z');d+=86400000)
    dateDays.push(new Date(d).toISOString().slice(0,10));
  if(dateDays.length>9)stop('RUN_WINDOW_OVERFLOW');

  const pageSize=100,maxPagesPerSearch=10;
  const maxRunInventoryApiCalls=WIDE_POLICY.maxRunInventoryApiCalls;
  let runInventoryApiCalls=0;
  async function readWindow(created,startMs,endMs,{maxItems=Infinity}={}){
    const items=[],seen=new Set();
    let complete=false,limited=false,invalid=false;
    for(let page=1;page<=maxPagesPerSearch;page++){
      if(runInventoryApiCalls>=maxRunInventoryApiCalls){limited=true;break;}
      runInventoryApiCalls++;
      const resource='actions/runs?created='+encodeURIComponent(created)+
        '&per_page='+pageSize+'&page='+page;
      const response=await requestRuns(resource);
      const rows=response?.workflow_runs;
      if(!Array.isArray(rows)||rows.length>pageSize)stop('RUN_PAGINATION');
      for(const row of rows){
        const at=Date.parse(row?.created_at??'');
        if(!goodId(row?.id)||!Number.isFinite(at)||at<startMs||at>=endMs){
          invalid=true;continue;
        }
        if(seen.has(row.id)){invalid=true;continue;}
        seen.add(row.id);items.push(row);
      }
      if(items.length>=maxItems){limited=true;break;}
      if(rows.length<pageSize){complete=true;break;}
    }
    const overflow=!complete&&!invalid&&!limited;
    return {items,complete:complete&&!invalid&&!limited,limited,invalid,overflow};
  }
  async function collectDay(day,remainingCapacity){
    const dayStart=Date.parse(day+'T00:00:00Z');
    const dayEnd=dayStart+86400000;
    const broad=await readWindow(day,dayStart,dayEnd,{maxItems:remainingCapacity+1});
    if(broad.complete||broad.limited||!broad.overflow)return broad;

    // GitHub caps a created-filter search at 1,000 results. Recover only
    // saturated days with disjoint, newest-first four-hour windows.
    const baselineIds=new Set(broad.items.map(x=>x.id));
    const finer=[],fineIds=new Set();
    let fineComplete=true,fineLimited=false;
    const add=(rows)=>{
      for(const row of rows){
        if(fineIds.has(row.id)){fineComplete=false;continue;}
        fineIds.add(row.id);finer.push(row);
      }
    };
    const withinLimit=()=>finer.length<=remainingCapacity;
    for(let hour=20;hour>=0;hour-=4){
      if(!withinLimit()){fineComplete=false;fineLimited=true;break;}
      const from=dayStart+hour*3600000,to=from+4*3600000;
      const range=new Date(from).toISOString()+'..'+new Date(to-1).toISOString();
      const block=await readWindow(range,from,to,
        {maxItems:remainingCapacity-finer.length+1});
      if(block.complete){
        add(block.items);
        if(!withinLimit()){fineComplete=false;fineLimited=true;break;}
        continue;
      }
      if(block.limited){
        add(block.items);fineComplete=false;fineLimited=true;break;
      }
      if(block.invalid||!block.overflow){
        add(block.items);fineComplete=false;break;
      }

      // An overfull four-hour interval is drilled into its four individual
      // hours. Do not add the coarse results to the fine inventory first:
      // the hourly partitions intentionally repeat those baseline IDs.
      // Recover only when every coarse ID appears in exactly one verified
      // hourly partition. Otherwise preserve both known sets as incomplete.
      const blockIds=new Set(block.items.map(x=>x.id));
      const hourly=[];
      let hoursComplete=true;
      for(let h=hour+3;h>=hour;h--){
        if(finer.length+hourly.length>remainingCapacity){
          hoursComplete=false;fineLimited=true;break;
        }
        const hFrom=dayStart+h*3600000,hTo=hFrom+3600000;
        const hRange=new Date(hFrom).toISOString()+'..'+new Date(hTo-1).toISOString();
        const part=await readWindow(hRange,hFrom,hTo,
          {maxItems:remainingCapacity-finer.length-hourly.length+1});
        hourly.push(...part.items);
        if(!part.complete){hoursComplete=false;fineLimited ||= part.limited;break;}
      }
      const hourlyIds=new Set(hourly.map(x=>x.id));
      const recovered=[...blockIds].every(id=>hourlyIds.has(id));
      const hourlyUnique=hourlyIds.size===hourly.length;
      if(hoursComplete&&recovered&&hourlyUnique&&!fineLimited&&withinLimit()){
        add(hourly);
        if(!withinLimit()){fineComplete=false;fineLimited=true;break;}
        continue;
      }
      // Incomplete refinement retains the coarse observations plus any
      // verified hourly observations, but it can never claim completeness.
      add(block.items);
      add(hourly);
      fineComplete=false;break;
    }
    const allBaselineRecovered=[...baselineIds].every(id=>fineIds.has(id));
    const uniqueFine=fineIds.size===finer.length;
    if(fineComplete&&allBaselineRecovered&&uniqueFine&&!broad.invalid)
      return {items:finer,complete:true,limited:false,invalid:false};

    // Preserve broad observations and verified finer observations. Never
    // replace known records with an empty or incomplete narrow search.
    const retained=new Map();
    for(const row of [...broad.items,...finer])retained.set(row.id,row);
    return {items:[...retained.values()],complete:false,
      limited:fineLimited||!withinLimit(),invalid:broad.invalid};
  }

  const gathered=[];
  let complete=true,capped=false,invalid=false;
  for(const day of dateDays.slice().reverse()){
    const remaining=WIDE_POLICY.maxRuns-gathered.length;
    if(remaining<0){complete=false;capped=true;break;}
    const dayResult=await collectDay(day,remaining);
    invalid ||= dayResult.invalid===true;
    if(!dayResult.complete)complete=false;
    const recent=dayResult.items.filter(x=>{
      const at=Date.parse(x?.created_at??'');
      return Number.isFinite(at)&&at>=cutoff&&at<=now+60000;
    });
    gathered.push(...recent);
    if(gathered.length>WIDE_POLICY.maxRuns||dayResult.limited){
      complete=false;capped=true;break;
    }
  }

  const rank={completed:4,in_progress:3,waiting:2,queued:1,pending:0};
  const map=new Map();
  for(const run of gathered){
    if(!goodId(run?.id)){complete=false;continue;}
    const previous=map.get(run.id);
    if(previous){
      complete=false;
      if((rank[run.status]??-1)>(rank[previous.status]??-1))map.set(run.id,run);
    }else map.set(run.id,run);
  }
  const all=[...map.values()].sort((a,b)=>
    Date.parse(b.created_at)-Date.parse(a.created_at)||b.id-a.id);
  if(all.length>WIDE_POLICY.maxRuns){complete=false;capped=true;}
  complete=complete&&!capped&&!invalid&&all.length<=WIDE_POLICY.maxRuns;
  return {
    items:all.slice(0,WIDE_POLICY.maxRuns),
    complete,
    coverage:RUN_STATUS_PARTITIONS.map(status=>({
      status,
      count:all.filter(run=>run.status===status||run.conclusion===status).length,
      complete
    })),
    apiCalls:runInventoryApiCalls,
    apiCallLimit:maxRunInventoryApiCalls
  };
}
async function readWorkflows(){
  const values=[];
  for(const file of workflowFiles){
    const response=await request('actions/workflows/'+file);
    values.push({file,state:response?.state??'UNAVAILABLE'});
  }
  return values;
}
async function findShards(month){
  const q='repo:'+CONTROL_REPO+' in:title "ZGMINI Wide Scout '+month+'"';
  const found=[];
  for(let p=1;p<=2;p++){
    const data=await request('search/issues?q='+encodeURIComponent(q)+
      '&per_page=100&page='+p);
    if(!Array.isArray(data?.items)||!Number.isSafeInteger(data.total_count)||
      data.total_count>200)stop('SHARD_SEARCH_INCOMPLETE');
    found.push(...data.items);
    if(data.items.length<100)break;
  }
  return found.filter(x=>!x.pull_request&&x.title?.startsWith('ZGMINI Wide Scout '+month+' #'));
}
async function readShardComments(n){
  const x=await paged('issues/'+n+'/comments',4,false,Date.now());
  if(!x.complete)stop('SHARD_PAGE_INCOMPLETE');
  return x.items;
}
export async function scoutWide(io,now){
  if(!io||!Number.isFinite(now)||
    ['getRuns','getIssues','getPulls','getWorkflows',
      'findShards','readShard','readShardComments','createShard','postComment']
      .some(k=>typeof io[k]!=='function'))stop('IO');
  const [runs,issues,pulls,workflows]=await Promise.all([
    io.getRuns(now),io.getIssues(now),io.getPulls(now),io.getWorkflows()
  ]);
  const scheduleWorkflowCounts=countHandoffScheduleRuns(runs.items);
  const report=evaluateWideSnapshot({
    runs:runs.items,issues:issues.items,pulls:pulls.items,
    workflows,scheduleWorkflowCounts,coverage:runs.coverage,
    complete:{runs:runs.complete,issues:issues.complete,pulls:pulls.complete}
  },now);
  const textReport=renderWideReport(report);
  const month=monthFor(now),previous=previousMonth(now);
  let shards=await loadShards(io,month);
  const previousShards=await loadShards(io,previous);
  const comments=recentComments([...previousShards,...shards]);
  let decision=reportDecision(comments,report,now),posted=0;
  if(decision==='REPORT'){
    // Other workers may have posted while GitHub inventory was read.
    shards=await loadShards(io,month);
    const current=recentComments([...previousShards,...shards]);
    decision=reportDecision(current,report,now);
    if(decision==='REPORT'){
      let target=await ensureShard(io,month,shards);
      shards=await loadShards(io,month);
      let selected=shards.find(x=>x.issue.number===target.number);
      // Re-read after selection: another worker may close or fill the shard.
      if(!selected||selected.issue.state!=='open'||
         selected.comments.length>=WIDE_POLICY.maxComments){
        const retryTarget=await ensureShard(io,month,shards);
        shards=await loadShards(io,month);
        selected=shards.find(x=>x.issue.number===retryTarget.number);
        if(!selected||selected.issue.state!=='open'||
           selected.comments.length>=WIDE_POLICY.maxComments)stop('SHARD_WRITE_SCOPE');
        target=retryTarget;
      }
      decision=reportDecision(recentComments([...previousShards,...shards]),report,now);
      if(decision==='REPORT'){
        let after;
        try{await io.postComment(target.number,textReport);}
        catch(error){
          after=await loadShards(io,month);
          if(!after.some(x=>x.comments.some(c=>c?.body?.includes(snapshotMarker(report))&&
             c.user?.login===BOT)))throw error;
        }
        // Reuse the exact readback that reconciled an uncertain POST.
        after??=await loadShards(io,month);
        if(!after.some(x=>x.comments.some(c=>c?.body?.includes(snapshotMarker(report))&&
           c.user?.login===BOT)))stop('READBACK');
        posted=1;
      }
    }
  }
  return {report,posted,decision,generated:textReport,
    runInventoryApiCalls:runs.apiCalls,
    runInventoryApiCallLimit:runs.apiCallLimit,
    operationalWrites:0,aiCalls:0,codeEdits:0};
}
export async function main(env=process.env){
  const event=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
  validateWideEvent(event,env);
  const result=await scoutWide({
    getRuns:recentRuns,
    getIssues:now=>paged('issues?state=open&labels=agent-handoff%2Chandoff-agent-pending'+
      '&sort=created&direction=desc',2,true,now),
    getPulls:now=>paged('pulls?state=open&sort=updated&direction=desc',5,false,now),
    getWorkflows:readWorkflows,
    findShards,
    readShard:n=>request('issues/'+n),
    readShardComments,
    createShard:async(month,index,title,marker)=>request('issues',{body:{
      title,body:marker+'\\n\\nGitHub-only wide scout evidence. No PC action.',
      labels:[]}}),
    postComment:(n,body)=>request('issues/'+n+'/comments',{body:{body}})
  },Date.now());
  if(env.GITHUB_STEP_SUMMARY)fs.appendFileSync(env.GITHUB_STEP_SUMMARY,
    '# GitHub 확대 능동 감시 R3\n\n'+result.generated+'\n\n댓글 저장: '+
    result.posted+' / 결정: '+result.decision+'\n');
  process.stdout.write(JSON.stringify({
    schema:WIDE_POLICY.version,
    runs:result.report.inventory.runs,
    issues:result.report.inventory.issues,
    pulls:result.report.inventory.pulls,
    completeness:result.report.inventory.complete,
    runInventoryApiCalls:result.runInventoryApiCalls,
    runInventoryApiCallLimit:result.runInventoryApiCallLimit,
    counts:result.report.counts,
    schedule:result.report.schedule,
    posted:result.posted,decision:result.decision,
    operationalWrites:0,aiCalls:0
  })+'\n');
  return result;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)
  main().catch(e=>{process.stderr.write(e.message+'\n');process.exitCode=1;})
    .finally(()=>process.stdout.write('ZGMINI_GITHUB_API_METRICS='+JSON.stringify(API_METRICS.snapshot())+'\n'));
