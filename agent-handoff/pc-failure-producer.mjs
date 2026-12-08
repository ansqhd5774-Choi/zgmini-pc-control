// Metadata-only workflow_run on the approved isolated self-hosted runner.
// A verified bot Incident is directly routed in this job. No PC retry.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {MAX_HANDOFF_INVENTORY_ISSUES,preparePcFailureHandoff,preparePcSharedResourceWait,
  reconcileHandoffInventory, verifyPcFailureResultPair} from './pc-result-to-incident.mjs';
import {persistResourceWait,createResourceWaitInventory} from './resource-wait-ledger.mjs';
import {routeVerifiedBotIssue} from './bot-direct-route.mjs';
import {isPcJobRunName} from './contract.mjs';

const REPO = 'ansqhd5774-Choi/zgmini-pc-control';
const OWNER = 'ansqhd5774-Choi';
const BOT = 'github-actions[bot]';
const API = `https://api.github.com/repos/${REPO}`;
const MAX_PAGES = 5;
const MAX_QUEUE_PAGES = 20;
const MAX_HANDOFF_PAGES = 100;
const MAX_BYTES = 65536;

function stop(code) { throw new Error(`PC_HANDOFF_PRODUCER_${code}`); }
const issueNumber = number => Number.isSafeInteger(number) && number > 0;


export function assertCompletedPcJobEvent(event) {
  const run = event?.workflow_run;
  const privateRepository = event?.repository?.private === true;
  const publicOwnerRun = event?.repository?.private === false &&
      event.repository?.id === 1442936296 &&
      event.repository?.owner?.id === 327938088 &&
      run?.workflow_id === 404502862 &&
      run?.head_branch === 'main' &&
      run?.actor?.id === 327938088 &&
      run?.head_repository?.id === 1442936296 &&
      run?.head_repository?.owner?.id === 327938088;
  if (event?.action !== 'completed' || event.repository?.full_name !== REPO ||
      !(privateRepository || publicOwnerRun) || !isPcJobRunName(run?.name) ||
      run?.event !== 'issues' || run?.actor?.login !== OWNER ||
      run?.head_repository?.full_name !== REPO ||
      !/^([a-f0-9]{40})$/.test(run?.head_sha ?? '') ||
      run?.head_branch !== 'main' || run?.workflow_id !== 404502862 ||
      !issueNumber(run.id) || !Number.isSafeInteger(run.run_attempt) ||
      run.run_attempt < 1 || run.run_attempt > 999 ||
      typeof run.created_at !== 'string' ||
      !Number.isFinite(Date.parse(run.created_at))) stop('EVENT_NOT_ALLOWED');
  return {runId: run.id, attempt: run.run_attempt, since: run.created_at};
}

// Only transient, read-only GitHub failures can be isolated to one Seat.
// Authentication failures, malformed data, provenance conflicts and uncertain
// GitHub writes remain hard stops; these could invalidate another Seat too.
export async function scopedSeatRead(seat, phase, read, recordPending) {
  if (!issueNumber(seat) || seat>6 || !['RESULT_JSON','ORIGIN_ISSUE',
    'RESULT_TXT','RECEIPT_INVENTORY','HANDOFF_INVENTORY'].includes(phase) ||
    typeof read!=='function' || typeof recordPending!=='function')
    stop('SCOPED_READ_INPUT_INVALID');
  try { return {ready:true,value:await read()}; }
  catch(error) {
    const message=typeof error?.message==='string'?error.message:'';
    if (!['AbortError','TimeoutError'].includes(error?.name) &&
        !(error instanceof TypeError && /^fetch failed(?:$|:)/i.test(message)) &&
        !/^PC_HANDOFF_PRODUCER_GITHUB_HTTP_(408|429|5[0-9][0-9])$/.test(message))
      throw error;
    // No exception text, URL, original input or credentials enter the log.
    recordPending({seat,phase,reason:'TRANSIENT_GITHUB_READ_UNAVAILABLE'});
    return {ready:false};
  }
}

