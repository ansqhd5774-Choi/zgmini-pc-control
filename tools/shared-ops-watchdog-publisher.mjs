import {createIntegratedSnapshotCollector,createOfficialWriterExecutionReader} from './shared-ops-integrated-collector.mjs';
// Export only the already pinned, read-only verifier; never a signing authority.
export {createOfficialWriterExecutionReader};
import {createOfficialWriterExecutionLocator} from './shared-ops-official-result-locator.mjs';
export {createOfficialWriterExecutionLocator};
import {createCollectedSharedOpsPublisher} from './shared-ops-publisher.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',issue=8074,owner=327938088;
const endpoint='repos/'+repository+'/issues/'+issue;
// Dormant adapter: caller must supply verified installed authority and exclusive cutover proof.
export function createWatchdogSharedOpsPublisher({run,readOwner,pid,nonce,authorize,exclusive,createInstallation,reader,publicRepositories,comparison,resources,installationEvidence,clock,maxAgeMs=300000}={}){
 if([run,readOwner,authorize,exclusive,createInstallation].some(f=>typeof f!=='function')||!Number.isSafeInteger(pid)||pid<1||typeof nonce!=='string'||!nonce)throw Error('WATCHDOG_PUBLISHER_CONTRACT');
 let busy=false;
 const guard=async()=>{
  const o=await readOwner();
  if(o?.pid!==pid||o.nonce!==nonce||await exclusive()!==true||await authorize()!==true)throw Error('WATCHDOG_PUBLICATION_UNVERIFIED');
  const last=await readOwner();
  if(last?.pid!==pid||last.nonce!==nonce)throw Error('WATCHDOG_OWNER_CHANGED');
 };
 const api=async(method,body)=>{
  await guard();
  const args=['api','--hostname','github.com','--method',method,endpoint];
  if(method==='PATCH')args.push('-f','body='+body);
  const x=JSON.parse(await run(args));
  if(x.number!==issue||x.repository_url!=='https://api.github.com/repos/'+repository||x.user?.id!==owner||x.pull_request||x.state!=='open'||typeof x.body!=='string')throw Error('ISSUE_IDENTITY');
  await guard();
  return x;
 };
 const transport={async read(){const x=await api('GET');return {repository,issue,state:x.state,body:x.body};},async updateBody(q){
  if(q.repository!==repository||q.issue!==issue||typeof q.body!=='string')throw Error('TARGET_MISMATCH');
  if((await api('PATCH',q.body)).body!==q.body)throw Error('PATCH_MISMATCH');
 }};
 const serialize=async(key,fn)=>{
  if(key!=='shared-ops-8074'||busy)throw Error('WATCHDOG_PUBLICATION_BUSY');
  busy=true;
  try{await guard();return await fn();}finally{busy=false;}
 };
 const installation={async collect(context){await guard();const c=await createInstallation();return c.collect(context);}};
 const collector=createIntegratedSnapshotCollector({reader,publicRepositories,installation,comparison,resources,installationEvidence});
 return createCollectedSharedOpsPublisher({transport,serialize,collector,clock,maxAgeMs});
}
