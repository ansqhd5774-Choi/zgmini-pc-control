import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createClineReceiptRecovery} from '../skills/recipe-cline-recovery-r1.mjs';
const requestId='cline-iso-receipt-test',sourceSha='a'.repeat(40),sourceBranch='fix/test';
const body=JSON.stringify({requestId,operation:'cline-development-isolated-verify',sourceSha,sourceBranch});
const input={requestId,requestBodySha256:createHash('sha256').update(body).digest('hex'),issueNumber:123};
function fixture(){
 const report={schema:'ZGMINI_PC_RESULT_V1',jobId:'run-456-1-seat-2',requestId,operation:'cline-development-isolated-verify',requestedSourceSha:sourceSha,sourceBranch,status:'PASS',returnContract:{status:'COMPLETE'},reportTransfer:{status:'TECHNICAL_EVIDENCE'},result:{status:'PASS'}};
 const json=JSON.stringify(report)+'\n',path='results/456-1-seat-2.json';
 const issue={number:123,title:'pc-job',user:{id:327938088},body};
 const comments=[{user:{login:'github-actions[bot]'},body:'<!-- zgmini-pc-result:456:1:2 -->\nJSON 결과:\n\n```json\n'+json+'```\n'}];
 const run={id:456,run_attempt:1,event:'issues',path:'.github/workflows/pc-job.yml',display_title:'ZGMINI PC Job issue #123',status:'completed'};
 const file={type:'file',path,encoding:'base64',content:Buffer.from(json).toString('base64')};
 const f={issue,comments,run,file,search:{incomplete_results:false,total_count:1,items:[{number:123}]}};
 f.get=async p=>{if(p.startsWith('search/'))return f.search;if(p.includes('/comments?'))return f.comments;if(p.endsWith('/issues/123'))return f.issue;if(p.endsWith('/runs/456'))return f.run;if(p.includes('/contents/'))return f.file;throw Error('UNEXPECTED_GET');};
 return f;
}
test('exact issue, bot comment, run and file bind recovered result',async()=>{const f=fixture();assert.deepEqual(await createClineReceiptRecovery(f)(input),{requestBodySha256:input.requestBodySha256,result:{status:'PASS'}});assert.ok(await createClineReceiptRecovery(f)({...input,issueNumber:null}));});
test('no matching search is null; incomplete search fails closed',async()=>{const f=fixture();f.search={incomplete_results:false,total_count:0,items:[]};assert.equal(await createClineReceiptRecovery(f)({...input,issueNumber:null}),null);f.search.incomplete_results=true;await assert.rejects(createClineReceiptRecovery(f)({...input,issueNumber:null}),/SEARCH_INCOMPLETE/);});
test('wrong body, nonbot, duplicate, wrong run and changed file fail closed',async()=>{for(const [mutate,code] of [[f=>{f.issue.body+=' ';},/ISSUE_MISMATCH/],[f=>{f.comments.push(f.comments[0]);},/AMBIGUOUS/],[f=>{f.run.display_title='other';},/RUN_MISMATCH/],[f=>{f.file.content=Buffer.from('{}\n').toString('base64');},/COMMENT_FILE_MISMATCH/]]){const f=fixture();mutate(f);await assert.rejects(createClineReceiptRecovery(f)(input),code);}});

test('public projected Cline receipt survives recovery and exact recipe verdict',async()=>{
 const {publicPcReportProjection}=await import('../controller/common.mjs');
 const {verifiedIsolatedResult}=await import('../skills/recipe-cline-r1.mjs');
 const f=fixture();
 const result={schema:'ZGMINI_CLINE_ISOLATED_VERIFY_RESULT_V1',requestId,sourceSha,targetBranch:sourceBranch,status:'PASS',code:'ISOLATED_APPLY_AND_TEST_PASS',cleanupVerified:true,operationalWrites:0,providerCalls:0,d1Writes:0,developmentStages:{proposal:'VERIFIED',apply:'VERIFIED_ISOLATED',test:'PASS',commitOrPr:'NOT_EXECUTED',deployment:'NOT_EXECUTED'},testResult:{status:'PASS',executed:true}};
 const report=publicPcReportProjection({schema:'ZGMINI_PC_RESULT_V1',jobId:'run-456-1-seat-2',requestId,operation:'cline-development-isolated-verify',requestedSourceSha:sourceSha,sourceBranch,seat:2,status:'PASS',code:result.code,result});
 const json=JSON.stringify(report,null,2)+'\n';
 f.file.content=Buffer.from(json).toString('base64');
 f.comments[0].body='<!-- zgmini-pc-result:456:1:2 -->\nJSON 결과:\n\n```json\n'+json+'```\n';
 const recovered=await createClineReceiptRecovery(f)(input);
 assert.equal(verifiedIsolatedResult({requestId,sourceSha,sourceBranch},recovered.result),true);
});

test('known issue without bot receipt remains pending, not absent',async()=>{const f=fixture();f.comments=[];assert.deepEqual(await createClineReceiptRecovery(f)(input),{requestBodySha256:input.requestBodySha256,issueNumber:123,pending:true});});
