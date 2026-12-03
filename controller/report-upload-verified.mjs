// A damaged installed operations policy must not suppress the specific BLOCKED
// receipt produced by entry.mjs. This is NOT a general policy fallback: the
// destination, report budget, run identity and failure code are all fixed.
export function resolveUploadPolicy(policyBytes,{pointer,runId,attempt,seat}={}){
 let policy;
 try{
  policy=JSON.parse(policyBytes);
  if(policy&&typeof policy==='object'&&!Array.isArray(policy)&&
     policy.controlRepository==='ansqhd5774-Choi/zgmini-pc-control'&&
     Number.isSafeInteger(policy.maxReportBytes)&&policy.maxReportBytes>0)
   return policy;
 }catch{}
 const report=pointer?.report;
 const fields=['schema','jobId','status','code','lastPass','firstFail',
  'operationalWrites','providerCalls','d1Writes'];
 if(!report||typeof report!=='object'||Array.isArray(report)||
    Object.keys(report).sort().join('|')!==fields.sort().join('|')||
    report.lastPass!=='EVENT_RECEIVED'||
    report.firstFail!=='EVENT_OR_REQUEST_VALIDATION'||
    !Number.isSafeInteger(pointer?.issueNumber)||pointer.issueNumber<1||
    !/^\d{1,20}$/.test(String(runId??''))||
    !/^\d{1,3}$/.test(String(attempt??''))||
    !/^[1-6]$/.test(String(seat??''))||
    report?.schema!=='ZGMINI_PC_RESULT_V1'||
    report.jobId!==`run-${runId}-${attempt}-seat-${seat}`||
    report.status!=='BLOCKED'||report.code!=='CONTROLLER_POLICY_UNAVAILABLE'||
    report.operationalWrites!==0||report.providerCalls!==0||report.d1Writes!==0)
  throw Object.assign(Error('REPORT_POLICY_UNAVAILABLE'),{code:'REPORT_POLICY_UNAVAILABLE'});
 return {controlRepository:'ansqhd5774-Choi/zgmini-pc-control',maxReportBytes:32768};
}

/**
 * Verify both public job-result artifacts after each idempotent upload.
 * No filesystem access and no arbitrary path from an Issue payload.
 */
import {createHash} from 'node:crypto';
const fail=code=>{throw Object.assign(new Error(code),{code});};

// Only the fixed read-only source preflight can return hundreds of file digests.
// Keep the complete original in the local request ledger. The transport copy
// explicitly marks omitted inventories, preserving status/uncertainty/identity.
export function projectSourcePreflightReport(report){
 if(report?.operation!=='pc-source-preflight'||(!report.result&&!report.prior))return null;
 const projected=JSON.parse(JSON.stringify(report));
 const original=JSON.stringify(report);
 let omitted=0;
 const visit=part=>{
  if(!part||typeof part!=='object')return;
  for(const field of ['writerSourceInventory','moduleSourceInventory']){
   const inventory=part[field];
   if(!inventory||!Array.isArray(inventory.files))continue;
   const files=inventory.files;
   inventory.filesCount=files.length;
   inventory.filesSha256=createHash('sha256').update(JSON.stringify(files)).digest('hex');
   inventory.filesHashRepresentation='COMPACT_JSON_UTF8';
   inventory.filesTransfer='OMITTED_SUMMARY_ONLY';
   delete inventory.files;
   omitted+=files.length;
  }
 };
 visit(projected.result);
 visit(projected.result?.result);
 visit(projected.result?.historicalCheckoutCandidate);
 visit(projected.result?.result?.historicalCheckoutCandidate);
 let priorSummarized=false;
 if(projected.prior&&typeof projected.prior==='object'){
  const prior=projected.prior;
  projected.prior={status:prior.status??null,code:prior.code??null,
   transfer:'SUMMARY_ONLY_PRIOR',
   fullPriorSha256:createHash('sha256').update(JSON.stringify(prior)).digest('hex')};
  priorSummarized=true;
 }
 if(!omitted&&!priorSummarized)return null;
 projected.reportTransfer={status:'SUMMARY_ONLY',
  reason:'SOURCE_INVENTORY_EXCEEDS_REPORT_BUDGET',
  fullReportSha256:createHash('sha256').update(original).digest('hex'),
  hashRepresentation:'COMPACT_JSON_UTF8',
  fullReportBytes:Buffer.byteLength(original),
  omittedFileEntries:omitted,
  priorSummarized,
  originalStored:'PC_REQUEST_LEDGER',
  fullInventoryTransferVerified:false};
 return projected;
}

