import {createInstallationCollector} from './shared-ops-installation-collector.mjs';
const components=['Controller','WriterA','WriterB','Core'];
// A recovered report is historical evidence, not proof of current installation.
export function createOfficialInstallationCollector({officialReader,selectRequest,verifyCurrentInstallation,publicRepositories}={}){
 if(typeof officialReader?.read!=='function'||typeof selectRequest!=='function'||typeof verifyCurrentInstallation!=='function')throw Error('INSTALLATION_RESULT_AUTHORITY_REQUIRED');
 const providers=Object.fromEntries(components.map(component=>[component,async()=>{
  const request=await selectRequest(component);
  if(!request||(component==='WriterA')!==(request.route==='INDEPENDENT_CAS_WRITER_A'))return null;
  const result=await officialReader.read(request);
  if(result?.schema!=='ZGMINI_SHARED_OFFICIAL_RESULT_V1'||result.route!==request.route||result.issueNumber!==request.issueNumber||result.transferStatus!=='VERIFIED'||result.evidenceStatus!=='COMPLETE')return null;
  if(request.route==='INDEPENDENT_CAS_WRITER_A'){
   if(result.executionStatus!=='PASS'||result.receiptSha256!==request.receiptSha256||result.evidenceSha256!==request.receiptSha256||result.details?.requestBodySha256!==request.requestBodySha256||result.details?.request?.requestId!==request.requestId||result.details.request.operation!==request.operation)return null;
  }else if(request.route==='INDEPENDENT_B'){
   if(result.executionStatus!=='SUCCEEDED'||result.details?.resultStatus!=='SUCCEEDED'||result.installationStatus!=='SUCCEEDED')return null;
  }else if(!['GENERAL_RETAINED','GENERAL_PAGED','INDEPENDENT_A'].includes(request.route)||result.executionStatus!=='PASS')return null;
  return {request,result};
 }]));
 return createInstallationCollector({providers,publicRepositories,verifyEvidence:async(component,raw)=>{
  if(!raw)return null;
  return verifyCurrentInstallation(component,raw);
 }});
}
