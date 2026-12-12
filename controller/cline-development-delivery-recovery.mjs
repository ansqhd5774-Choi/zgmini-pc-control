import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
 deliverDevelopmentProposal
} from './cline-development-private-delivery.mjs';

const OP='cline-development-proposal';

function fixedDirectory(dir){
 const stat=fs.lstatSync(dir);
 if(!stat.isDirectory()||stat.isSymbolicLink()||
    path.relative(dir,fs.realpathSync.native(dir))!=='')
  throw Error('DEV_RECOVERY_DIRECTORY_INVALID');
 return dir;
}

function readLedger(file){
 const stat=fs.lstatSync(file);

 if(!stat.isFile()||stat.isSymbolicLink()||
    stat.nlink!==1||stat.size<2||
    stat.size>32*1024*1024||
    path.relative(file,fs.realpathSync.native(file))!=='')
  throw Error('DEV_RECOVERY_LEDGER_INVALID');

 return JSON.parse(fs.readFileSync(file,'utf8'));
}

export function developmentProtectionAccepted(report){
 if(report?.protectedStateUnchanged===true)
  return true;

 const scope=report?.protectionScope;

 return (
  report?.protectedStateUnchanged===null&&
  report.protectionObservation==='NOT_APPLICABLE'&&
  report.effectClass==='POLICY_A_MUTATIONS_DISABLED'&&
  scope?.activeTasks===false&&
  Array.isArray(scope.protectedTasks)&&
  scope.protectedTasks.length===0&&
  scope.writerFiles===false&&
  scope.retiredTask===false&&
  report.protectedBeforeSha256===null&&
  report.protectedAfterSha256===null
 );
}
export async function recoverDevelopmentDelivery({
 root,requestId,api
}={}){
 const pending=code=>({
  status:'PENDING',code
 });

 try{
  if(typeof root!=='string'||!path.isAbsolute(root)||
     !/^pc-[a-z0-9-]{5,77}$/.test(requestId??'')||
     typeof api!=='function')
   return pending('DEV_RECOVERY_INPUT_INVALID');

  const control=fixedDirectory(root);
  const ledger=fixedDirectory(path.join(control,'ledger'));

  const entry=readLedger(
   path.join(ledger,requestId+'.json')
  );

  const report=entry.report;

  if(report?.schema!=='ZGMINI_PC_RESULT_V1'||
     report.requestId!==requestId||
     report.operation!==OP||
     report.sourceRepository!=='ansqhd5774-Choi/zgmini')
   return pending('DEV_RECOVERY_IDENTITY_MISMATCH');

  if(report.status!=='PASS')
   return {
    status:'SKIPPED',
    code:'DEV_RECOVERY_EXECUTION_NOT_COMPLETE'
   };

  const original=report.reused===true
   ?report.prior:report;

  if(!original||
     original.requestId!==requestId||
     original.operation!==OP||
     original.sourceRepository!==report.sourceRepository||
     original.requestedSourceSha!==report.requestedSourceSha||
     original.status!=='PASS'||
     original.code!=='DEV_PROPOSAL_LOCAL_VERIFIED'||
     !developmentProtectionAccepted(original)||
     original.resourceLeasesRetained===true||
     !/^run-\d{1,20}-\d{1,3}-seat-[1-6]$/.test(
      original.jobId??''
     ))
   return pending('DEV_RECOVERY_REPORT_UNVERIFIED');

  const proposal=original.result?.proposal;

  if(!proposal)
   return pending('DEV_RECOVERY_PROPOSAL_MISSING');

  const jobs=fixedDirectory(path.join(control,'jobs'));

  const workspace=fixedDirectory(
   path.join(jobs,original.jobId)
  );

  if(fs.existsSync(
   path.join(workspace,'RECOVERY_REQUIRED.json')
  ))
   return pending('DEV_RECOVERY_EXECUTION_UNCERTAIN');

  const delivered=await deliverDevelopmentProposal({
   workspace,
   requestId,
   sourceSha:original.requestedSourceSha,
   proposal,
   api
  });

  if(delivered.status!=='DELIVERED')
   return delivered;

  try{
   persistDevelopmentDelivery(
    workspace,delivered
   );

   return {
    ...delivered,
    receiptPersisted:true
   };
  }catch{
   return {
    ...delivered,
    receiptPersisted:false,
    receiptCode:'DEV_DELIVERY_RECEIPT_PENDING'
   };
  }

 }catch{
  return pending('DEV_RECOVERY_LOCAL_STATE_UNAVAILABLE');
 }
}

