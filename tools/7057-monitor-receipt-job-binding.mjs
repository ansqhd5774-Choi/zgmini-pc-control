import {verifyExecutionReport} from './7057-monitor-execution.mjs';
import {verifyDeliveredProposal} from './7057-monitor-integrity.mjs';
const C='ansqhd5774-Choi/zgmini-pc-control',P='ansqhd5774-Choi/zgmini-private-results';
const positive=x=>Number.isSafeInteger(x)&&x>0;
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
// Consistency only. Caller must independently authenticate the original observations.
export function bindProposalJob({issue,run,report,proposalBytes,delivery,receipt,executionSha}={}){
 const fail=code=>({status:'BLOCKED',code,productionAuthenticated:false});
 if(!positive(issue?.number)||issue.repository_url!=='https://api.github.com/repos/'+C||issue.pull_request||issue.user?.id!==327938088||issue.user?.login!=='ansqhd5774-Choi'||issue.title!=='pc-job'||!issue.labels?.some(x=>x.name==='pc-job')||typeof issue.body!=='string'||issue.body.length>65536)return fail('ISSUE_INVALID');
 let q;try{q=JSON.parse(issue.body);}catch{return fail('ISSUE_BODY_INVALID');}
 if(q?.schema!=='ZGMINI_PC_JOB_V1'||q.operation!=='cline-development-proposal'||q.sourceRepository!=='ansqhd5774-Choi/zgmini'||!sha(q.sourceSha)||! /^[a-zA-Z0-9-]{1,100}$/.test(q.requestId??'')||typeof q.sourceBranch!=='string'||!q.sourceBranch)return fail('REQUEST_INVALID');
 if(!positive(run?.id)||!positive(run.run_attempt)||run.repository?.id!==1442936296||run.repository?.full_name!==C||run.event!=='issues'||!['.github/workflows/pc-job.yml','.github/workflows/pc-job.yml@refs/heads/main'].includes(run.path)||run.display_title!=='ZGMINI PC Job issue #'+issue.number||run.status!=='completed'||run.conclusion!=='success')return fail('RUN_INVALID');
 if(!positive(report?.seat)||report.seat>6||report.sourceRepository!==q.sourceRepository||report.sourceBranch!==q.sourceBranch||report.reportTransfer?.status!=='TECHNICAL_EVIDENCE')return fail('REPORT_INVALID');
 const expected={requestId:q.requestId,sourceSha:q.sourceSha};
 const execution=verifyExecutionReport(report,{...expected,runId:run.id,attempt:run.run_attempt,seat:report.seat,executionSha});
 if(!execution.verified||execution.executionStatus!=='PASS'||report.result?.proposal?.status!=='PROPOSAL_STORED'||report.result.proposal.sha256!==delivery?.sha256||report.result.proposal.bytes!==delivery?.bytes||report.result.proposal.proposalOnly!==true)return fail('EXECUTION_MISMATCH');
 const integrity=verifyDeliveredProposal(proposalBytes,delivery,expected);
 if(!integrity.verified)return fail(integrity.code);
 if(receipt?.status!=='REOBSERVED'||receipt.productionAuthenticated!==false||receipt.key!==integrity.dedupKey||receipt.issueNumber!==issue.number||receipt.runId!==run.id||!/^gmail:[a-zA-Z0-9_-]{1,100}$/.test(receipt.receiptId??'')||! /^[a-f0-9]{64}$/.test(receipt.evidenceSha256??''))return fail('RECEIPT_JOB_MISMATCH');
 return {status:'BOUND',key:integrity.dedupKey,issueNumber:issue.number,runId:run.id,receiptId:receipt.receiptId,evidenceSha256:receipt.evidenceSha256,productionAuthenticated:false};
}
