import {createHash} from 'node:crypto';
import {createRepositoryReader} from './monitor-repository-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control';
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const need=(ok,code)=>{if(!ok)throw Error(code);};
export function createMaintenanceCommentReader({token,repositories,fetchImpl=fetch,receiptReader,verifyCommentOrigin}={}){
 need(typeof receiptReader?.read==='function'&&typeof verifyCommentOrigin==='function','MAINTENANCE_COMMENT_AUTHORITY_REQUIRED');
 const reader=createRepositoryReader({token,repositories,fetchImpl});
 return Object.freeze({async read({issueNumber,receiptSha256,commentId,commentSha256,continuation=false}={}){
  need(Number.isSafeInteger(issueNumber)&&issueNumber>0&&Number.isSafeInteger(commentId)&&commentId>0&&hash(receiptSha256)&&hash(commentSha256)&&typeof continuation==='boolean','MAINTENANCE_COMMENT_IDENTITY');
  const receipt=await receiptReader.read({issueNumber,grade:'B',expectedSha256:receiptSha256});
  const requestId=receipt?.maintenanceRequestId;
  need(receipt?.grade==='B'&&receipt.issueNumber===issueNumber&&receipt.evidenceSha256===receiptSha256&&typeof requestId==='string'&&/^(?:pc-(?:update-)?)?[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(requestId),'MAINTENANCE_COMMENT_RECEIPT');
  const {data:c}=await reader.get(repository,'issues/comments/'+commentId);
  need(c?.id===commentId&&c.issue_url==='https://api.github.com/repos/'+repository+'/issues/'+issueNumber&&c.user?.id===327938088&&c.user.login==='ansqhd5774-Choi'&&typeof c.body==='string'&&Buffer.byteLength(c.body)<=65536,'MAINTENANCE_COMMENT_SOURCE');
  need(createHash('sha256').update(c.body).digest('hex')===commentSha256,'MAINTENANCE_COMMENT_HASH');
  const lines=c.body.split(/\r?\n/),marker='<!-- zgmini-pc-maintenance-result:'+requestId+(continuation?':continuation-1':'')+' -->';
  need(lines[0]===marker&&lines[1]==='ZGMINI PC maintenance result (out-of-band)','MAINTENANCE_COMMENT_MARKER');
  const fields=new Map();
  const keys=new Set(['REQUEST_ID','STATUS','CODE','ACTUAL_CONTROLLER_SHA','WRITER_SOURCE_SHA','WRITER_MANIFEST_SHA256','REPORT_UPLOAD','RESULT_JSON','RESULT_TXT']);
  for(const line of lines.slice(2)){
   const m=/^([A-Z_]+): (.*)$/.exec(line);
   if(!m||!keys.has(m[1]))continue;
   need(!fields.has(m[1]),'MAINTENANCE_COMMENT_DUPLICATE');fields.set(m[1],m[2]);
  }
  const status=fields.get('STATUS'),code=fields.get('CODE'),base='results/maintenance-'+requestId+(continuation?'-continuation-1':'');
  need(fields.get('REQUEST_ID')===requestId&&['SUCCEEDED','FAILED','BLOCKED','UNKNOWN','RECOVERY_REQUIRED','STATE_UNKNOWN'].includes(status)&&/^[A-Z][A-Z0-9_]{1,127}$/.test(code??''),'MAINTENANCE_COMMENT_BINDING');
  need((!fields.has('RESULT_JSON')||fields.get('RESULT_JSON')===base+'.json')&&(!fields.has('RESULT_TXT')||fields.get('RESULT_TXT')===base+'.txt'),'MAINTENANCE_COMMENT_PATH');
  need(await verifyCommentOrigin({repository,issueNumber,requestId,receiptSha256,commentId,commentSha256,continuation})===true,'MAINTENANCE_COMMENT_ORIGIN');
  return {requestId,receiptStatus:receipt.status,resultStatus:status,code,commentId,evidenceSha256:commentSha256,installationStatus:'UNKNOWN',postcheckStatus:'UNKNOWN',actualControllerSha:null,writerSourceSha:null,writerManifestSha256:null,reportedControllerSha:sha(fields.get('ACTUAL_CONTROLLER_SHA'))?fields.get('ACTUAL_CONTROLLER_SHA'):null,reportedWriterSourceSha:sha(fields.get('WRITER_SOURCE_SHA'))?fields.get('WRITER_SOURCE_SHA'):null,reportedWriterManifestSha256:hash(fields.get('WRITER_MANIFEST_SHA256'))?fields.get('WRITER_MANIFEST_SHA256'):null,statusAgreement:receipt.status===status,reportUpload:fields.get('REPORT_UPLOAD')??'UNKNOWN'};
 }});
}
