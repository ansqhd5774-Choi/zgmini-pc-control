// Read-only projection. A trusted observation adapter must supply the complete
// Controller inventory, including closed issues with unsettled execution.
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
