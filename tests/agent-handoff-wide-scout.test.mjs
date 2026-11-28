import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  WIDE_POLICY,HANDOFF_SCHEDULE_WORKFLOWS,evaluateWideSnapshot,
  reportDecision,renderWideReport,snapshotMarker,CONTROL_REPO,OWNER
} from '../agent-handoff/wide-scout.mjs';
import {validateWideEvent,scoutWide,RUN_STATUS_PARTITIONS,recentRuns,
  countHandoffScheduleRuns} from '../agent-handoff/wide-scout-runner.mjs';
const now=Date.parse('2026-11-16T15:00:00Z');
const recent='2026-11-16T14:00:00Z';
const older='2026-08-16T12:00:00Z';
const half='2026-11-12T13:00:00Z';
const workflows=[
  'agent-handoff-queue-board.yml',
  'agent-handoff-proactive-diagnostics.yml',
  'agent-handoff-deep-diagnostics.yml'
].map(file=>({file,state:'active'}));
const run=(id,created_at=recent,patch={})=>({
  id,created_at,status:'completed',conclusion:'cancelled',...patch
});
const issue=(n,created_at=half,patch={})=>({
  number:n,created_at,updated_at:created_at,state:'open',
  labels:[{name:'agent-handoff'},{name:'handoff-agent-pending'}],
  user:{login:OWNER},...patch
});
const pr=(n,created_at=half,patch={})=>({
  number:n,created_at,updated_at:created_at,state:'open',draft:false,
  labels:[{name:'agent-handoff-ci'}],user:{login:OWNER},...patch
});
const snapshot=(patch={})=>({
  runs:[],issues:[],pulls:[],workflows,
  scheduleWorkflowCounts:HANDOFF_SCHEDULE_WORKFLOWS.map(file=>({file,count:0})),
  complete:{runs:true,issues:true,pulls:true},...patch
});
test('expanded categories, old exclusion and newest-first',()=>{
  const sample=evaluateWideSnapshot(snapshot({
    runs:[
      run(1,older),
      run(2,'2026-11-14T14:00:00Z'),
      run(4,recent,{status:'in_progress',conclusion:null,run_started_at:half}),
      run(3,recent,{status:'completed',conclusion:'action_required'}),
      run(5,recent,{status:'completed',conclusion:'failure'})
    ],
    issues:[issue(90),issue(91,older)],
    pulls:[pr(77),pr(78,older)]
  }),now);
  assert.deepEqual(sample.counts,{
    failedHandledByR1:1,delayedRuns:1,cancelled:1,actionRequired:1,
    pendingHandoffs:1,waitingPRs:1
  });
  assert.equal(sample.inventory.oldExcluded,3);
  assert.deepEqual(sample.findings.map(x=>x.id),[4,3,2,90,77]);
  assert.doesNotMatch(renderWideReport(sample),/undefined|secret=/);
});
test('cancelled-run flood cannot hide a pending handoff from the 25-row report',()=>{
  const cancelled=Array.from({length:40},(_,i)=>run(1000+i,
    '2026-11-16T14:00:00Z'));
  const sample=evaluateWideSnapshot(snapshot({
    runs:cancelled,
    issues:[issue(900,'2026-11-12T13:00:00Z')],
    pulls:[pr(901,'2026-11-12T13:00:00Z')]
  }),now);
  assert.equal(sample.counts.cancelled,40);
  assert.equal(sample.counts.pendingHandoffs,1);
  assert.equal(sample.counts.waitingPRs,1);
  assert.equal(sample.findings.length,WIDE_POLICY.maxFindings);
  assert.equal(sample.omittedFindings,17);
  assert.ok(sample.findings.some(x=>x.kind==='HANDOFF_AGE_REVIEW'&&x.id===900));
  assert.ok(sample.findings.some(x=>x.kind==='PR_EVIDENCE_REVIEW'&&x.id===901));
  assert.equal(sample.findings.filter(x=>x.kind==='CANCELLED_RUN_REVIEW').length,23);
  assert.ok(sample.findings.every((x,i,a)=>!i||a[i-1].at>=x.at));
  const output=renderWideReport(sample);
  assert.match(output,/HANDOFF_AGE_REVIEW \[#900\]/);
  assert.match(output,/PR_EVIDENCE_REVIEW \[#901\]/);
  assert.doesNotMatch(output,/장애 확정.*cancelled=true/);
});
test('intentional skips and running less than two hours do not create incident',()=>{
  const r=evaluateWideSnapshot(snapshot({
    runs:[run(11,recent,{conclusion:'skipped'}),
      run(12,recent,{status:'queued',conclusion:null})]
  }),now);
  assert.equal(r.findings.length,0);
  assert.equal(r.hasActionableReview,false);
  assert.equal(reportDecision([],r,now),'NO_FINDINGS');
});
test('workflow disabled becomes actionable with no false scheduled claim',()=>{
  const w=structuredClone(workflows);w[1].state='disabled_manually';
  const r=evaluateWideSnapshot(snapshot({workflows:w}),now);
  assert.equal(r.schedule.observedRuns,0);
  assert.equal(r.hasActionableReview,true);
  assert.equal(reportDecision([],r,now),'REPORT');
  assert.match(renderWideReport(r),/disabled_manually/);
});
test('time bounds, identity, and pagination completeness stay explicit',()=>{
  const r=evaluateWideSnapshot(snapshot({runs:[run(10,older)],
    complete:{runs:false,issues:true,pulls:true}}),now);
  assert.equal(r.inventory.complete.runs,false);
  const invalid=evaluateWideSnapshot(snapshot({runs:[run(2),run(2)],
    issues:[issue(4,'not-date')],pulls:[pr(7),pr(7)]}),now);
  assert.deepEqual(invalid.inventory.invalid,{runs:1,issues:1,pulls:1});
  assert.deepEqual(invalid.inventory.complete,{runs:false,issues:false,pulls:false});
  assert.equal(invalid.hasActionableReview,true);
});
test('schedule inventory counts only the four Handoff workflows',()=>{
  const rows=[
    ...HANDOFF_SCHEDULE_WORKFLOWS.map((file,i)=>({
      id:100+i,event:'schedule',path:'.github/workflows/'+file
    })),
    {id:200,event:'workflow_dispatch',path:'.github/workflows/agent-handoff-queue-board.yml'},
    {id:201,event:'schedule',path:'.github/workflows/unrelated.yml'}
  ];
  const counts=countHandoffScheduleRuns(rows);
  assert.deepEqual(counts,HANDOFF_SCHEDULE_WORKFLOWS.map(file=>({file,count:1})));
  const report=evaluateWideSnapshot(snapshot({scheduleWorkflowCounts:counts}),now);
  assert.equal(report.schedule.observedRuns,4);
  assert.equal(report.schedule.inventoryComplete,true);
  const rendered=renderWideReport(report);
  assert.match(rendered,/최근 7일 Handoff 4개 Workflow Schedule 관측: 4/);
  assert.match(rendered,/agent-handoff-wide-scout.yml: 1회/);
});
test('schedule inventory is explicitly incomplete when the 1,600-run source scan is incomplete',()=>{
  const counts=HANDOFF_SCHEDULE_WORKFLOWS.map((file,i)=>({file,count:i===0?3:0}));
  const report=evaluateWideSnapshot(snapshot({
    scheduleWorkflowCounts:counts,
    complete:{runs:false,issues:true,pulls:true}
  }),now);
  assert.equal(report.schedule.observedRuns,3);
  assert.equal(report.schedule.inventoryComplete,false);
  assert.match(renderWideReport(report),/Handoff 4개 Workflow Schedule 관측: 3 \/ 인벤토리 미완전/);
});
test('schedule run count and workflow-level distribution participate in snapshot identity',()=>{
  const baseline=snapshot();
  const changed=snapshot({scheduleWorkflowCounts:HANDOFF_SCHEDULE_WORKFLOWS.map((file,i)=>({
    file,count:i===1?1:0
  }))});
  const first=evaluateWideSnapshot(baseline,now);
  const second=evaluateWideSnapshot(changed,now);
  assert.notEqual(snapshotMarker(first),snapshotMarker(second));
});
test('schedule count records must match the fixed four-workflow identity and valid counts',()=>{
  assert.throws(()=>evaluateWideSnapshot(snapshot({
    scheduleWorkflowCounts:[{file:'other.yml',count:1},...HANDOFF_SCHEDULE_WORKFLOWS.slice(1).map(file=>({file,count:0}))]
  }),now),/SCHEDULE_COUNT_SCOPE/);
  assert.throws(()=>evaluateWideSnapshot(snapshot({
    scheduleWorkflowCounts:HANDOFF_SCHEDULE_WORKFLOWS.map(file=>({file,count:-1}))
  }),now),/SCHEDULE_COUNT_SCOPE/);
});
test('bot-only duplicate and cooldown protections',()=>{
  const r=evaluateWideSnapshot(snapshot({runs:[run(33)]}),now);
  const body=renderWideReport(r);
  const c={id:123,created_at:recent,user:{login:'github-actions[bot]'},body};
  assert.equal(reportDecision([c],r,now),'DUPLICATE');
  assert.throws(()=>reportDecision([{...c,user:{login:OWNER}}],r,now),/LEDGER_AUTHOR_CONFLICT/);
  const newer=evaluateWideSnapshot(snapshot({runs:[run(34)]}),now);
  assert.equal(reportDecision([c],newer,now),'RATE_LIMIT');
  const aged={...c,created_at:'2026-11-15T04:00:00Z'};
  assert.equal(reportDecision([aged],newer,now),'REPORT');
  assert.match(snapshotMarker(r),/^[<]!-- ZGMINI_WIDE_SCOUT_R3 digest:[a-f0-9]{64} -->$/);
});
test('monthly shards preserve one report, readback, and deduplication',async()=>{
  const issues=[],comments=new Map(),posts=[];
  let nextIssue=2000;
  const io={
    getRuns:async()=>({items:[run(51)],complete:true}),
    getIssues:async()=>({items:[],complete:true}),
    getPulls:async()=>({items:[],complete:true}),
    getWorkflows:async()=>workflows,
    findShards:async month=>issues.filter(x=>x.title.startsWith('ZGMINI Wide Scout '+month+' #')),
    readShard:async n=>issues.find(x=>x.number===n),
    readShardComments:async n=>structuredClone(comments.get(n)||[]),
    createShard:async(month,index,title,marker)=>{
      const issue={number:nextIssue++,title,body:marker,state:'open',user:{login:OWNER}};
      issues.push(issue);comments.set(issue.number,[]);
      return issue;
    },
    postComment:async(n,body)=>{
      posts.push({n,body});
      comments.get(n).push({id:100+posts.length,created_at:recent,
        user:{login:'github-actions[bot]'},body});
    }
  };
  const first=await scoutWide(io,now);
  assert.equal(first.posted,1);
  assert.equal(first.operationalWrites,0);
  assert.equal(issues.length,1);
  assert.match(issues[0].title,/ZGMINI Wide Scout 2026-11 #1/);
  const again=await scoutWide(io,now);
  assert.equal(again.posted,0);
  assert.equal(again.decision,'DUPLICATE');
  assert.equal(posts.length,1);
  issues[0].body='forged marker';
  await assert.rejects(()=>scoutWide(io,now),/SHARD_IDENTITY/);
});
test('incomplete listings are reportable without treating absence as healthy',()=>{
  const report=evaluateWideSnapshot(snapshot({
    complete:{runs:false,issues:true,pulls:true}
  }),now);
  assert.equal(report.hasActionableReview,true);
  assert.equal(reportDecision([],report,now),'REPORT');
  assert.match(renderWideReport(report),/INCOMPLETE_EVIDENCE/);
});
test('workflow is guarded on Windows, least-privilege and no production writes',()=>{
  const s=readFileSync(new URL('../.github/workflows/agent-handoff-wide-scout.yml',import.meta.url),'utf8');
  assert.match(s,/cron: '13,28,43,58 \* \* \* \*'/);
  assert.doesNotMatch(s,/^  workflow_run:/m);assert.match(s,/issues:/);
  assert.doesNotMatch(s,/^  push:/m);
  assert.match(s,/pull-requests: read/);
  assert.match(s,/contents: read/);assert.match(s,/actions: read/);
  assert.match(s,/zgmini-handoff-ci-isolated/);
  assert.match(s,/ZGMINI_AGENT_HANDOFF_ENABLED/);
  assert.doesNotMatch(s,/contents: write|actions: write|pull_requests: write/);
});
test('event identity and owner provenance are strict',()=>{
  const e={repository:{private:true,full_name:CONTROL_REPO},
    schedule:WIDE_POLICY.schedule};
  const env={GITHUB_REPOSITORY:CONTROL_REPO,
    GITHUB_EVENT_PATH:'event.json',GITHUB_REF:'refs/heads/main',
    GITHUB_EVENT_NAME:'schedule'};
  assert.doesNotThrow(()=>validateWideEvent(e,env));
  assert.throws(()=>validateWideEvent({...e,schedule:'* * * * *'},env),/SCHEDULE/);
  assert.throws(()=>validateWideEvent(e,{...env,GITHUB_REF:'refs/heads/test'}),/SCOPE/);
  assert.throws(()=>validateWideEvent({...e,ref:'refs/heads/main'},
    {...env,GITHUB_EVENT_NAME:'push',GITHUB_ACTOR:OWNER}),/WIDE_SCOUT_RUNNER_EVENT/);
});


test('Public scheduled Wide Scout admits only the exact repository Owner and cron',()=>{
  const repository={full_name:CONTROL_REPO,id:1442936296,private:false,
    owner:{id:327938088,login:OWNER}};
  const event={repository,schedule:WIDE_POLICY.schedule};
  const env={GITHUB_REPOSITORY:CONTROL_REPO,GITHUB_EVENT_PATH:'event.json',
    GITHUB_REF:'refs/heads/main',GITHUB_EVENT_NAME:'schedule',GITHUB_ACTOR:OWNER};
  assert.doesNotThrow(()=>validateWideEvent(event,env));
  assert.throws(()=>validateWideEvent({...event,repository:{...repository,id:1}},env),/SCOPE/);
  assert.throws(()=>validateWideEvent({...event,repository:{...repository,owner:{id:1,login:'intruder'}}},env),/SCOPE/);
  assert.throws(()=>validateWideEvent({...event,schedule:'* * * * *'},env),/SCHEDULE/);
  const workflow=readFileSync(new URL('../.github/workflows/agent-handoff-wide-scout.yml',import.meta.url),'utf8');
  assert.match(workflow,/github\.event\.repository\.id == 1442936296/);
  assert.match(workflow,/github\.event\.repository\.owner\.id == 327938088/);
  assert.match(workflow,/github\.actor == 'ansqhd5774-Choi'/);
});

test('seven-day inventory queries all workflow conclusions by UTC day with fewer requests',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z');
 const data=[];
 for(const day of ['10','11','12','13','14','15','16']){
  for(let i=0;i<30;i++)data.push({id:10000+Number(day)*100+i,
   created_at:'2026-11-'+day+'T12:'+String(i).padStart(2,'0')+':00Z',
   status:'completed',conclusion:'failure'});
  for(let i=0;i<30;i++)data.push({id:20000+Number(day)*100+i,
   created_at:'2026-11-'+day+'T13:'+String(i).padStart(2,'0')+':00Z',
   status:'completed',conclusion:'cancelled'});
 }
 const calls=[];
 const requestRuns=async resource=>{
  calls.push(resource);
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const created=q.get('created'),page=Number(q.get('page'));
  assert.equal(q.has('status'),false,'one UTC-day query covers every run conclusion');
  let rows=data.filter(x=>x.created_at.slice(0,10)===created);
  rows.sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id);
  return {workflow_runs:rows.slice((page-1)*100,page*100)};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.complete,true);
 assert.equal(result.items.length,420);
 assert.equal(result.coverage.find(x=>x.status==='failure').count,210);
 assert.equal(result.coverage.find(x=>x.status==='cancelled').count,210);
 assert.ok(calls.length<=8,'one request per ordinary UTC day');
});

test('newest-first daily scan stops at the 1,600-run evidence cap and marks coverage incomplete',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z');
 const data=[];
 for(const day of ['10','11','12','13','14','15','16'])
  for(let i=0;i<300;i++)data.push({id:30000+Number(day)*1000+i,
   created_at:'2026-11-'+day+'T'+String(Math.floor(i/60)).padStart(2,'0')+':'+
     String(i%60).padStart(2,'0')+':00Z',status:'completed',conclusion:'cancelled'});
 const calls=[];
 const requestRuns=async resource=>{
  calls.push(resource);
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const day=q.get('created'),page=Number(q.get('page'));
  assert.equal(q.has('status'),false);
  const rows=data.filter(x=>x.created_at.slice(0,10)===day)
   .sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id);
  return {workflow_runs:rows.slice((page-1)*100,page*100)};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.complete,false);
 assert.equal(result.items.length,1600);
 assert.ok(result.items.every(x=>x.created_at>='2026-11-11T'));
 assert.ok(calls.length<=24,'stop querying older days after the cap is exceeded');
});

test('a saturated UTC day is recovered by disjoint four-hour windows',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z'),day='2026-11-16';
 const data=[];
 for(let hour=0;hour<15;hour++)for(let i=0;i<72;i++)
  data.push({id:50000+hour*72+i,
   created_at:new Date(Date.parse(day+'T00:00:00Z')+hour*3600000+i*50000).toISOString(),
   status:'completed',conclusion:'cancelled'});
 const calls=[];
 const requestRuns=async resource=>{
  calls.push(resource);
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const created=q.get('created'),page=Number(q.get('page'));
  let rows;
  if(created.includes('..')){
   const [from,to]=created.split('..');
   rows=data.filter(x=>x.created_at>=from&&x.created_at<=to);
  }else rows=data.filter(x=>x.created_at.slice(0,10)===created);
  rows.sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id);
  return {workflow_runs:rows.slice((page-1)*100,page*100)};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.complete,true);
 assert.equal(result.items.length,1080);
 assert.equal(result.coverage.find(x=>x.status==='cancelled').count,1080);
 assert.ok(calls.length<=32,'ten broad pages plus bounded four-hour and empty-day reads');
});

