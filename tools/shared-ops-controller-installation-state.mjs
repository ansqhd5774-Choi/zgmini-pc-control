// Read-only projection. A trusted observation adapter must supply the complete
// Controller inventory, including closed issues with unsettled execution.
import {validateUpdateRequest} from './maintenance-contract.mjs';
import {createHash} from 'node:crypto';
const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v);
const iso=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
export function projectControllerInstallationInventory(e,{now,maxAgeMs}={}){
 if(e?.authenticated!==true||e.publicationAllowed!==true||e.complete!==true||e.scope!=='controller-installation'||!hash(e.evidenceSha256)||!iso(e.observedAt)||!iso(now)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||Date.parse(e.observedAt)>Date.parse(now)||Date.parse(now)-Date.parse(e.observedAt)>maxAgeMs||!Array.isArray(e.entries)||e.entries.length>256)return null;
 const ids=new Set(),issues=new Set(),rows=[];
 for(const x of e.entries){
  const q=x?.request,a=x?.receiver,b=x?.execution;
  if(!q||q.approvalVerified!==true||!/^pc-update-[a-f0-9-]{36}$/.test(q.requestId??'')||!Number.isSafeInteger(q.issueNumber)||q.issueNumber<1||!hash(q.bodyDigest)||!sha(q.targetSha)||ids.has(q.requestId)||issues.has(q.issueNumber))return null;
  ids.add(q.requestId);issues.add(q.issueNumber);
  if(a===null&&b===null&&x.waitingVerified===true){rows.push({key:q.requestId,state:'WAITING'});continue;}
  if(a?.schema!=='ZGMINI_PC_MAINTENANCE_LEDGER_V1'||a.requestId!==q.requestId||a.issueNumber!==q.issueNumber||a.bodyDigest!==q.bodyDigest||a.targetControllerSha!==q.targetSha||!hash(a.fingerprint)||b?.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||b.requestId!==q.requestId||b.targetSha!==q.targetSha||b.fingerprint!==a.fingerprint)return null;
  if(b.status==='RUNNING'&&a.status==='RUNNING'&&x.executionOwnerVerified===true)rows.push({key:q.requestId,state:'RUNNING'});
  else if(['BLOCKED','RECOVERY_REQUIRED'].includes(b.status)&&x.unsettledVerified===true)rows.push({key:q.requestId,state:'BLOCKED'});
  else if(['PASS','ROLLED_BACK','BLOCKED'].includes(b.status)&&x.terminalVerified===true)continue;
  else return null;
 }
 rows.sort((a,b)=>a.key.localeCompare(b.key));
 return {scope:'installation',coverage:'CONTROLLER_ONLY',authenticated:true,complete:true,publicationAllowed:true,observedAt:e.observedAt,evidenceSha256:createHash('sha256').update(JSON.stringify([e.evidenceSha256,rows])).digest('hex'),rows};
}

