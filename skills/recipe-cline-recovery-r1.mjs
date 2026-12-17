import {createHash} from 'node:crypto';
import {existingGhGet} from './recipe-github-r1.mjs';
const root='repos/ansqhd5774-Choi/zgmini-pc-control';
const hash=s=>createHash('sha256').update(s).digest('hex');
const need=(v,code)=>{if(!v)throw Error(code);};
const positive=n=>Number.isSafeInteger(n)&&n>0;
// Existing authenticated GET only. Missing/ambiguous evidence stops reconciliation.
export function createClineReceiptRecovery({get=existingGhGet}={}){
 return async ({requestId,requestBodySha256,issueNumber=null})=>{
  need(/^[a-z0-9][a-z0-9-]{7,79}$/.test(requestId)&&/^[a-f0-9]{64}$/.test(requestBodySha256),'RECOVERY_INPUT_INVALID');
  if(issueNumber===null){
   const found=await get('search/issues?q='+encodeURIComponent('repo:ansqhd5774-Choi/zgmini-pc-control is:issue in:body "'+requestId+'"')+'&per_page=100');
   need(found?.incomplete_results===false&&Array.isArray(found.items)&&found.total_count===found.items.length,'RECOVERY_SEARCH_INCOMPLETE');
   if(found.total_count===0)return null;
   need(found.total_count===1,'RECOVERY_REQUEST_AMBIGUOUS');
   issueNumber=found.items[0].number;
  }
  need(positive(issueNumber),'RECOVERY_ISSUE_INVALID');
  const issue=await get(root+'/issues/'+issueNumber);
  need(issue?.number===issueNumber&&!issue.pull_request&&issue.user?.id===327938088&&issue.title==='pc-job'&&typeof issue.body==='string'&&hash(issue.body)===requestBodySha256,'RECOVERY_ISSUE_MISMATCH');
  const request=JSON.parse(issue.body);
  need(request.requestId===requestId&&request.operation==='cline-development-isolated-verify','RECOVERY_REQUEST_MISMATCH');
  const comments=[];
  for(let page=1;page<=100;page++){
   const rows=await get(root+'/issues/'+issueNumber+'/comments?per_page=100&page='+page);
   need(Array.isArray(rows),'RECOVERY_COMMENTS_INVALID');
   comments.push(...rows);
   if(rows.length<100)break;
   need(page<100,'RECOVERY_COMMENTS_INCOMPLETE');
  }
  const tagged=comments.filter(c=>c.user?.login==='github-actions[bot]'&&typeof c.body==='string'&&/^<!-- zgmini-pc-result:[0-9]+:[0-9]+:[1-6] -->\n/.test(c.body));
  if(tagged.length===0)return {requestBodySha256,issueNumber,pending:true};
  need(tagged.length===1,'RECOVERY_RECEIPT_MISSING_OR_AMBIGUOUS');
  const body=tagged[0].body;
  const [,run,attempt,seat]=body.match(/^<!-- zgmini-pc-result:([0-9]{1,20}):([0-9]{1,3}):([1-6]) -->\n/)??[];
  need(run&&attempt&&seat,'RECOVERY_MARKER_INVALID');
  const workflow=await get(root+'/actions/runs/'+run);
  need(String(workflow?.id)===run&&String(workflow.run_attempt)===attempt&&workflow.event==='issues'&&['.github/workflows/pc-job.yml','.github/workflows/pc-job.yml@refs/heads/main'].includes(workflow.path)&&workflow.display_title==='ZGMINI PC Job issue #'+issueNumber&&workflow.status==='completed','RECOVERY_RUN_MISMATCH');
  const path='results/'+run+'-'+attempt+'-seat-'+seat+'.json';
  const file=await get(root+'/contents/'+path+'?ref=main');
  need(file?.type==='file'&&file.path===path&&file.encoding==='base64'&&typeof file.content==='string'&&file.content.length<=1000000,'RECOVERY_FILE_INVALID');
  const encoded=file.content.replace(/\s/g,'');
  const bytes=Buffer.from(encoded,'base64');
  need(bytes.toString('base64')===encoded,'RECOVERY_FILE_ENCODING');
  const json=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  need(body.includes('\nJSON 결과:\n\n```json\n'+json+'```\n'),'RECOVERY_COMMENT_FILE_MISMATCH');
  const report=JSON.parse(json);
  need(report.schema==='ZGMINI_PC_RESULT_V1'&&report.jobId==='run-'+run+'-'+attempt+'-seat-'+seat&&report.requestId===requestId&&report.operation===request.operation&&report.requestedSourceSha===request.sourceSha&&report.sourceBranch===request.sourceBranch&&report.returnContract?.status==='COMPLETE'&&report.reportTransfer?.status==='TECHNICAL_EVIDENCE','RECOVERY_REPORT_UNVERIFIED');
  return {requestBodySha256,result:report.result};
 };
}