test('an overfull four-hour interval is recovered by disjoint hourly partitions',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z'),day='2026-11-16';
 const data=[];
 for(let hour=8;hour<12;hour++)for(let i=0;i<300;i++)
  data.push({id:80000+(hour-12)*300+i,
   created_at:new Date(Date.parse(day+'T00:00:00Z')+hour*3600000+i*10000).toISOString(),
   status:'completed',conclusion:'failure'});
 const calls=[];
 const requestRuns=async resource=>{
  calls.push(resource);
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const created=q.get('created'),page=Number(q.get('page'));
  let rows;
  if(created.includes('..')){
   const [from,to]=created.split('..');
   rows=data.filter(x=>x.created_at>=from&&x.created_at<=to);
  }else rows=data.filter(x=>x.created_at.slice(0,10)===created);
  rows.sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id);
  return {workflow_runs:rows.slice((page-1)*100,page*100)};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.complete,true);
 assert.equal(result.items.length,1200);
 assert.equal(new Set(result.items.map(x=>x.id)).size,1200);
 assert.equal(result.coverage.find(x=>x.status==='failure').count,1200);
 assert.ok(calls.length<=60,'the saturated four-hour interval is recovered within the shared partition budget');
});

test('failed finer partitions preserve known broad records and keep the day incomplete',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z'),day='2026-11-16';
 const data=Array.from({length:1080},(_,i)=>({
  id:70000+i,created_at:new Date(Date.parse(day+'T00:00:00Z')+(Math.floor(i/72))*3600000+(i%72)*50000).toISOString(),
  status:'completed',conclusion:'failure'
 }));
 const requestRuns=async resource=>{
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const created=q.get('created'),page=Number(q.get('page'));
  if(created.includes('..'))return {workflow_runs:[]};
  const rows=data.filter(x=>x.created_at.slice(0,10)===created)
   .sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id-a.id);
  return {workflow_runs:rows.slice((page-1)*100,page*100)};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.complete,false);
 assert.equal(result.coverage.find(x=>x.status==='failure').complete,false);
 assert.equal(result.items.length,1000);
 assert.ok(result.items.every(x=>data.some(y=>y.id===x.id)));
});