// Enumerate bounded local ledger evidence without mutating the receiver.
// Completeness of local files is NOT completeness of approved GitHub requests.
export function collectControllerLedgerEvidence({io,root,join,readStatus}={}){
 const fail=diagnosticCode=>({schema:'ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1',complete:false,entries:[],diagnosticCode});
 const known=new Set(['UNSAFE_DIRECTORY','LEDGER_LIMIT','UNSAFE_LEDGER','LEDGER_CHANGED']);
 try{
  const dirs=['requests','ledger'].map(n=>join(root,n));
  const list=dir=>{const st=io.lstatSync(dir);if(!st.isDirectory()||st.isSymbolicLink())throw Error('UNSAFE_DIRECTORY');
   const names=io.readdirSync(dir).sort();if(names.length>4096)throw Error('LEDGER_LIMIT');return names;};
  const before=dirs.map(list),entries=[];
  const read=(dir,name)=>{const p=join(dir,name),s=io.lstatSync(p);if(!s.isFile()||s.isSymbolicLink()||s.nlink!==1||s.size>262144)throw Error('UNSAFE_LEDGER');
   const bytes=io.readFileSync(p);if(bytes.length!==s.size)throw Error('LEDGER_CHANGED');return {bytes,value:JSON.parse(bytes.toString('utf8'))};};
  const seen=new Set(),pins=[];
  for(const name of before[0]){
   if(!/^[a-f0-9]{64}\.json$/.test(name))continue;
   const a=read(dirs[0],name),v=a.value;
   if(!/^pc-update-[a-f0-9-]{36}$/.test(v.requestId??''))continue;
   if(name!==createHash('sha256').update(v.requestId).digest('hex')+'.json'||seen.has(v.requestId))return fail('REQUEST_IDENTITY_MISMATCH');
   seen.add(v.requestId);pins.push([dirs[0],name,a.bytes]);
   const filename=v.requestId+'.json';
   const b=before[1].includes(filename)?read(dirs[1],filename):null;
   if(b)pins.push([dirs[1],filename,b.bytes]);
   const status=readStatus(v.requestId);
   if(status?.status!=='STATUS'||status.ledgerReadbackCode||status.lockReadbackCode||JSON.stringify(status.ledger)!==JSON.stringify(b?.value??null))return fail('STATUS_READBACK_MISMATCH');
   entries.push({requestId:v.requestId,issueNumber:v.issueNumber,targetSha:v.targetControllerSha,receiverStatus:v.status,executionStatus:b?.value?.status??null,approvalEvidence:{receiver:{schema:v.schema,requestId:v.requestId,issueNumber:v.issueNumber,targetControllerSha:v.targetControllerSha,bodyDigest:v.bodyDigest,fingerprint:v.fingerprint},execution:b?{schema:b.value.schema,requestId:b.value.requestId,targetSha:b.value.targetSha,installedShaBefore:b.value.installedShaBefore}:null},receiverSha256:createHash('sha256').update(a.bytes).digest('hex'),executionSha256:b?createHash('sha256').update(b.bytes).digest('hex'):null});
  }
  const orphanNames=before[1].filter(n=>/^pc-update-[a-f0-9-]{36}\.json$/.test(n)&&!seen.has(n.slice(0,-5)));
  const orphanDiagnostics=[];
  for(const filename of orphanNames.slice(0,32)){
   const b=read(dirs[1],filename);
   pins.push([dirs[1],filename,b.bytes]);
   const expectedReceiverFilename=createHash('sha256').update(filename.slice(0,-5)).digest('hex')+'.json';
   orphanDiagnostics.push({filename,sha256:createHash('sha256').update(b.bytes).digest('hex'),expectedReceiverFilename,receiverFilePresent:before[0].includes(expectedReceiverFilename)});
  }
  if(JSON.stringify(before)!==JSON.stringify(dirs.map(list))||pins.some(([d,n,b])=>!read(d,n).bytes.equals(b)))return fail('LEDGER_CHANGED');
  if(orphanNames.length)return {...fail('ORPHAN_EXECUTION_LEDGER'),orphanCount:orphanNames.length,orphanDiagnostics,truncated:orphanNames.length>orphanDiagnostics.length};
  return {schema:'ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1',complete:true,scope:'LOCAL_LEDGER_ONLY',entries};
 }catch(e){return fail(known.has(e?.message)?e.message:e instanceof SyntaxError?'LEDGER_JSON_INVALID':e?.code==='ENOENT'?'LEDGER_PATH_MISSING':e?.code==='EACCES'||e?.code==='EPERM'?'LEDGER_ACCESS_DENIED':'LEDGER_READ_FAILED');}
}

 // Historical approval verification is not authorization to execute again.
export function verifyControllerLedgerApproval({issue,manifestBytes,receiver,execution}={}){
 try{
  if(issue?.user?.id!==327938088||issue.user.login!=='ansqhd5774-Choi'||issue.pull_request||issue.number!==receiver?.issueNumber||typeof issue.body!=='string'||!Buffer.isBuffer(manifestBytes))return null;
  const request=JSON.parse(issue.body),digest=v=>createHash('sha256').update(v).digest('hex');
  if(receiver.schema!=='ZGMINI_PC_MAINTENANCE_LEDGER_V1'||receiver.requestId!==request.requestId||receiver.targetControllerSha!==request.targetControllerSha||receiver.bodyDigest!==digest(issue.body)||receiver.fingerprint!==digest(JSON.stringify(request)))return null;
  if(execution?.schema!=='ZGMINI_PC_UPDATE_RESULT_V1'||execution.requestId!==request.requestId||execution.targetSha!==request.targetControllerSha||!sha(execution.installedShaBefore))return null;
  const validated=validateUpdateRequest(request,manifestBytes,{actor:issue.user.login,installedSha:execution.installedShaBefore});
  return {validated,requestId:request.requestId,issueNumber:issue.number,manifestSha256:digest(manifestBytes),historicalOnly:true};
 }catch{return null;}
}

 // Reuse the pinned repository reader; never trust an approval embedded in a receipt.