export function createDevelopmentDeliveryApi({
 run=execFileSync
}={}){
 const gh='C:/Program Files/GitHub CLI/gh.exe';
 const repo='repos/ansqhd5774-Choi/zgmini-private-results';

 return async function api(endpoint,options={}){
  const artifact=/^repos\/ansqhd5774-Choi\/zgmini-private-results\/contents\/cline-development\/pc-[a-z0-9-]{5,77}\/[a-f0-9]{40}\/[a-f0-9]{64}\.json$/;

  if(endpoint!==repo&&!artifact.test(endpoint))
   throw Error('DEV_PRIVATE_ENDPOINT_INVALID');

  const method=options.method??'GET';

  if(method!=='GET'&&method!=='PUT')
   throw Error('DEV_PRIVATE_METHOD_INVALID');

  if(method==='PUT'&&(
   !artifact.test(endpoint)||
   typeof options.body?.content!=='string'||
   typeof options.body?.message!=='string'||
   Object.hasOwn(options.body,'sha')
  ))throw Error('DEV_PRIVATE_WRITE_INVALID');

  const args=['api',endpoint];

  if(method==='PUT')
   args.push('--method','PUT','--input','-');
  else
   args.push('-H','Accept: application/vnd.github.object+json');

  try{
   return JSON.parse(run(gh,args,{
    encoding:'utf8',
    windowsHide:true,
    stdio:['pipe','pipe','pipe'],
    timeout:20000,
    maxBuffer:2*1024*1024,
    ...(method==='PUT'?{
     input:JSON.stringify(options.body)
    }:{})
   }));
  }catch(error){
   if(/\(HTTP 404\)/.test(String(error.stderr??'')))
    throw Object.assign(Error('NOT_FOUND'),{status:404});

   throw Error('DEV_PRIVATE_DELIVERY_PENDING');
  }
 };
}

export async function recoverInstalledDevelopmentDelivery({
 root,requestId,run=execFileSync
}={}){
 return recoverDevelopmentDelivery({
  root,
  requestId,
  api:createDevelopmentDeliveryApi({run})
 });
}

function persistDevelopmentDelivery(workspace,result){
 const receipt={
  schema:'ZGMINI_CLINE_DELIVERY_RECEIPT_V1',
  status:'DELIVERED',
  code:'DEV_PRIVATE_DELIVERY_VERIFIED',
  repository:result.repository,
  path:result.path,
  requestId:result.requestId,
  sourceSha:result.sourceSha,
  sha256:result.sha256,
  blobSha:result.blobSha,
  bytes:result.bytes,
  proposalOnly:true
 };

 if(
  receipt.repository!=='ansqhd5774-Choi/zgmini-private-results'||
  !/^pc-[a-z0-9-]{5,77}$/.test(receipt.requestId??'')||
  !/^[a-f0-9]{40}$/.test(receipt.sourceSha??'')||
  !/^[a-f0-9]{40}$/.test(receipt.blobSha??'')||
  !/^[a-f0-9]{64}$/.test(receipt.sha256??'')||
  !Number.isSafeInteger(receipt.bytes)||
  receipt.bytes<1||
  receipt.bytes>1024*1024||
  receipt.path!==
   'cline-development/'+receipt.requestId+
   '/'+receipt.sourceSha+'/'+receipt.sha256+'.json'
 )throw Error('DEV_DELIVERY_RECEIPT_INVALID');

 fixedDirectory(workspace);

 const file=path.join(
  workspace,'CLINE_DELIVERY.json'
 );

 const bytes=Buffer.from(
  JSON.stringify(receipt,null,2)+'\n','utf8'
 );

 let fd;

 try{
  fd=fs.openSync(file,'wx',0o600);
  fs.writeFileSync(fd,bytes);
  fs.fsyncSync(fd);
 }catch(error){
  if(error.code!=='EEXIST')
   throw error;
 }finally{
  if(fd!==undefined)
   fs.closeSync(fd);
 }

 const stat=fs.lstatSync(file);

 if(!stat.isFile()||
    stat.isSymbolicLink()||
    stat.nlink!==1||
    stat.size!==bytes.length||
    path.relative(file,fs.realpathSync.native(file))!==''||
    !fs.readFileSync(file).equals(bytes))
  throw Error('DEV_DELIVERY_RECEIPT_CONFLICT');

 return receipt;
}