test('wrong-day records in a daily result fail closed and are never admitted',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z');
 const rogue={id:900001,created_at:'2026-11-15T12:00:00Z',status:'completed',conclusion:'failure'};
 const requestRuns=async resource=>{
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const created=q.get('created');
  return {workflow_runs:created==='2026-11-16'?[rogue]:[]};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.complete,false);
 assert.ok(!result.items.some(x=>x.id===rogue.id));
});

test('under-cap inventory makes one all-status request per UTC day',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z'),calls=[];
 const result=await recentRuns(time,async resource=>{
  calls.push(resource);
  const q=new URL(resource,'https://api.github.com/').searchParams;
  assert.equal(q.has('status'),false);
  assert.equal(q.get('per_page'),'100');
  assert.equal(q.get('page'),'1');
  return {workflow_runs:[]};
 });
 assert.equal(result.complete,true);
 assert.equal(result.items.length,0);
 assert.equal(calls.length,8);
 assert.ok(calls.every(x=>x.includes('created=')));
});
test('run inventory exposes a single cap covering broad pages and refinements',async()=>{
 const time=Date.parse('2026-11-16T15:00:00Z');
 const calls=[];
 const requestRuns=async resource=>{
  calls.push(resource);
  const q=new URL(resource,'https://api.github.com/').searchParams;
  const created=q.get('created'),page=Number(q.get('page'));
  let from,to;
  if(created.includes('..')){
   [from,to]=created.split('..');
  }else{
   from=created+'T00:00:00.000Z';
   to=new Date(Date.parse(from)+86400000).toISOString();
  }
  const start=Date.parse(from),end=Date.parse(to);
  const rows=Array.from({length:100},(_,i)=>({
   id:100000+calls.length*100+i,
   created_at:new Date(start+Math.floor((end-start)/2)).toISOString(),
   status:'completed',conclusion:'cancelled'
  }));
  return {workflow_runs:rows};
 };
 const result=await recentRuns(time,requestRuns);
 assert.equal(result.apiCalls,calls.length);
 assert.equal(result.apiCallLimit,WIDE_POLICY.maxRunInventoryApiCalls);
 assert.ok(result.apiCalls<=result.apiCallLimit);
 assert.equal(result.complete,false,'repeated full pages cannot be represented as complete when page/call bounds are reached');
});
test('status-partition coverage prevents a newest-300-only blind spot',()=>{
  assert.deepEqual(RUN_STATUS_PARTITIONS,[
    'failure','timed_out','cancelled','action_required',
    'queued','waiting','in_progress','pending'
  ]);
  assert.equal(WIDE_POLICY.maxRuns,1600);
  const report=evaluateWideSnapshot(snapshot({
    runs:[run(3,recent,{conclusion:'failure'})],
    coverage:[{status:'failure',count:200,complete:false},
      {status:'cancelled',count:10,complete:true}],
    complete:{runs:false,issues:true,pulls:true}
  }),now);
  assert.equal(report.inventory.complete.runs,false);
  assert.equal(report.inventory.statusCoverage[0].complete,false);
  assert.match(renderWideReport(report),/failure=200\(미완전\)/);
});