function render(report,maxReportBytes){
 const txt=Object.entries(report).filter(([key])=>!['result','prior'].includes(key))
  .map(([key,value])=>`${key}=${typeof value==='object'?JSON.stringify(value):value}`).join('\r\n')+'\r\n';
 let json=JSON.stringify(report,null,2)+'\n';
 if(Buffer.byteLength(json)+Buffer.byteLength(txt)>maxReportBytes)
  json=JSON.stringify(report)+'\n';
 return {json,txt};
}

// Preserve all fields for ordinary reports. Large fixed A source inventories
// have an explicitly labeled summary-only transport; never silently truncate.
// The exact strings are used for both GitHub files and the Issue comment.
export function renderBoundedReport(report,maxReportBytes){
 let {json,txt}=render(report,maxReportBytes);
 if(Buffer.byteLength(json)+Buffer.byteLength(txt)>maxReportBytes){
  const projected=projectSourcePreflightReport(report);
  if(projected)({json,txt}=render(projected,maxReportBytes));
 }
 if(!Number.isSafeInteger(maxReportBytes)||maxReportBytes<1||
    Buffer.byteLength(json)+Buffer.byteLength(txt)>maxReportBytes)fail('REPORT_SIZE');
 return {json,txt};
}

// A quoted marker or another account's comment is not this run's receipt.
// An existing bot receipt with the same exact first-line identity but different
// content is ambiguous: never overwrite or silently accept conflicting evidence.
export function hasVerifiedReportComment(comments,{marker,body}){
 const tagged=comments.filter(comment=>
  comment?.user?.login==='github-actions[bot]'&&
  typeof comment.body==='string'&&comment.body.startsWith(marker+'\n'));
 if(tagged.some(comment=>comment.body!==body))fail('REPORT_COMMENT_CONTENT_CHANGED');
 return tagged.length>0;
}

// POST 201 or an earlier matching comment lookup is not a published
// receipt. Confirm the exact bot comment is remotely readable before success.
// Retry only GET: a lost POST outcome must never trigger a duplicate POST.
export async function confirmVerifiedReportComment({readComments,marker,body,
 wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
 for(let attempt=0;attempt<4;attempt++){
  try{
   if(hasVerifiedReportComment(await readComments(),{marker,body}))return true;
  }catch(error){
   // A changed receipt is evidence conflict, never an eventual-consistency miss.
   if(error?.code==='REPORT_COMMENT_CONTENT_CHANGED')throw error;
  }
  if(attempt<3)await wait(300*(attempt+1));
 }
 fail('REPORT_COMMENT_OUTCOME_UNKNOWN');
}

function verifyRemoteFile(response,bytes){
 if(response.status!==200)return false;
 const data=response.data;
 if(data?.type!=='file'||data?.encoding!=='base64'||typeof data.content!=='string')
  fail('REPORT_REMOTE_INVALID');
 // GitHub wraps valid base64 in CR/LF. Never accept arbitrary ignored
 // characters, impossible padding or noncanonical pad bits as verified bytes.
 const encoded=data.content.replace(/[\r\n]/g,'');
 if(!encoded||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded))
  fail('REPORT_REMOTE_INVALID');
 const remote=Buffer.from(encoded,'base64');
 if(remote.toString('base64')!==encoded)fail('REPORT_REMOTE_INVALID');
 if(!remote.equals(bytes))fail('REPORT_REMOTE_CONTENT_CHANGED');
 return true;
}

