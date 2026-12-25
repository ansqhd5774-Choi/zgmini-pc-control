// Pure advisory state reducer. Never grants execution authority or performs writes.
const stages=Object.freeze(['SOURCE_READY','CI_PENDING','CI_VERIFIED','OWNER_APPROVAL_PENDING','APPROVAL_VERIFIED','REQUEST_PENDING','RECEIPT_PENDING','OPERATION_VERIFIED','LEDGER_COMPLETE']);
const positive=n=>Number.isSafeInteger(n)&&n>0;
export function verifyCompletedRun(expected, observed){
 if(!expected||!observed||!positive(expected.repositoryId)||!positive(expected.workflowId)||!positive(expected.runId)||!positive(expected.attempt)||!positive(expected.pr)||!/^[a-f0-9]{40}$/.test(expected.headSha??'')) return false;
 return observed.repositoryId===expected.repositoryId && observed.workflowId===expected.workflowId && observed.runId===expected.runId && observed.attempt===expected.attempt && observed.pr===expected.pr && observed.headSha===expected.headSha && observed.status==='completed' && observed.conclusion==='success' && observed.event==='pull_request';
}
export function advanceCheckpoint(current,next,evidenceKey){
 if(!current||!stages.includes(current.stage)||!Array.isArray(current.seen)||typeof evidenceKey!=='string'||!evidenceKey.length) throw new Error('INVALID_CHECKPOINT');
 if(current.seen.includes(evidenceKey)) return {status:'DUPLICATE',checkpoint:current};
 if(stages.indexOf(next)!==stages.indexOf(current.stage)+1||!stages.includes(next)) throw new Error('INVALID_TRANSITION');
 return {status:'ADVISORY_ONLY',checkpoint:{stage:next,seen:[...current.seen,evidenceKey]}};
}