test('shard closing after selection recovers with a fresh authenticated shard',async()=>{
  const entries=[];const comments=new Map();let next=4000,closedOnce=false;
  const io={
    getRuns:async()=>({items:[],complete:true,coverage:[]}),
    getIssues:async()=>({items:[],complete:true}),
    getPulls:async()=>({items:[],complete:true}),
    getWorkflows:async()=>workflows.map((w,i)=>i===0?{...w,state:'disabled_manually'}:w),
    findShards:async()=>{
      // Close the first shard immediately before post-selection readback.
      if(entries.length===1&&!closedOnce){entries[0].state='closed';closedOnce=true;}
      return entries.map(x=>({...x}));
    },
    readShard:async n=>entries.find(x=>x.number===n),
    readShardComments:async n=>[...(comments.get(n)||[])],
    createShard:async(month,index,title,marker)=>{
      const item={number:next++,title,body:marker,state:'open',user:{login:OWNER}};
      entries.push(item);comments.set(item.number,[]);return item;
    },
    postComment:async(n,body)=>comments.get(n).push({
      id:1,created_at:recent,user:{login:'github-actions[bot]'},body
    })
  };
  const result=await scoutWide(io,now);
  assert.equal(result.posted,1);
  assert.equal(entries.length,2);
  assert.equal(entries[0].state,'closed');
  assert.equal(comments.get(entries[0].number).length,0);
  assert.equal(comments.get(entries[1].number).length,1);
});