// Quarantine ONLY explicitly recognized pre-write contract violations.
// This rejects the affected Seat and leaves the entire run non-successful,
// while allowing unrelated Seats to finish their authenticated handoffs.
const SEAT_PROOF_CODES=new Set([
  'ISSUE_NOT_AUTHORIZED','REQUEST_JSON_INVALID','REQUEST_IDENTITY_INVALID',
  'RESULT_PROVENANCE_INVALID','REQUEST_ID_MISMATCH_STOP','CHAT_ID_MISMATCH_STOP',
  'OPERATION_MISMATCH_STOP','SOURCE_REPOSITORY_MISMATCH_STOP',
  'SOURCE_BRANCH_MISMATCH_STOP','SOURCE_SHA_MISMATCH_STOP',
  'CONTROL_SHA_INVALID','RESULT_STATUS_INVALID','FAILURE_FIELDS_INVALID',
  'FAILURE_RESULT_TEXT_INVALID','FAILURE_RESULT_STATUS_INVALID',
  'FAILURE_RESULT_PAIR_MISMATCH_STOP','WAIT_IDENTITY_INVALID'
]);
export function scopedSeatProof(seat, phase, verify, recordUnverified){
  if (!issueNumber(seat)||seat>6||
      !['FAILURE_IDENTITY','FAILURE_RESULT_PAIR','WAIT_IDENTITY'].includes(phase)||
      typeof verify!=='function'||typeof recordUnverified!=='function')
    stop('PROOF_SCOPE_INPUT_INVALID');
  try{return {ready:true,value:verify()};}
  catch(error){
    const code=typeof error?.message==='string'?error.message:'';
    if(!code.startsWith('PC_HANDOFF_')||
       !SEAT_PROOF_CODES.has(code.slice('PC_HANDOFF_'.length)))throw error;
    // Do not emit untrusted report contents or the exception message.
    recordUnverified({seat,phase,reason:'SEAT_PROOF_UNVERIFIED'});
    return {ready:false};
  }
}

const marker = (runId, attempt, seat) =>
  `<!-- zgmini-pc-result:${runId}:${attempt}:${seat} -->`;

/**
 * Receive only a bounded, complete issue-comment inventory from GitHub.
 * Never use a comment body as an instruction or a substitute for the report.
 */
export function findOriginalIssueNumber(comments, {runId, attempt, seat}) {
  if (!Array.isArray(comments) || comments.length > MAX_PAGES * 100) {
    stop('COMMENT_INVENTORY_INCOMPLETE');
  }
  const exact = marker(runId, attempt, seat);
  const matches = comments.filter(x => x?.user?.login === BOT &&
    typeof x.body === 'string' && x.body.split('\n')[0] === exact &&
    typeof x.issue_url === 'string');
  if (matches.length > 1) stop('DUPLICATE_RECEIPTS');
  if (!matches.length) return null;
  const suffix = matches[0].issue_url.match(
    /^https:\/\/api\.github\.com\/repos\/ansqhd5774-Choi\/zgmini-pc-control\/issues\/([1-9][0-9]*)$/);
  const number = suffix ? Number(suffix[1]) : 0;
  if (!issueNumber(number)) stop('RECEIPT_ISSUE_INVALID');
  return number;
}

// The global chronological comment inventory eventually exceeds its safety
// bound for historical workflow_run replay. Resolve one candidate from the
// authenticated request identity, then verify the exact original bot receipt.
// Search is a hint, never proof of receipt or authority.
export async function resolveTargetedReceipt({requestId,runId,attempt,seat},
  {searchIssues,readIssueComments}={}){
  if(typeof requestId!=='string'||!/^[a-z0-9-]{8,80}$/.test(requestId)||
    !issueNumber(runId)||!Number.isSafeInteger(attempt)||attempt<1||attempt>999||
    !issueNumber(seat)||seat>6||typeof searchIssues!=='function'||
    typeof readIssueComments!=='function')stop('TARGETED_RECEIPT_INPUT_INVALID');
  const result=await searchIssues(requestId);
  if(result?.incomplete_results!==false||
    !Number.isSafeInteger(result?.total_count)||result.total_count<0||
    result.total_count>100||!Array.isArray(result.items)||
    result.items.length!==result.total_count)
    stop('TARGETED_SEARCH_INCOMPLETE');
  const exact=result.items.filter(issue=>{
    if(!issueNumber(issue?.number)||issue.user?.login!==OWNER||
      !Array.isArray(issue.labels)||
      !issue.labels.some(label=>label.name==='pc-job')||
      typeof issue.body!=='string')return false;
    try{
      const body=JSON.parse(issue.body);
      return body?.schema==='ZGMINI_PC_JOB_V1'&&
        body.requestId===requestId;
    }catch{return false;}
  });
  if(exact.length>1)stop('TARGETED_ORIGINAL_ISSUE_AMBIGUOUS');
  if(exact.length===0)return null;
  const comments=await readIssueComments(exact[0].number);
  const number=findOriginalIssueNumber(comments,{runId,attempt,seat});
  if(number!==null&&number!==exact[0].number)
    stop('TARGETED_RECEIPT_ORIGIN_DRIFT');
  return number;
}