export function createControllerLedgerApprovalReader({reader}={}){
 if(typeof reader?.get!=='function'||typeof reader?.snapshotFile!=='function')throw Error('CONTROLLER_APPROVAL_READER_POLICY');
 return async ({entry,snapshot}={})=>{
  try{
   const repository='ansqhd5774-Choi/zgmini-pc-control';
   if(!sha(snapshot?.[repository])||!Number.isSafeInteger(entry?.issueNumber)||entry.issueNumber<1||!sha(entry.targetSha))return null;
   const {data:issue}=await reader.get(repository,'issues/'+entry.issueNumber);
   const file=await reader.snapshotFile(snapshot,repository,'approvals/controller-updates/'+entry.targetSha+'.json');
   if(file.revision!==snapshot[repository]||!Buffer.isBuffer(file.bytes)||file.bytes.length>32768)return null;
   const result=verifyControllerLedgerApproval({issue,manifestBytes:file.bytes,...entry.approvalEvidence});
   return result?.requestId===entry.requestId&&result.issueNumber===entry.issueNumber?result:null;
  }catch{return null;}
 };
}

 // Local inventory cannot establish waiting requests or current execution ownership.
 // Publish only authenticated ledger observations, never infer a live active count.
export function createObservedControllerInstallationReader({inventoryReader,reader}={}){
 const approve=createControllerLedgerApprovalReader({reader});
 return async context=>{
  const e=await inventoryReader(context),o=e?.record?.controllerLedgerObservation;
  if(e?.authenticated!==true||e.publicationAllowed!==true||!hash(e.evidenceSha256)||o?.schema!=='ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1'||o.complete!==true||o.scope!=='LOCAL_LEDGER_ONLY'||!Array.isArray(o.entries)||o.entries.length>256)return null;
  const rows=[],ids=new Set();
  for(const entry of o.entries){
   if(ids.has(entry.requestId)||!hash(entry.receiverSha256)||!hash(entry.executionSha256))return null;
   ids.add(entry.requestId);
   const approval=await approve({...context,entry});
   if(!approval)return null;
   rows.push({key:entry.requestId,state:'UNKNOWN',receiverStatus:entry.receiverStatus,executionStatus:entry.executionStatus});
  }
  return {scope:'installation',coverage:'CONTROLLER_LEDGER_ONLY',authenticated:true,publicationAllowed:true,observedAt:e.record.maintenance.observedAtUtc,evidenceSha256:createHash('sha256').update(JSON.stringify([e.evidenceSha256,rows])).digest('hex'),rows};
 };
}

 // Diagnostic reconciliation only: neither an absent receipt nor an idle lock
 // proves WAITING, and an orphan cannot be treated as settled by omission.
export function reconcileOfficialControllerQueue(queue,inventory,{now,maxAgeMs,snapshot}={}){
 const m=inventory?.record?.maintenance,o=inventory?.record?.controllerLedgerObservation;
 if(queue?.scope!=='CONTROLLER_OFFICIAL_QUEUE_DIAGNOSTIC'||queue.complete!==true||queue.publicationAllowed!==false||queue.revision!==snapshot?.['ansqhd5774-Choi/zgmini-pc-control']||!sha(queue.revision)||inventory?.authenticated!==true||inventory.publicationAllowed!==true||!hash(inventory.evidenceSha256)||!iso(now)||!iso(m?.observedAtUtc)||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<1||Date.parse(m.observedAtUtc)>Date.parse(now)||Date.parse(now)-Date.parse(m.observedAtUtc)>maxAgeMs||m.status!=='PASS'||m.maintenanceFilesVerified!==true||m.installLockReadbackVerified!==true||typeof m.installLockHeld!=='boolean'||typeof m.installLockRecoveryRequired!=='boolean'||o?.schema!=='ZGMINI_CONTROLLER_LEDGER_OBSERVATION_V1'||!Array.isArray(o.entries)||!Array.isArray(queue.receipts)||!Array.isArray(queue.unresolved))return null;
 const ids=new Set(),local=new Map();
 for(const e of o.entries){if(!Number.isSafeInteger(e.issueNumber)||local.has(e.issueNumber))return null;local.set(e.issueNumber,e);}
 const rows=[];
 for(const e of [...queue.receipts,...queue.unresolved]){
  if(!Number.isSafeInteger(e.issueNumber)||ids.has(e.issueNumber))return null;
  ids.add(e.issueNumber);
  const l=local.get(e.issueNumber);
  rows.push({issueNumber:e.issueNumber,receiptStatus:e.status??null,diagnosticCode:e.code??null,receiverStatus:l?.receiverStatus??null,executionStatus:l?.executionStatus??null,identityMatched:!!l&&e.requestId===l.requestId&&e.targetSha===l.targetSha,state:'UNKNOWN'});
 }
 if(ids.size!==queue.candidateCount)return null;
 return {scope:'CONTROLLER_QUEUE_RECONCILIATION_DIAGNOSTIC',publicationAllowed:false,complete:false,observedAt:m.observedAtUtc,lockHeld:m.installLockHeld,recoveryRequired:m.installLockRecoveryRequired,localComplete:o.complete===true,orphanCount:o.orphanCount??null,localOnlyIssueNumbers:[...local.keys()].filter(n=>!ids.has(n)),rows};
}