test('full historical read window does not globally block shard rotation',()=>{
  const report=evaluateWideSnapshot(snapshot({workflows:workflows.map((w,i)=>
    i===0?{...w,state:'disabled_manually'}:w)}),now);
  const comments=Array.from({length:WIDE_POLICY.maxComments},(_,i)=>({
    id:i+1,created_at:older,user:{login:'github-actions[bot]'},body:'historical '+i
  }));
  assert.equal(reportDecision(comments,report,now),'REPORT');
});

test('shard filling after selection recovers without posting to full shard',async()=>{
  const entries=[],comments=new Map();let next=5000,filled=false;
  const io={
    getRuns:async()=>({items:[],complete:true}),
    getIssues:async()=>({items:[],complete:true}),
    getPulls:async()=>({items:[],complete:true}),
    getWorkflows:async()=>workflows.map((w,i)=>i===0?{...w,state:'disabled_manually'}:w),
    findShards:async()=>{
      if(entries.length===1&&!filled){
        comments.set(entries[0].number,Array.from({length:WIDE_POLICY.maxComments},
          (_,i)=>({id:i+1,created_at:older,user:{login:'github-actions[bot]'},body:'historical '+i})));
        filled=true;
      }
      return entries.map(x=>({...x}));
    },
    readShard:async n=>entries.find(x=>x.number===n),
    readShardComments:async n=>[...(comments.get(n)||[])],
    createShard:async(month,index,title,marker)=>{
      const item={number:next++,title,body:marker,state:'open',user:{login:OWNER}};
      entries.push(item);comments.set(item.number,[]);return item;
    },
    postComment:async(n,body)=>comments.get(n).push({
      id:9000,created_at:recent,user:{login:'github-actions[bot]'},body
    })
  };
  const result=await scoutWide(io,now);
  assert.equal(result.posted,1);
  assert.equal(entries.length,2);
  assert.equal(comments.get(entries[0].number).length,WIDE_POLICY.maxComments);
  assert.equal(comments.get(entries[1].number).length,1);
});