/**
 * A caller supplies GitHub I/O; no credentials or PC execution are available
 * to the converter. Only confirmed failure status can produce a new Issue.
 * Return states remain honest when uploads/receipts are absent.
 */
export async function processCompletedPcJob(event, {
  readReport, readComments, readIssue, listHandoffs, createHandoff,
  readReportText, listResourceWaitComments, createResourceWaitComment,
  readResourceWaitComment, routeHandoff, readTargetedReceipt,
  recordHandoff, invalidateHandoffs
}) {
  const run = assertCompletedPcJobEvent(event);
  if ([readReport, readComments, readIssue, listHandoffs, createHandoff]
    .some(fn => typeof fn !== 'function')) stop('IO_NOT_CONFIGURED');
  const result = {state: 'SCAN_COMPLETED', runId: run.runId, attempt: run.attempt,
    reportsObserved: 0, confirmedFailures: 0, newIssues: 0, reusedIssues: 0,
    routesRecorded: 0, routesReused: 0,
    waitsRecorded:0,waitsReused:0,waitsPostReconciled:0,waitProofPending:0,failureProofPending:0,
    missingReceipts: 0, seatReadPending: 0, seatReadProblems: [],
    seatProofUnverified:0, seatProofProblems:[],
    pcOperationalWrites: 0, automaticPcRetries: 0};
  const confirmRoute = async (prepared, number) => {
    if (typeof routeHandoff !== 'function') stop('ROUTE_NOT_CONFIGURED');
    const routed = await routeHandoff(prepared, number);
    if (routed?.state === 'ROUTE_RECORDED') result.routesRecorded++;
    else if (routed?.state === 'ROUTE_REUSED') result.routesReused++;
    else stop('ROUTE_RESULT_INVALID');
  };
  const recordPending=problem=>{
    result.seatReadPending++;
    result.seatReadProblems.push(problem);
  };
  const readSeat=(seat,phase,read)=>scopedSeatRead(seat,phase,read,recordPending);
  const verifySeat=(seat,phase,verify)=>scopedSeatProof(seat,phase,verify,
    problem=>{result.seatProofUnverified++;result.seatProofProblems.push(problem);});
  // A complete authenticated #68 snapshot is reused only within this six-seat run.
  const resourceWaitInventory=typeof listResourceWaitComments==='function'?
    createResourceWaitInventory(listResourceWaitComments):null;
  let comments = null, commentInventoryOverflow=false;
  const resolveOriginal=async(seat,report)=>{
    if(commentInventoryOverflow)
      return readSeat(seat,'RECEIPT_INVENTORY',()=>
        readTargetedReceipt({runId:run.runId,attempt:run.attempt,seat,
          requestId:report.requestId}));
    if(comments===null){
      try{
        const inventory=await readSeat(seat,'RECEIPT_INVENTORY',
          ()=>readComments(run.since));
        if(!inventory.ready)return {ready:false};
        comments=inventory.value;
      }catch(error){
        if(error?.message!=='PC_HANDOFF_PRODUCER_COMMENT_INVENTORY_LIMIT'||
          typeof readTargetedReceipt!=='function')throw error;
        commentInventoryOverflow=true;
        return readSeat(seat,'RECEIPT_INVENTORY',()=>
          readTargetedReceipt({runId:run.runId,attempt:run.attempt,seat,
            requestId:report.requestId}));
      }
    }
    return {ready:true,value:findOriginalIssueNumber(comments,{...run,seat})};
  };
  for (let seat = 1; seat <= 6; seat++) {
    const resultPath = `results/${run.runId}-${run.attempt}-seat-${seat}.json`;
    const observed=await readSeat(seat,'RESULT_JSON',()=>readReport(resultPath));
    if (!observed.ready) continue;
    const report=observed.value;
    if (report === null) continue;
    result.reportsObserved++;
    // Memory/seat lease contention is not a repair incident. Require the
    // original bot receipt and both immutable result files, then persist one
    // central wait record. Other BLOCKED codes remain out of this path.
    if(report.status==='BLOCKED'&&
      ['RESOURCE_WAIT_MEMORY','MEMORY_WAIT_ALREADY_ACTIVE','LEASE_BUSY'].includes(report.code)){
      const originalReceipt=await resolveOriginal(seat,report);
      if(!originalReceipt.ready)continue;
      const original=originalReceipt.value;
      if(original===null){result.missingReceipts++;continue;}
      const origin=await readSeat(seat,'ORIGIN_ISSUE',()=>readIssue(original));
      if(!origin.ready)continue;
      const originIssue=origin.value;
      if(typeof readReportText!=='function')stop('WAIT_TEXT_READER_MISSING');
      const txt=await readSeat(seat,'RESULT_TXT',
        ()=>readReportText(resultPath.replace(/\.json$/,'.txt')));
      if(!txt.ready)continue;
      const resultTxt=txt.value;
      const checked=verifySeat(seat,'WAIT_IDENTITY',()=>
        preparePcSharedResourceWait({originIssue,report,resultPath,resultTxt}));
      if(!checked.ready)continue;
      const wait=checked.value;
      if(wait.state==='WAIT_PROOF_UNVERIFIED'){result.waitProofPending++;continue;}
      if(wait.state!=='WAITING_SHARED_RESOURCE')stop('WAIT_CLASSIFICATION_STOP');
      const ledger=await persistResourceWait(wait.wait,{
        listComments:listResourceWaitComments,
        postComment:createResourceWaitComment,
        getComment:readResourceWaitComment,
        inventoryCache:resourceWaitInventory});
      if(ledger.state==='WAIT_RECORDED')result.waitsRecorded++;
       else if(ledger.state==='WAIT_REUSED')result.waitsReused++;
       else if(ledger.state==='WAIT_POST_RECONCILED')result.waitsPostReconciled++;
       else stop('WAIT_LEDGER_RESULT_INVALID');
      continue;
    }
    // No Issue is created from BLOCKED, STATE_UNKNOWN or successful results.
    if (!['FAIL', 'RUNTIME_FAILED'].includes(report.status)) continue;
    const originalReceipt=await resolveOriginal(seat,report);
    if(!originalReceipt.ready)continue;
    const original=originalReceipt.value;
    if (original === null) { result.missingReceipts++; continue; }
    const origin=await readSeat(seat,'ORIGIN_ISSUE',()=>readIssue(original));
    if(!origin.ready)continue;
    const originIssue=origin.value;
    const checked=verifySeat(seat,'FAILURE_IDENTITY',()=>
      preparePcFailureHandoff({originIssue,report,resultPath}));
    if(!checked.ready){
      // A public projection is an observation, never full incident proof.
      // Classify only the exact redacted envelope after the existing denial.
      if(event.repository?.private===false&&report.schema==='ZGMINI_PC_RESULT_V1'&&
        report.jobId===`run-${run.runId}-${run.attempt}-seat-${seat}`&&report.seat===seat&&
        report.code==='PUBLIC_RESULT_CODE_REDACTED'&&
        report.reportTransfer?.status==='SUMMARY_ONLY'&&
        report.reportTransfer?.code==='PUBLIC_REPOSITORY_REDACTED'&&
        !Object.hasOwn(report,'controlRepository')&&!Object.hasOwn(report,'chatId')){
        result.seatProofProblems.at(-1).reason='PUBLIC_SUMMARY_FULL_PROOF_UNAVAILABLE';
      }
      continue;
    }
    const prepared=checked.value;
    // A failure-proof fixture is eligible for exclusion only after the
    // authenticated original request agrees with the published result.
    if (prepared.state === 'NOT_ELIGIBLE') continue;
    if (prepared.state !== 'READY_TO_ENQUEUE') stop('STATE_DRIFT');
    if (typeof readReportText !== 'function') stop('FAILURE_TEXT_READER_MISSING');
    const txt=await readSeat(seat,'RESULT_TXT',
      ()=>readReportText(resultPath.replace(/\.json$/, '.txt')));
    if(!txt.ready)continue;
    const resultTxt=txt.value;
    const verifiedPair=verifySeat(seat,'FAILURE_RESULT_PAIR',()=>
      verifyPcFailureResultPair({report,resultTxt}));
    if(!verifiedPair.ready)continue;
    const pair=verifiedPair.value;
    if (pair.state === 'EVIDENCE_PAIR_MISSING') {
      result.failureProofPending++; continue;
    }
    result.confirmedFailures++;
    const snapshot=await readSeat(seat,'HANDOFF_INVENTORY',()=>listHandoffs());
    if(!snapshot.ready)continue;
    const decision = reconcileHandoffInventory(prepared, snapshot.value);
    if (decision.state === 'REUSE_EXISTING') {
      // A closed original incident is already disposed. Keep its fingerprint
      // as a dedup anchor without writing an obsolete pending-agent route.
      if (!decision.closed) await confirmRoute(prepared, decision.issueNumber);
      result.reusedIssues++; continue;
    }
    let created;
    try { created = await createHandoff(prepared); }
    catch {
      // Lost POST response: read the ledger once, never blindly POST again.
      await invalidateHandoffs?.();
      const after = reconcileHandoffInventory(prepared, await listHandoffs());
      if (after.state !== 'REUSE_EXISTING') stop('POST_OUTCOME_UNKNOWN');
      if (!after.closed) await confirmRoute(prepared, after.issueNumber);
      result.reusedIssues++;
      continue;
    }
    if (!issueNumber(created?.number)) stop('CREATE_RECEIPT_INVALID');
    const verified = await readIssue(created.number);
    if (verified?.repository !== REPO || verified?.user?.login !== BOT ||
        verified.body !== prepared.body ||
        !verified.labels?.some(x => x.name === 'agent-handoff')) {
      stop('CREATE_READBACK_STOP');
    }
    await recordHandoff?.(verified);
    await confirmRoute(prepared, created.number);
    result.newIssues++;
  }
  if (result.seatReadPending) {
    // Preserve partial success counters while clearly marking incomplete
    // observations, including runs with zero successfully read JSON reports.
    result.state='PARTIAL_SEAT_READ_PENDING';
  } else if(result.seatProofUnverified){
    result.state='PARTIAL_SEAT_PROOF_UNVERIFIED';
  } else if (!result.reportsObserved) {
    // A cancelled parent run can have no per-seat result; do not report
    // the same cancellation as a second intake execution failure.
    // The parent is still CANCELLED, and no runtime success is inferred.
    if (event.workflow_run.conclusion === 'cancelled') {
      result.state = 'UPSTREAM_CANCELLED_NO_REPORT';
      result.requiresOwnerReview = true;
      result.pcRuntimeVerified = false;
    } else result.state = 'NO_PUBLISHED_RESULTS';
  }
  else if (result.missingReceipts) result.state = 'PARTIAL_RECEIPT_PENDING';
  else if (result.failureProofPending) result.state = 'PARTIAL_FAILURE_EVIDENCE_PENDING';
  else if (result.waitProofPending) result.state = 'PARTIAL_WAIT_EVIDENCE_PENDING';
  else if (result.waitsRecorded || result.waitsReused || result.waitsPostReconciled)
    result.state = 'WAITING_SHARED_RESOURCE_RECORDED';
  return Object.freeze(result);
}


