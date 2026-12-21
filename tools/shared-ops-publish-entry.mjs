import {createArtifactEvidenceStore} from './shared-ops-artifact-store.mjs';
import {createArtifactOutput} from './shared-ops-artifact-output.mjs';
import {createSourceVerifier} from './shared-ops-artifact-source.mjs';
import {createArtifactTransport} from './shared-ops-artifact-transport.mjs';
import {appendFileSync} from 'node:fs';
import {createOfficialResultLocator} from './shared-ops-official-result-locator.mjs';
import {createObservedControllerInstallationReader,reconcileOfficialControllerQueue} from './shared-ops-controller-installation-state.mjs';
import {createWatchdogCompatibilityReader} from './shared-ops-watchdog-compatibility.mjs';
import {createProtectionLockEvidenceCollector,createControllerInstallLockProvider,createIndividualEvidenceReader,createControllerIntegrityReader} from './shared-ops-protection-lock-evidence.mjs';
import {readFileSync} from 'node:fs';
import {isInventoryCompletion,isCompatibilityCompletion} from './shared-ops-inventory-event.mjs';
import {createRepositorySnapshotCollector} from './shared-ops-integrated-collector.mjs';
import {createCollectedSharedOpsPublisher} from './shared-ops-publisher.mjs';
const repo='ansqhd5774-Choi/zgmini-pc-control',issue=8074;
const token=process.env.GITHUB_TOKEN;
if(!token||process.env.GITHUB_ACTIONS!=='true'||process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REPOSITORY_ID!=='1442936296'||process.env.GITHUB_REF!=='refs/heads/main'||process.env.GITHUB_WORKFLOW!=='Shared operations snapshot 8074')throw Error('WORKFLOW_CONTEXT');
if(process.env.GITHUB_EVENT_NAME==='workflow_run'&&!((event)=>isInventoryCompletion(event)||isCompatibilityCompletion(event))(JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'))))throw Error('INVENTORY_EVENT_CONTEXT');
const endpoint='https://api.github.com/repos/'+repo+'/issues/'+issue;
async function api(method,body){
 const r=await fetch(endpoint,{method,redirect:'error',headers:{authorization:'Bearer '+token,accept:'application/vnd.github+json','content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('ISSUE_HTTP_'+r.status);
 const x=await r.json();
 if(x.number!==issue||x.repository_url!=='https://api.github.com/repos/'+repo||x.user?.id!==327938088||x.pull_request||x.state!=='open')throw Error('ISSUE_IDENTITY');
 return x;
}
const transport={
 async read(){const x=await api('GET');return {repository:repo,issue,state:x.state,body:x.body};},
 async updateBody({repository,issue:number,body}){
  if(repository!==repo||number!==issue)throw Error('TARGET_MISMATCH');
  await api('PATCH',{body});
 }
};
function diagnosticControllerProvider(reader){
 const provider=createControllerInstallLockProvider(reader);
 return async context=>{
  let result=null;
  try{result=await provider(context);return result;}
  finally{console.log(JSON.stringify({provider:'controller-install',authenticated:result?.authenticated===true,observedAt:result?.observedAt??null,evidenceSha256:result?.evidenceSha256??null}));}
 };
}
function diagnosticQueueReader(inventoryReader,reader){
 const existing=createObservedControllerInstallationReader({inventoryReader,reader});
 const locate=createOfficialResultLocator({reader});
 return async context=>{
  try{
   const inventory=await inventoryReader(context);
   const queue=await locate({...context,repository:repo,queueDiagnostic:true});
   const v=reconcileOfficialControllerQueue(queue,inventory,context);
   console.log(JSON.stringify({provider:'controller-queue-diagnostic',available:!!v,rows:v?.rows.length??null,unresolved:v?.rows.filter(x=>x.diagnosticCode!==null).length??null,identityMatched:v?.rows.filter(x=>x.identityMatched).length??null,localOnly:v?.localOnlyIssueNumbers.length??null,orphanCount:v?.orphanCount??null,lockHeld:v?.lockHeld??null,publicationAllowed:false}));
  }catch{console.log(JSON.stringify({provider:'controller-queue-diagnostic',available:false,publicationAllowed:false}));}
  return existing(context);
 };
}
const workflowPath='.github/workflows/shared-ops-8074.yml';
let evidenceStore,output,actualStore,setupTransport;
let initialized=false;
if(process.env.RUNNER_TEMP&&process.env.GITHUB_OUTPUT){
 const initialize=async()=>{if(initialized)return actualStore;initialized=true;
 try{
 setupTransport=createArtifactTransport({token,repository:repo});
 const run=await setupTransport.readRun(Number(process.env.GITHUB_RUN_ID));
 if(run.path!==workflowPath||run.head_sha!==process.env.GITHUB_SHA||run.repository?.id!==1442936296)throw Error('ARTIFACT_RUN_CONTEXT');
 output=createArtifactOutput({root:process.env.RUNNER_TEMP+'/shared-ops-comparison'});
 actualStore=createArtifactEvidenceStore({token,repository:repo,repositoryId:1442936296,workflowId:run.workflow_id,workflowPath,verifySource:createSourceVerifier({checkout:process.env.GITHUB_SHA,paths:[workflowPath,'tools','package.json']}),writeEvidence:output.writeEvidence});
 }catch{console.log('COMPARISON_ARTIFACT_DISABLED');}
 return actualStore;};
 evidenceStore={async load(input){return (await initialize())?.load(input);},async save(input,result){return (await initialize())?.save(input,result);}};
}
const collector=createRepositorySnapshotCollector({token,evidenceStore,repositories:[{name:repo,private:false,id:1442936296,publishComparison:true},{name:'ansqhd5774-Choi/zgmini',private:false,id:1398455648,publishComparison:true}],controllerInventoryLocator:true,officialResultLocator:true,coreInventoryLocator:true,writerAExecutionLocator:true,writerBExecutionLocator:true,createOperatingCollector:({inventoryReader,reader})=>createProtectionLockEvidenceCollector({readControllerInstallation:inventoryReader?diagnosticQueueReader(inventoryReader,reader):undefined,readCompatibility:createWatchdogCompatibilityReader({reader}),readIntegrity:inventoryReader?createControllerIntegrityReader(inventoryReader):undefined,readLocks:createIndividualEvidenceReader('locks',inventoryReader?{'controller-install':diagnosticControllerProvider(inventoryReader)}:{})})});
// Cross-run exclusion is provided by the fixed workflow concurrency group.
const publisher=createCollectedSharedOpsPublisher({transport,collector,maxAgeMs:300000,serialize:async(key,fn)=>{if(key!=='shared-ops-8074')throw Error('SERIALIZE_KEY');return fn();}});
try{console.log(JSON.stringify(await publisher.publish()));}finally{console.log(JSON.stringify({comparisonMetrics:collector.comparisonMetrics(),artifactSetupMetrics:setupTransport?.metrics()??null,artifactMetrics:actualStore?.metrics()??null}));if(output){const keys=output.keys();for(let i=0;i<Math.min(keys.length,4);i++)appendFileSync(process.env.GITHUB_OUTPUT,'evidence'+i+'='+keys[i]+'\n');}}