test('second shard closure preserves SHARD_WRITE_SCOPE safe stop',async()=>{
  const entries=[];const comments=new Map();let next=6000;
  const io={
    getRuns:async()=>({items:[],complete:true}),
    getIssues:async()=>({items:[],complete:true}),
    getPulls:async()=>({items:[],complete:true}),
    getWorkflows:async()=>workflows.map((w,i)=>i===0?{...w,state:'disabled_manually'}:w),
    findShards:async()=>{
      if(entries.length)entries.at(-1).state='closed';
      return entries.map(x=>({...x}));
    },
    readShard:async n=>entries.find(x=>x.number===n),
    readShardComments:async n=>[...(comments.get(n)||[])],
    createShard:async(month,index,title,marker)=>{
      const item={number:next++,title,body:marker,state:'open',user:{login:OWNER}};
      entries.push(item);comments.set(item.number,[]);return item;
    },
    postComment:async(n,body)=>comments.get(n).push({id:1,created_at:recent,
      user:{login:'github-actions[bot]'},body})
  };
  await assert.rejects(()=>scoutWide(io,now),/SHARD_WRITE_SCOPE/);
  assert.equal(entries.length,2);
  assert.equal([...comments.values()].reduce((sum,c)=>sum+c.length,0),0);
});


test('wide scout lost ACK reconciles with one exact bot marker readback and no retry',async()=>{
 const issues=[],comments=new Map();let writes=0,postReads=0;
 const io={getRuns:async()=>({items:[run(51)],complete:true}),getIssues:async()=>({items:[],complete:true}),getPulls:async()=>({items:[],complete:true}),getWorkflows:async()=>workflows,
  findShards:async month=>issues.filter(x=>x.title.startsWith('ZGMINI Wide Scout '+month+' #')),
  readShard:async n=>issues.find(x=>x.number===n),
  readShardComments:async n=>{if(writes)postReads++;return structuredClone(comments.get(n)||[])},
  createShard:async(month,index,title,marker)=>{const issue={number:2000,title,body:marker,state:'open',user:{login:OWNER}};issues.push(issue);comments.set(issue.number,[]);return issue;},
  postComment:async(n,body)=>{writes++;comments.get(n).push({id:100,created_at:recent,user:{login:'github-actions[bot]'},body});throw Error('lost ACK');}
 };
 const result=await scoutWide(io,now);
 assert.equal(result.posted,1);assert.equal(writes,1);assert.equal(postReads,1);
 const again=await scoutWide(io,now);assert.equal(again.posted,0);assert.equal(writes,1);
});


test('Public Wide Scout admission requires the exact public repository and Owner issue',()=>{
 const event={repository:{full_name:CONTROL_REPO,id:1442936296,private:false,owner:{id:327938088,login:OWNER}},
  action:'labeled',label:{name:'handoff-agent-pending'},
  issue:{user:{login:OWNER,id:327938088},state:'open',labels:[{name:'agent-handoff'}]}};
 const env={GITHUB_REPOSITORY:CONTROL_REPO,GITHUB_REF:'refs/heads/main',GITHUB_EVENT_PATH:'event.json',GITHUB_EVENT_NAME:'issues',GITHUB_ACTOR:OWNER};
 assert.doesNotThrow(()=>validateWideEvent(event,env));
 assert.throws(()=>validateWideEvent({...event,repository:{...event.repository,id:1}},env),/SCOPE|ISSUE_PROVENANCE/);
 assert.throws(()=>validateWideEvent({...event,issue:{...event.issue,user:{login:OWNER,id:1}}},env),/ISSUE_PROVENANCE/);
});