// Run-local inventory only: no cross-run cache or persistent authority.
// A validated snapshot is reused across Seats after exact Issue readback;
// an ambiguous POST invalidates it before authoritative re-read.
export function createRunScopedHandoffInventory(load){
 if(typeof load!=='function')stop('HANDOFF_CACHE_LOADER_INVALID');
 let snapshot;
 return Object.freeze({
  async list(){
   if(snapshot)return {repository:REPO,complete:true,issues:[...snapshot]};
   const loaded=await load();
   if(loaded?.repository!==REPO||loaded.complete!==true||
      !Array.isArray(loaded.issues)||loaded.issues.length>MAX_HANDOFF_INVENTORY_ISSUES)
    stop('HANDOFF_CACHE_LOAD_UNVERIFIED');
   snapshot=[...loaded.issues];
   return {repository:REPO,complete:true,issues:[...snapshot]};
  },
  record(issue){
   if(!snapshot||issue?.repository!==REPO||!issueNumber(issue.number)||
      issue.user?.login!==BOT||typeof issue.body!=='string'||
      !issue.labels?.some(x=>x.name==='agent-handoff'))
    stop('HANDOFF_CACHE_RECEIPT_INVALID');
   if(snapshot.some(x=>x.number===issue.number))stop('HANDOFF_CACHE_DUPLICATE');
   snapshot.push({...issue});
  },
  invalidate(){snapshot=undefined;}
 });
}

