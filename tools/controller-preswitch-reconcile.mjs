// Owner operator: resume intake after a proven pre-switch drain failure only.
// Never install the rejected target, stop processes, rewrite the old ledger or
// reconstruct a missing historical protection snapshot.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {createHash,randomUUID} from 'node:crypto';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {loadApprovedPackage,makePorts,protectedSnapshot,verifyRecoveryOperator,isolatedControllerStage,prevalidationInventory} from './update.mjs';
import {readFixedReadonlyBytes} from '../controller/fixed-readonly-bytes.mjs';
import {acquireInstallLock,releaseInstallClaim} from '../r17-writer-b/r17-b-claim.mjs';
import {deployableControllerTreePaths} from './maintenance-contract.mjs';
const base='E:/ZGmini/automation/pc-maintenance',control='E:/ZGmini/automation/pc-control',home='E:/ZGmini/data/pc-writer';
const repo=path.dirname(path.dirname(fileURLToPath(import.meta.url))),repository='ansqhd5774-Choi/zgmini-pc-control';
const hash=b=>createHash('sha256').update(b).digest('hex');
const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
const alive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}};
const sha=/^[a-f0-9]{40}$/,digest=/^[a-f0-9]{64}$/;
const fixed=(p,root=base)=>{const r=readFixedReadonlyBytes(p,{verifiedRoot:root,minBytes:2,maxBytes:4*1024*1024});need(r.ok,'PRESWITCH_FIXED_FILE_UNVERIFIED');return r.bytes;};
const json=(p,root)=>JSON.parse(fixed(p,root));
const git=(...args)=>execFileSync('git',args,{cwd:repo,windowsHide:true,timeout:60000,maxBuffer:8*1024*1024});
function sameCas(a,b,except=[]){return a&&b&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>except.includes(k)||a[k]===b[k]);}
export function classifyPreSwitchResume(e){
 const l=e?.ledger,m=e?.manifest;
 need(l?.status==='RECOVERY_REQUIRED'&&l.phase==='RECOVERY_REQUIRED'&&l.firstFail==='INTAKE_PAUSED'&&l.failureOperation==='waitForDrain'&&l.affectedScope==='SHARED_INTAKE'&&!l.postIssueNumber,'PRESWITCH_ORIGINAL_PHASE_UNVERIFIED');
 need(/^pc-update-[a-f0-9-]{36}$/.test(l.requestId??'')&&Number.isSafeInteger(e.issueNumber)&&e.issueNumber>0&&sha.test(m?.installedSha??'')&&sha.test(m?.targetSha??'')&&l.targetSha===m.targetSha&&l.installedShaBefore===m.installedSha,'PRESWITCH_REQUEST_BINDING_UNVERIFIED');
 need(e.actualControllerSha===m.installedSha&&e.controllerBytesVerified===true&&e.stageIsolated===true&&e.snapshotAbsent===true&&e.originalProtectionAbsent===true,'PRESWITCH_RUNTIME_NOT_PROVEN_UNCHANGED');
 need(e.ownerDead===true&&e.ownerMarkerMatches===true&&e.supervisorVerified===true&&e.maintenanceVerified===true,'PRESWITCH_OWNER_UNVERIFIED');
 need(['disabled_manually','active'].includes(e.workflowState)&&e.backlogVerified===true,'PRESWITCH_INTAKE_UNVERIFIED');
 need(e.cas&&Object.keys(e.cas).length===10&&Object.values(e.cas).every(v=>digest.test(v)),'PRESWITCH_CAS_UNVERIFIED');
 return {schema:'ZGMINI_GENERIC_PRESWITCH_PLAN_V1',requestId:l.requestId,issueNumber:e.issueNumber,actualControllerSha:m.installedSha,rejectedTargetSha:m.targetSha,
  originalLedgerPreserved:true,originalBaselineReconstructed:false,controllerChanged:false,originalRequestRetried:false,cas:e.cas};
}
export async function coordinatePreSwitchResume(plan,p){
 const fresh=classifyPreSwitchResume(await p.observe());need(sameCas(plan.cas,fresh.cas),'PRESWITCH_CAS_CHANGED');
 let held=false,started=false;
 try{
  await p.acquire();held=true;need(sameCas(plan.cas,classifyPreSwitchResume(await p.observe()).cas),'PRESWITCH_CAS_CHANGED');
  await p.record('PREPARED');started=true;
  await p.resume();await p.record('INTAKE_RESUMED');await p.backlog();
  need(await p.verify()===true,'PRESWITCH_FINAL_STATE_UNVERIFIED');
  const a=await p.archive();need(a?.leaseArchived===true&&a.bytesVerified===true&&a.originalLedgerPreserved===true,'PRESWITCH_ARCHIVE_UNVERIFIED');
  const result={...plan,status:'PRE_SWITCH_INTAKE_RECOVERED',workflowEnabled:true,backlogReconciled:true,leaseArchived:true};
  await p.record('COMPLETE',result);started=false;return result;
 }finally{if(held)await p.release({retain:started});}
}
function gh(route){return JSON.parse(execFileSync('gh',['api','repos/'+repository+'/'+route],{windowsHide:true,encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024}));}
async function inspect(requestId){
 need(/^pc-update-[a-f0-9-]{36}$/.test(requestId),'PRESWITCH_REQUEST_ID');
 const files={ledger:base+'/ledger/'+requestId+'.json',owner:base+'/leases/controller-install/owner.json',marker:base+'/leases/controller-install/RECOVERY_REQUIRED.json',backlog:base+'/backlog/'+requestId+'.json',approval:base+'/approved/'+requestId+'.json',host:control+'/host.json',supervisor:control+'/leases/supervisor/owner.json',maintenance:base+'/MAINTENANCE_INSTALL.json'};
 const raw=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,fixed(p,['host','supervisor'].includes(k)?control:base)])),v=Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,JSON.parse(b)]));
 const pkg=loadApprovedPackage(requestId,files.approval,{recovery:true}),host=v.host,st=json(control+'/SUPERVISOR_STATUS.json',control),owner=v.owner;
 verifyRecoveryOperator(v.supervisor.pid,{sourceDesktopAncestry:true});
 await makePorts(pkg,pkg.issueNumber,{recoveryOperator:true}).ports.capturePrevalidationBaseline();
 const inventory=prevalidationInventory(host);need(inventory,'PRESWITCH_HOST_INVENTORY_UNVERIFIED');
 const treePaths=source=>deployableControllerTreePaths(git('ls-tree','-r','--name-only',source,'--','controller','config').toString().trim().split(/\r?\n/)).sort();
 const controllerBytesVerified=JSON.stringify(Object.keys(inventory).sort())===JSON.stringify(treePaths(pkg.manifest.installedSha))&&Object.entries(inventory).every(([p,d])=>hash(fixed(control+'/'+p,control))===d&&hash(git('show',pkg.manifest.installedSha+':'+p))===d);
 const stageRoot=control+'/backups/controller-update-'+requestId,stageHost=json(stageRoot+'/stage/host.json',control);
 const stageFiles=Object.keys(stageHost.controllerFiles??{});
 const stageIsolated=stageHost.controllerSourceSha===pkg.manifest.targetSha&&isolatedControllerStage(stageRoot,stageFiles)&&JSON.stringify([...stageFiles].sort())===JSON.stringify(treePaths(pkg.manifest.targetSha))&&stageFiles.every(p=>/^(controller\/[a-z0-9-]+\.mjs|config\/operations\.json)$/.test(p)&&hash(fixed(stageRoot+'/stage/'+p,control))===stageHost.controllerFiles[p]&&hash(git('show',pkg.manifest.targetSha+':'+p))===stageHost.controllerFiles[p]);
 const leaseNames=fs.readdirSync(base+'/leases/controller-install').sort();
 const ownerMarkerMatches=JSON.stringify(leaseNames)==='["RECOVERY_REQUIRED.json","owner.json"]'&&owner.pid===v.marker.requestOwnerPid&&owner.nonce===v.marker.nonce&&owner.purpose==='controller-update';
 const maintenanceVerified=Object.entries(v.maintenance.files??{}).length>=7&&Object.entries(v.maintenance.files).every(([p,d])=>/^tools\/[a-z0-9.-]+$/.test(p)&&hash(fixed(base+'/'+p))===d);
 const workflowState=gh('actions/workflows/pc-job.yml').state,backlog=v.backlog,windows=backlog.windows;
 const backlogVerified=backlog.requestId===requestId&&Array.isArray(windows)&&windows.length===1&&Number.isFinite(Date.parse(windows[0].pausedAt))&&Object.values(backlog.replays??{}).every(x=>['DONE','SKIPPED_RESULT_PRESENT','REJECTED_INVALID_ORIGINAL'].includes(x.status));
 const protection=protectedSnapshot(),cas={...Object.fromEntries(Object.entries(raw).map(([k,b])=>[k,hash(b)])),stage:hash(Buffer.from(JSON.stringify(stageHost))),protection:hash(Buffer.from(JSON.stringify(protection)))};
 return {ledger:v.ledger,manifest:pkg.manifest,issueNumber:pkg.issueNumber,actualControllerSha:host.controllerSourceSha,controllerBytesVerified,stageIsolated,snapshotAbsent:!fs.existsSync(stageRoot+'/snapshot'),originalProtectionAbsent:!fs.existsSync(stageRoot+'/PROTECTED_BEFORE.json'),ownerDead:alive(owner.pid)===false,ownerMarkerMatches,supervisorVerified:st.pid===v.supervisor.pid&&st.sourceSha===pkg.manifest.installedSha&&Date.now()-Date.parse(st.at)>=0&&Date.now()-Date.parse(st.at)<45000&&alive(st.pid)===true,maintenanceVerified,workflowState,backlogVerified,cas,pkg,files};
}
export async function main(args=process.argv.slice(2)){
 need(process.platform==='win32'&&os.hostname().toUpperCase()==='PC'&&!process.env.GITHUB_ACTIONS&&!process.env.RUNNER_NAME,'PRESWITCH_OPERATOR_ONLY');
 need(args.length===2&&['--prepare','--execute'].includes(args[0]),'PRESWITCH_ARGUMENTS');
 const requestId=args[1],first=await inspect(requestId),plan=classifyPreSwitchResume(first),sourceSha=git('rev-parse','HEAD').toString().trim();
 if(args[0]==='--prepare')return {...plan,sourceSha,proofCommitment:hash(Buffer.from(JSON.stringify(plan))),operationalWrites:0};
 const approvalFile='approvals/controller-preswitch-recoveries/'+requestId+'.json',a=JSON.parse(git('show','refs/remotes/origin/main:'+approvalFile));
 need(a.schema==='ZGMINI_PRESWITCH_INTAKE_RECOVERY_V1'&&a.requestId===requestId&&a.issueNumber===plan.issueNumber&&a.actualControllerSha===plan.actualControllerSha&&a.rejectedTargetSha===plan.rejectedTargetSha&&a.proofCommitment===hash(Buffer.from(JSON.stringify(plan)))&&sameCas(a.cas,plan.cas),'PRESWITCH_APPROVAL_MISMATCH');
 git('merge-base','--is-ancestor',a.sourceSha,'refs/remotes/origin/main');need(git('rev-parse',a.sourceSha+':tools/controller-preswitch-reconcile.mjs').equals(git('hash-object','--path=tools/controller-preswitch-reconcile.mjs','tools/controller-preswitch-reconcile.mjs')),'PRESWITCH_SOURCE_DRIFT');
 const reservation=base+'/leases/controller-recovery',nonce=randomUUID(),writerLock=home+'/writer-source-install.lock',recoveryId=requestId+'-intake',out=base+'/recovery/'+requestId+'-preswitch-'+nonce,record=out+'.json',archive=out+'.lease';
 let writer=null,reserved=false;
 const persist=(phase,result)=>{const data={schema:'ZGMINI_PRESWITCH_INTAKE_RECOVERY_RESULT_V1',phase,sourceSha,plan,at:new Date().toISOString(),...(result?{result}:{})};const tmp=record+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,record);};
 const ports=makePorts(first.pkg,first.issueNumber,{recoveryOperator:true}).ports;
 const owned=()=>need(reserved&&json(reservation+'/owner.json').nonce===nonce&&writer&&fs.readFileSync(writerLock,'utf8')===recoveryId,'PRESWITCH_RESERVATION_CHANGED');
 return await coordinatePreSwitchResume(plan,{
  observe:()=>inspect(requestId),
  acquire:()=>{fs.mkdirSync(reservation);reserved=true;try{fs.writeFileSync(reservation+'/owner.json',JSON.stringify({pid:process.pid,nonce,requestId})+'\n',{flag:'wx'});writer=acquireInstallLock({journalRoot:home+'/writer-b-install-once',requestId:recoveryId,sharedLock:writerLock});}catch(e){if(reserved){fs.unlinkSync(reservation+'/owner.json');fs.rmdirSync(reservation);reserved=false;}throw e;}},
  record:(phase,result)=>{owned();persist(phase,result);},
  resume:async()=>{owned();await ports.resumeIntake();},backlog:async()=>{owned();await ports.reconcileBacklog();},
  verify:async()=>{owned();const after=await inspect(requestId);return sameCas(plan.cas,after.cas,['backlog'])&&after.workflowState==='active'&&after.backlogVerified&&json(first.files.backlog).windows.every(w=>!!w.resumedAt)&&await ports.verifyPrevious({installedSha:plan.actualControllerSha,requireRunning:true,requireIdle:false});},
  archive:async()=>{owned();need(sameCas(plan.cas,(await inspect(requestId)).cas,['backlog']),'PRESWITCH_ARCHIVE_CAS_CHANGED');const src=path.resolve(base,'leases/controller-install'),dest=path.resolve(archive);need(src.startsWith(path.resolve(base,'leases')+path.sep)&&dest.startsWith(path.resolve(base,'recovery')+path.sep)&&!fs.existsSync(dest),'PRESWITCH_ARCHIVE_PATH_SCOPE');fs.renameSync(src,dest);return {leaseArchived:!fs.existsSync(src),bytesVerified:hash(fixed(dest+'/owner.json'))===plan.cas.owner&&hash(fixed(dest+'/RECOVERY_REQUIRED.json'))===plan.cas.marker,originalLedgerPreserved:hash(fixed(first.files.ledger))===plan.cas.ledger};},
  release:({retain})=>{if(writer){releaseInstallClaim({fd:writer.fd,sharedLock:writerLock,requestId:recoveryId,retain});writer=null;}if(reserved&&!retain){need(json(reservation+'/owner.json').nonce===nonce,'PRESWITCH_RESERVATION_CHANGED');fs.unlinkSync(reservation+'/owner.json');fs.rmdirSync(reservation);reserved=false;}}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().then(r=>console.log(JSON.stringify(r))).catch(e=>{console.log(JSON.stringify({status:'PRESWITCH_RECOVERY_STOP',code:/^[A-Z0-9_]+$/.test(e.code??'')?e.code:'PRESWITCH_RECOVERY_UNVERIFIED'}));process.exitCode=1;});