export async function uploadVerifiedReportPair({api,repository,runId,attempt,seat,json,txt,
 wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))}){
 const base=`results/${runId}-${attempt}-seat-${seat}`;
 const links=[];
 for(const [extension,contents] of [['json',json],['txt',txt]]){
  const file=base+'.'+extension,resource='contents/'+file;
  const bytes=Buffer.from(contents,'utf8');
  let verified=false,maxAttempts=3;
  const evidence={extension,initialGetStatus:null,putStatus:null,postPutGetStatus:null,putOutcomeUnknown:false};
  for(let n=0;n<maxAttempts&&!verified;n++){
   try{
    const existing=await api(resource);
    evidence.initialGetStatus=Number.isInteger(existing?.status)?existing.status:null;
    if(verifyRemoteFile(existing,bytes)){verified=true;break;}
    if(existing.status!==404)fail('REPORT_CONTENT_LOOKUP_FAILED');
    // A timed-out PUT can already have committed. Every attempt is followed
    // by a GET and a byte comparison; never infer success from HTTP 201/200.
    try{
     const put=await api(resource,'PUT',{
      message:`report: PC job ${runId}-${attempt} seat ${seat}`,
      content:bytes.toString('base64'),branch:'main'});
     evidence.putStatus=Number.isInteger(put?.status)?put.status:null;
     // GitHub can reject a stale branch tip while other workflows commit.
     if([409,422,429,500,502,503,504].includes(put?.status))maxAttempts=5;
    }catch{evidence.putOutcomeUnknown=true;/* following GET checks ambiguous PUT */}
    const after=await api(resource);
    evidence.postPutGetStatus=Number.isInteger(after?.status)?after.status:null;
    if(verifyRemoteFile(after,bytes)){verified=true;break;}
    if(after.status!==404)fail('REPORT_CONTENT_LOOKUP_FAILED');
   }catch(error){
    if(['REPORT_REMOTE_INVALID','REPORT_REMOTE_CONTENT_CHANGED'].includes(error?.code))
     throw error;
   }
   if(n<maxAttempts-1)await wait(250*(n+1)+Number(seat)*80);
  }
  if(!verified)throw Object.assign(new Error('REPORT_FILE_READBACK_NOT_VERIFIED'),{
   code:'REPORT_FILE_READBACK_NOT_VERIFIED',
   // Transport status only, never raw response, report bytes or credentials.
   evidence:{...evidence,maxAttempts},
  });
  links.push(`https://github.com/${repository}/blob/main/${file}`);
 }
 return links;
}

// #5514: reuse only a completed original delivery on the SAME Issue.
// A public summary alone cannot prove payload identity: the caller must
// supply the original report from the installed engine's exact-payload ledger.
export async function verifyReusedReportDelivery({api,repository,issueNumber,report,
 project,maxReportBytes,readComments}){
 try{
  const prior=report?.prior;
  if(repository!=='ansqhd5774-Choi/zgmini-pc-control'||
   !Number.isSafeInteger(issueNumber)||issueNumber<1||
   report?.reused!==true||report.reuseCode!=='DUPLICATE_REUSED_NO_EXECUTION'||
   report.status!=='PASS'||prior?.status!=='PASS'||prior.reused===true||
   prior.firstFail!==null||prior.protectedStateUnchanged!==true||
   prior.resourceLeasesRetained===true||prior.requestId!==report.requestId||
   prior.operation!==report.operation||prior.code!==report.code||
   prior.actualExecutionSha!==report.actualExecutionSha||
   !/^[a-f0-9]{40}$/.test(prior.actualExecutionSha??''))return false;
  const match=/^run-([0-9]{1,20})-([0-9]{1,3})-seat-([1-6])$/.exec(prior.jobId??'');
  if(!match||prior.jobId===report.jobId||Number(match[3])!==prior.seat)return false;
  const [,runId,attempt,seat]=match;
  const {json,txt}=renderBoundedReport(project(prior),maxReportBytes);
  const base=`results/${runId}-${attempt}-seat-${seat}`;
  const links=['json','txt'].map(ext=>`https://github.com/${repository}/blob/main/${base}.${ext}`);
  const marker=`<!-- zgmini-pc-result:${runId}:${attempt}:${seat} -->`;
  const published=JSON.parse(json);
  const notice=published.reportTransfer?.status==='SUMMARY_ONLY'?
   '\n\n**전송 범위: SUMMARY_ONLY — 파일별 목록은 PC 원장에만 보존. 이 댓글은 전체 inventory/해시의 원격 검증 증거가 아닙니다.**':'';
  const body=`${marker}\n**${published.status} — ${published.code}**${notice}\n\n실행: https://github.com/${repository}/actions/runs/${runId}\n\n${links.map(x=>'- '+x).join('\n')}\n\nJSON 결과:\n\n\`\`\`json\n${json}\`\`\`\n\nTXT 결과:\n\n\`\`\`text\n${txt}\`\`\`\n`;
  // Check same-Issue bot receipt before reading the two original files.
  if(!hasVerifiedReportComment(await readComments(),{marker,body}))return false;
  const tip=await api('git/ref/heads/main');
  const sha=tip?.data?.object?.sha;
  if(tip?.status!==200||!/^[a-f0-9]{40}$/.test(sha??''))return false;
  for(const [ext,content] of [['json',json],['txt',txt]]){
   const remote=await api('contents/'+base+'.'+ext+'?ref='+sha);
   if(!verifyRemoteFile(remote,Buffer.from(content,'utf8')))return false;
  }
  return true;
 }catch{return false;} // optional optimization, never a new execution gate
}
