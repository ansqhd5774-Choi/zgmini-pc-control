import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateCandidateEvent,publicCandidateResult,buildCandidateInput} from '../tools/independent-cas-hosted-approval-candidate.mjs';
const owner={id:327938088,login:'ansqhd5774-Choi'};
const q={schema:'ZGMINI_HOSTED_APPROVAL_CANDIDATE_V1',requestId:'80720000-8072-4e7c-9a51-202612200003',preflightRequestId:'80720000-8072-4e7c-9a51-202612200002',issueNumber:8137,commentId:7872741715,runId:50525609763,receiptSha256:'a'.repeat(64),sourceSha:'b'.repeat(40),expectedManifestSha256:'c'.repeat(64)};
const event=()=>({action:'opened',repository:{full_name:'ansqhd5774-Choi/zgmini-pc-control',id:1442936296,private:false,owner},sender:owner,issue:{user:owner,title:'pc-independent-cas-approval-candidate',labels:[{name:'pc-maintenance'}],body:JSON.stringify(q)}});
const env={GITHUB_ACTOR:owner.login,GITHUB_ACTOR_ID:String(owner.id),GITHUB_RUN_ATTEMPT:'1',GITHUB_REF:'refs/heads/main'};
test('only exact owner and first Main event accepted',()=>{
 assert.deepEqual(validateCandidateEvent(event(),env),q);
 for(const patch of [{GITHUB_ACTOR_ID:'1'},{GITHUB_RUN_ATTEMPT:'2'},{GITHUB_REF:'refs/heads/other'}])assert.throws(()=>validateCandidateEvent(event(),{...env,...patch}));
 for(const patch of [{sender:{...owner,id:1}},{action:'edited'},{repository:{...event().repository,id:1}}])assert.throws(()=>validateCandidateEvent({...event(),...patch},env));
});
test('invalid source SHA and receipt hash rejected',()=>{
 for(const patch of [{sourceSha:'bad'},{receiptSha256:'bad'},{unexpected:true}]){
 const e=event();e.issue.body=JSON.stringify({...q,...patch});assert.throws(()=>validateCandidateEvent(e,env));}
});
test('candidate input rejects receipt source or request drift',()=>{
 const p={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2',status:'PASS',sourceSha:q.sourceSha,requestId:q.preflightRequestId,issueNumber:q.issueNumber,executionAuthorized:false,installationAuthorized:false};
 for(const patch of [{sourceSha:'d'.repeat(40)},{requestId:q.requestId},{installationAuthorized:true}])assert.throws(()=>buildCandidateInput({...p,...patch},{},q));
});
test('digest-only output excludes candidate bytes and rejects tampering',()=>{
 const bytes=Buffer.from(JSON.stringify({requestId:q.requestId,sourceSha:q.sourceSha,private:'PRIVATE_SENTINEL'}));
 const manifestSha256=createHash('sha256').update(bytes).digest('hex');
 const request={...q,expectedManifestSha256:manifestSha256};
 const out={status:'CANDIDATE_PREPARED',receiptAuthenticated:true,commentId:q.commentId,runId:q.runId,receiptSha256:q.receiptSha256,requestId:q.requestId,sourceSha:q.sourceSha,manifestSha256,candidateBase64:bytes.toString('base64'),executionAuthorized:false,installationAuthorized:false};
 const result=publicCandidateResult(out,request);
 assert.equal(result.manifestSha256,manifestSha256);
 assert.equal(Object.hasOwn(result,'candidateBase64'),false);
 assert.equal(JSON.stringify(result).includes('PRIVATE_SENTINEL'),false);
 assert.equal(JSON.stringify(result).includes(out.candidateBase64),false);
 for(const patch of [{candidateBase64:Buffer.from('tampered').toString('base64')},{receiptSha256:'d'.repeat(64)},{sourceSha:'d'.repeat(40)},{installationAuthorized:true},{receiptAuthenticated:false},{extra:'leak'}])assert.throws(()=>publicCandidateResult({...out,...patch},request));
});

test('candidate preserves existing Core approval and rejects missing or expanded scope',()=>{
 const p={schema:'ZGMINI_INDEPENDENT_CAS_REFRESH_PREFLIGHT_V2',status:'PASS',sourceSha:q.sourceSha,requestId:q.preflightRequestId,issueNumber:q.issueNumber,executionAuthorized:false,installationAuthorized:false};
 const core='ZGMINI-PC-Local-Core',pins={[core]:{historicalSha256:'a'.repeat(64),currentSha256:'b'.repeat(64)}};
 const old={mode:'REFRESH_19_TO_19_CAS',approvedTaskPreimages:pins};
 assert.deepEqual(buildCandidateInput(p,old,q).approvedTaskPreimages,pins);
 for(const bad of [undefined,{}, {...pins,'ZGMINI-PC-Local-Korea':pins[core]}, {[core]:{...pins[core],currentSha256:'bad'}}, {[core]:{...pins[core],extra:true}}])assert.throws(()=>buildCandidateInput(p,{...old,approvedTaskPreimages:bad},q),/CANDIDATE_BLOCKED/);
});
