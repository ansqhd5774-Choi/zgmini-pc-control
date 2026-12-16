// Installed beside the manual launcher. Import only the manifest-pinned live
// Watchdog and reuse its Controller provenance, owner and executable checks.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const home='E:/ZGmini/automation/pc-watchdog';
const digest=b=>createHash('sha256').update(b).digest('hex');
export async function runnerStartCommand(mode,{root=home,load=p=>import(pathToFileURL(p).href)}={}){
 if(!['--check','--start'].includes(mode))throw Error('RUNNER_START_ARGUMENT_INVALID');
 const manifest=path.join(root,'INSTALL.json'),script=path.join(root,'runner-watchdog.mjs');
 for(const file of [manifest,script]){
  const st=fs.lstatSync(file);
  if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)throw Error('RUNNER_START_RUNTIME_UNTRUSTED');
 }
 const installed=JSON.parse(fs.readFileSync(manifest,'utf8'));
 if(!/^[a-f0-9]{64}$/.test(installed.sha256??'')||digest(fs.readFileSync(script))!==installed.sha256)
  throw Error('WATCHDOG_SOURCE_DRIFT');
 const runtime=await load(script);
 if(typeof runtime.prepareRunnerSupervisorStart!=='function'||typeof runtime.startVerifiedRunnerSupervisor!=='function')
  throw Error('RUNNER_START_RUNTIME_VERSION_UNSUPPORTED');
 const result=mode==='--start'?await runtime.startVerifiedRunnerSupervisor({installed}):
  await runtime.prepareRunnerSupervisorStart({installed});
 // No private owner, heartbeat, nonce, command line or raw exception delivery.
 return Object.fromEntries(['status','code','controllerSourceSha','manifestSha256',
  'startNeeded','processProof','supervisorPid','archivedPriorLease'].filter(k=>Object.hasOwn(result,k)).map(k=>[k,result[k]]));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await runnerStartCommand(process.argv[2])));}
 catch(error){const c=error?.code??error?.message;
  console.log(JSON.stringify({status:'BLOCKED',code:typeof c==='string'&&/^[A-Z][A-Z0-9_]{1,99}$/.test(c)?c:'RUNNER_START_CHECK_FAILED'}));
  process.exitCode=1;
 }
}