// Metadata-only adapter, never invoked by a pc-job Controller.
async function request(resource, {method = 'GET', body, missingOk = false} = {}) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) stop('TOKEN_NOT_CONFIGURED');
  const response = await fetch(`${API}/${resource}`, {method,
    headers: {Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? {'Content-Type': 'application/json'} : {})},
    ...(body ? {body: JSON.stringify(body)} : {}), signal: AbortSignal.timeout(25000)});
  if (missingOk && response.status === 404) return null;
  if (!response.ok) stop(`GITHUB_HTTP_${response.status}`);
  return response.json();
}

async function completePages(endpoint, label, maxPages=MAX_PAGES) {
  const rows = [];
  for (let page = 1; page <= maxPages; page++) {
    const part = await request(`${endpoint}${endpoint.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    if (!Array.isArray(part)) stop(`${label}_INVENTORY_INVALID`);
    rows.push(...part);
    if (part.length < 100) return rows;
  }
  stop(`${label}_INVENTORY_LIMIT`);
}

/**
 * Read to the actual final page; 500 records is not a GitHub-wide limit.
 * A fully occupied last safety-bound page is UNKNOWN, never an empty tail.
 * Page-level integrity and the final empty/short page are mandatory.
 */
export async function completeHandoffPages(readPage,maxPages=MAX_HANDOFF_PAGES){
  if(typeof readPage!=='function'||!Number.isSafeInteger(maxPages)||
      maxPages<1||maxPages>MAX_HANDOFF_PAGES)stop('HANDOFF_SCAN_INPUT_INVALID');
  const issues=[];
  for(let page=1;page<=maxPages;page++){
    const rows=await readPage(page);
    if(!Array.isArray(rows)||rows.length>100)
      stop('HANDOFF_INVENTORY_INVALID');
    issues.push(...rows);
    if(rows.length<100) return issues;
  }
  stop('HANDOFF_INVENTORY_LIMIT');
}

// This is a validation cache, not a source-of-truth cache. Every page is
// revalidated against GitHub via If-None-Match before reuse. 304 proves the
// server representation is unchanged; failed validation never reuses cache.
export function conditionalHandoffPageReader(fetchPage){
  if(typeof fetchPage!=='function')stop('HANDOFF_PAGE_READER_INVALID');
  const cached=new Map();
  return async page=>{
    const previous=cached.get(page);
    const response=await fetchPage(page,previous?.etag||null);
    if(response?.status===304){
      if(!previous?.etag)stop('HANDOFF_CACHE_304_WITHOUT_PROOF');
      return previous.rows;
    }
    if(response?.status!==200||!Array.isArray(response.rows)||
       response.rows.length>100)stop('HANDOFF_PAGE_UNVERIFIED');
    if(typeof response.etag==='string'&&response.etag.length>0)
      cached.set(page,{etag:response.etag,rows:response.rows});
    else cached.delete(page);
    return response.rows;
  };
}

export async function main(env = process.env) {
  if (env.GITHUB_REPOSITORY !== REPO || env.GITHUB_EVENT_NAME !== 'workflow_run' ||
      !env.GITHUB_EVENT_PATH) stop('ENVIRONMENT_NOT_ALLOWED');
  const event = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
  // Shared by pre-write dedup and post-create routing. A fresh conditional
  // GET is performed for every page on every call, including readback.
  const getHandoffPage=conditionalHandoffPageReader(async(page,etag)=>{
    const headers={
      Authorization:`Bearer ${env.GITHUB_TOKEN||''}`,
      Accept:'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28',
      ...(etag?{'If-None-Match':etag}:{})
    };
    if(!env.GITHUB_TOKEN)stop('TOKEN_NOT_CONFIGURED');
    const response=await fetch(
      API+'/issues?state=all&labels=agent-handoff&per_page=100&page='+page,
      {headers,signal:AbortSignal.timeout(25000)});
    if(response.status===304)return {status:304};
    if(!response.ok)stop('GITHUB_HTTP_'+response.status);
    return {status:200,etag:response.headers.get('etag'),
      rows:await response.json()};
  });
  const handoffInventory=createRunScopedHandoffInventory(async()=>{
    return {repository:REPO,complete:true,
      issues:(await completeHandoffPages(getHandoffPage))
        .filter(x=>!x.pull_request).map(x=>({...x,repository:REPO}))};
  });
  const listHandoffs=handoffInventory.list;
  const recordHandoff=handoffInventory.record;
  const invalidateHandoffs=handoffInventory.invalidate;
  const report = await processCompletedPcJob(event, {
    readReport: async resultPath => {
      const content = await request(`contents/${resultPath}?ref=main`, {missingOk: true});
      if (content === null) return null;
      if (content.encoding !== 'base64' || typeof content.content !== 'string' ||
          content.size > MAX_BYTES) stop('RESULT_CONTENT_INVALID');
      const decoded = Buffer.from(content.content.replace(/\s/g, ''), 'base64');
      if (decoded.length > MAX_BYTES) stop('RESULT_SIZE_STOP');
      return JSON.parse(decoded.toString('utf8'));
    },
    readComments: async since => completePages(
      `issues/comments?since=${encodeURIComponent(since)}`, 'COMMENT'),
    readTargetedReceipt: candidate => resolveTargetedReceipt(candidate,{
      searchIssues:async requestId=>{
        const q=`repo:${REPO} is:issue in:body "${requestId}"`;
        if(!env.GITHUB_TOKEN)stop('TOKEN_NOT_CONFIGURED');
        const response=await fetch(
          'https://api.github.com/search/issues?q='+encodeURIComponent(q)+
            '&per_page=100',{
            headers:{Authorization:`Bearer ${env.GITHUB_TOKEN}`,
              Accept:'application/vnd.github+json',
              'X-GitHub-Api-Version':'2022-11-28'},
            signal:AbortSignal.timeout(25000)});
        if(!response.ok)stop('GITHUB_HTTP_'+response.status);
        return response.json();
      },
      readIssueComments:number=>completePages(
        `issues/${number}/comments`,'TARGETED_RECEIPT')
    }),
    readIssue: async number => {
      const item = await request(`issues/${number}`);
      return {...item, repository: REPO};
    },
    listHandoffs,recordHandoff,invalidateHandoffs,
    createHandoff: async prepared => request('issues', {method: 'POST',
      body: {title: `agent-handoff ${prepared.incidentId}`,
        labels: ['agent-handoff'], body: prepared.body}}),
    routeHandoff: (prepared, number) => routeVerifiedBotIssue(prepared, number, {
      readIssue: async n => ({...await request(`issues/${n}`), repository: REPO}),
      listHandoffs,
      listIssueComments: n => completePages(`issues/${n}/comments`, 'ROUTE_COMMENT', 4),
      postIssueComment: (n, body) => request(`issues/${n}/comments`, {method:'POST', body:{body}}),
      addIssueLabel: (n, label) => request(`issues/${n}/labels`, {method:'POST', body:{labels:[label]}})
    }),
    readReportText: async resultPath => {
      const content=await request(`contents/${resultPath}?ref=main`,{missingOk:true});
      if(content===null)return null;
      if(content.encoding!=='base64'||typeof content.content!=='string'||
        !Number.isSafeInteger(content.size)||content.size>MAX_BYTES)
        stop('WAIT_TEXT_CONTENT_INVALID');
      const decoded=Buffer.from(content.content.replace(/\s/g,''),'base64');
      if(decoded.length!==content.size)stop('WAIT_TEXT_SIZE_MISMATCH');
      return decoded.toString('utf8');
    },
    listResourceWaitComments:()=>completePages('issues/68/comments',
      'RESOURCE_WAIT',MAX_QUEUE_PAGES),
    createResourceWaitComment:body=>request('issues/68/comments',
      {method:'POST',body:{body}}),
    readResourceWaitComment:id=>request(`issues/comments/${id}`)
  });
  process.stdout.write(`${JSON.stringify(report)}\n`);
  if (['PARTIAL_SEAT_READ_PENDING','PARTIAL_SEAT_PROOF_UNVERIFIED',
    'PARTIAL_RECEIPT_PENDING',
    'PARTIAL_FAILURE_EVIDENCE_PENDING',
    'PARTIAL_WAIT_EVIDENCE_PENDING',
    'NO_PUBLISHED_RESULTS'].includes(report.state)) process.exitCode = 1;
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
}
