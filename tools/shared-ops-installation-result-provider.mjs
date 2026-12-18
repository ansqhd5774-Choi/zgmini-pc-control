import {createInstallationCollector} from './shared-ops-installation-collector.mjs';
const components=['Controller','WriterA','WriterB','Core'];
// A recovered report is historical evidence, not proof of current installation.
export function createOfficialInstallationCollector({officialReader,selectRequest,verifyCurrentInstallation,publicRepositories}={}){
 if(typeof officialReader?.read!=='function'||typeof selectRequest!=='function'||typeof verifyCurrentInstallation!=='function')throw Error('INSTALLATION_RESULT_AUTHORITY_REQUIRED');
 const providers=Object.fromEntries(components.map(component=>[component,async()=>{
  const request=await selectRequest(component);
  if(!request)return null;
  const result=await officialReader.read(request);
  if(result?.schema!=='ZGMINI_SHARED_OFFICIAL_RESULT_V1'||result.route!==request.route||result.issueNumber!==request.issueNumber||result.transferStatus!=='VERIFIED'||result.evidenceStatus!=='COMPLETE'||result.executionStatus!=='PASS')return null;
  return {request,result};
 }]));
 return createInstallationCollector({providers,publicRepositories,verifyEvidence:async(component,raw)=>{
  if(!raw)return null;
  return verifyCurrentInstallation(component,raw);
 }});
}
