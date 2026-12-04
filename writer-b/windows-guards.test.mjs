import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeTaskXmlBytes,coreQuietFromProbe,
 coreReadyForMaintenance,coreMaintenanceWindowBlockCode,coreMayInhibitNewStarts,inhibitCoreStarts,
 attestTaskFirstHopLauncher,restoreCoreAfterSourcePair} from './windows-guards.mjs';

const XML='<?xml version="1.0"?><Task><Settings><Enabled>true</Enabled></Settings></Task>';
const quiet=()=>({enabled:false,state:3,instances:0,
 relatedProcesses:0,unknownProcessLines:0});

test('reserved window accepts known running Core for inhibition, never for source switch',()=>{
 for(const state of [2,3,4]){
  const probe={...quiet(),enabled:true,state,instances:1,relatedProcesses:2};
  assert.equal(coreMayInhibitNewStarts(probe),true);
  assert.equal(coreQuietFromProbe(probe,true),false);
 }
 for(const delta of [{enabled:false},{state:0},{state:1},
  {unknownProcessLines:NaN},{instances:-1},{relatedProcesses:NaN}])
  assert.equal(coreMayInhibitNewStarts({...quiet(),enabled:true,...delta}),false);
});

test('missing EnginePID evidence does not block inhibiting new starts of the exact approved Task',()=>{
 const active={...quiet(),enabled:true,state:4,instances:1,unknownProcessLines:1};
 assert.equal(coreMayInhibitNewStarts(active),true);
 assert.equal(coreQuietFromProbe({...active,enabled:false,state:1},false),false,
  'unknown process evidence still blocks every source/config switch');
});

test('fixed Task inhibition persists intent and verifies disabled state without killing running Core',()=>{
 const steps=[];let enabled=true;
 const io={assertBase:()=>steps.push('base'),definitionMatches:()=>true,
  probe:()=>({...quiet(),enabled,state:enabled?4:1,instances:1,relatedProcesses:2}),
  cycleLockExists:()=>true,journal:x=>steps.push(x),disable:()=>{steps.push('disable');enabled=false;}};
 inhibitCoreStarts(io,{reserved:true});
 assert.deepEqual(steps,['base','TASK_PAUSE_INTENT','disable','TASK_PAUSED']);
 assert.equal(io.probe().instances,1);
 assert.equal(coreQuietFromProbe(io.probe(),true),false);
});

test('failed inhibition, unknown state, Task drift and intent write failure never reach a quiet/switch pass',()=>{
 for(const mode of ['unknown','drift','intent','disable','readback']){
  const steps=[];
  const io={assertBase:()=>{},definitionMatches:()=>mode!=='drift',
   probe:()=>({...quiet(),enabled:true,state:mode==='unknown'?0:4}),
   cycleLockExists:()=>true,
   journal:x=>{steps.push(x);if(mode==='intent')throw new Error('disk');},
   disable:()=>{steps.push('disable');if(mode==='disable')throw new Error('child');}};
  assert.throws(()=>inhibitCoreStarts(io,{reserved:true}),undefined,mode);
  assert.equal(steps.includes('TASK_PAUSED'),false,mode);
  if(['unknown','drift','intent'].includes(mode))assert.equal(steps.includes('disable'),false);
 }
});

test('Windows Task XML decoder preserves UTF-8/UTF-8 BOM/UTF-16LE identities',()=>{
 assert.equal(decodeTaskXmlBytes(Buffer.from(XML)),XML);
 assert.equal(decodeTaskXmlBytes(Buffer.concat([
  Buffer.from([0xef,0xbb,0xbf]),Buffer.from(XML)])),XML);
 assert.equal(decodeTaskXmlBytes(Buffer.concat([
  Buffer.from([0xff,0xfe]),Buffer.from(XML,'utf16le')])),XML);
 assert.equal(decodeTaskXmlBytes(Buffer.from(XML,'utf16le')),XML);
});

test('malformed Task XML bytes and unsupported UTF-16BE reject read-only',()=>{
 assert.throws(()=>decodeTaskXmlBytes(Buffer.from([0xfe,0xff,0,60,0,0])),
  {code:'WRITER_B_TASK_XML_ENCODING_STOP'});
 assert.throws(()=>decodeTaskXmlBytes(Buffer.from('not-xml')),
  {code:'WRITER_B_TASK_XML_STOP'});
 assert.throws(()=>decodeTaskXmlBytes(Buffer.from([0xff,0xfe,0x3c,0,0x3e])),
  {code:'WRITER_B_TASK_XML_ENCODING_STOP'});
});

test('Core drain requires disabled Task, no active instance/process, no cycle lock',()=>{
 assert.equal(coreQuietFromProbe(quiet(),false),true);
 assert.equal(coreQuietFromProbe({...quiet(),state:1},false),true,
  'a disabled Task with no active instances remains quiescent');
 for(const delta of [{enabled:true},{state:0},{state:2},{state:4},
  {state:undefined},{instances:1},
  {relatedProcesses:1},{unknownProcessLines:1}])
  assert.equal(coreQuietFromProbe({...quiet(),...delta},false),false);
 assert.equal(coreQuietFromProbe(quiet(),true),false);
});

test('Core maintenance window requires enabled READY Task with no running Core',()=>{
 const ready={...quiet(),enabled:true};
 assert.equal(coreReadyForMaintenance(ready,false),true);
 assert.equal(coreMaintenanceWindowBlockCode(ready,false),null);
 // A live Core cycle should not be interrupted for an installation.
 for(const change of [{state:4},{state:2},{state:0},{instances:1},
  {relatedProcesses:2},{unknownProcessLines:1},{enabled:false}]){
  assert.equal(coreReadyForMaintenance({...ready,...change},false),false);
 }
 assert.equal(coreReadyForMaintenance(ready,true),false);
 assert.equal(coreMaintenanceWindowBlockCode({...ready,relatedProcesses:2},false),
  'WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED');
 assert.equal(coreMaintenanceWindowBlockCode(ready,true),
  'WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED');
 assert.equal(coreMaintenanceWindowBlockCode({...ready,state:0},false),
  'WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED');
});

const LAUNCHER=String.raw`E:\ZGmini\data\pc-writer\archive-sidecar-r7\run-original-then-archive.vbs`;
const xmlAction=(command,args,workingDirectory='')=>
 `<Task><Actions><Exec><Command>${command}</Command>`+
 `<Arguments>${args}</Arguments>`+
 (workingDirectory?`<WorkingDirectory>${workingDirectory}</WorkingDirectory>`:'')+
 '</Exec></Actions></Task>';
const firstHopManifest=(launcher=LAUNCHER)=>({
 files:[{path:'scripts/pc-writer/run-local.mjs'}],
 runtimeDependencies:{consumers:[{id:'core-launcher',kind:'LAUNCHER',
  path:launcher,sha256:'a'.repeat(64),dependsOn:['scripts/pc-writer/run-local.mjs']}]},
});
const att=(taskXml,manifest=firstHopManifest(),realpath=p=>p)=>
 attestTaskFirstHopLauncher({taskXml,manifest,realpath});

test('first Task hop matches approved E: absolute WSH launcher only',()=>{
 const result=att(xmlAction('C:\\Windows\\System32\\cscript.exe',
  `//NoLogo "${LAUNCHER}"`));
 assert.deepEqual(result,{status:'PASS',code:'FIRST_HOP_TASK_LAUNCHER_MATCH',
  consumerId:'core-launcher',runtimeChainVerified:false});
});

test('approved Task WorkingDirectory resolves relative VBS and CMD first hops',()=>{
 const wd=String.raw`E:\ZGmini\data\pc-writer\archive-sidecar-r7`;
 assert.equal(att(xmlAction('wscript.exe','run-original-then-archive.vbs',wd)).status,'PASS');
 const script=String.raw`E:\ZGmini\data\pc-writer\task-root\launcher.cmd`;
 const cmdManifest=firstHopManifest(script);
 const result=att(xmlAction('cmd.exe','/D /C launcher.cmd',
  String.raw`E:\ZGmini\data\pc-writer\task-root`),cmdManifest);
 assert.equal(result.code,'FIRST_HOP_TASK_LAUNCHER_MATCH');
});

test('C: compatibility junction is accepted only if its native realpath is the approved E: file',()=>{
 const legacy=String.raw`C:\ZGmini\data\pc-writer\archive-sidecar-r7\run-original-then-archive.vbs`;
 assert.equal(att(xmlAction('wscript.exe',`"${legacy}"`),
  firstHopManifest(),p=>p===legacy?LAUNCHER:p).status,'PASS');
 assert.throws(()=>att(xmlAction('wscript.exe',`"${legacy}"`),
  firstHopManifest(),p=>p),{code:'WRITER_B_FIRST_HOP_OUTSIDE_SCOPE_STOP'});
});

test('unknown relative Task hop, multiple Exec and dynamic argument never pass',()=>{
 const valid=xmlAction('wscript.exe','run-original-then-archive.vbs');
 assert.throws(()=>att(valid),{code:'WRITER_B_FIRST_HOP_UNRESOLVED_STOP'});
 const two=xmlAction('wscript.exe',`"${LAUNCHER}"`).replace(
  '</Actions>',`<Exec><Command>wscript.exe</Command><Arguments>${LAUNCHER}</Arguments></Exec></Actions>`);
 assert.throws(()=>att(two),{code:'WRITER_B_FIRST_HOP_UNRESOLVED_STOP'});
 assert.throws(()=>att(xmlAction('wscript.exe','%RUNNER_TEMP%\\launch.vbs')),
  {code:'WRITER_B_FIRST_HOP_UNRESOLVED_STOP'});
 assert.throws(()=>att(xmlAction('wscript.exe',`"${LAUNCHER}" & start evil.cmd`)),
  {code:'WRITER_B_FIRST_HOP_UNRESOLVED_STOP'});
});

test('first hop mismatch rejects even identical basename in a different folder',()=>{
 const different=String.raw`E:\ZGmini\data\pc-writer\other\run-original-then-archive.vbs`;
 assert.throws(()=>att(xmlAction('wscript.exe',`"${different}"`)),
  {code:'WRITER_B_FIRST_HOP_LAUNCHER_MISMATCH_STOP'});
 assert.throws(()=>att(xmlAction('wscript.exe',`"${LAUNCHER}"`),
  firstHopManifest(String.raw`E:\ZGmini\data\pc-writer\other\run-original-then-archive.vbs`)),
  {code:'WRITER_B_FIRST_HOP_LAUNCHER_MISMATCH_STOP'});
});

test('non-entrypoint-only changes never acquire a Task first-hop global Gate',()=>{
 const manifest={files:[{path:'lib/feature-only.mjs'}],runtimeDependencies:{consumers:[]}};
 assert.equal(attestTaskFirstHopLauncher({taskXml:'unavailable',manifest,
  realpath:()=>{throw Error('should not be called');}}).status,'NOT_APPLICABLE');
});

test('Writer B reenable uses current pair and fresh state; only ordinary transient observations may wait',async()=>{
 const q=quiet(),base='b'.repeat(40),prepared='c'.repeat(40);
 const pair=(head=prepared,configSource=head)=>({head,configSource});
 const cases=[
  {name:'normal',enable:1,probes:2},
  {name:'original rollback retains compatibility',pairs:[pair(base)],states:[{...q,instances:1}],locks:[true],enable:1,probes:1},
  {name:'already enabled',states:[{...q,enabled:true,state:4}],enable:0,probes:1},
  {name:'transient lock',locks:[true,false],waits:1,enable:1},
  {name:'transient process',states:[q,{...q,relatedProcesses:1},q],waits:1,enable:1},
  {name:'transient unknown',states:[q,{...q,unknownProcessLines:1},q],waits:1,enable:1},
  {name:'transient state',states:[q,{...q,state:0},q],waits:1,enable:1},
  {name:'second observation',locks:[true,true,false],waits:2,enable:1},
  {name:'persistent lock',locks:[true],waits:2,code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'persistent active',states:[q,{...q,state:4,instances:1}],waits:2,code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'persistent unknown',states:[q,{...q,unknownProcessLines:1}],waits:2,code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'persistent queued',states:[q,{...q,state:2}],waits:2,code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'pair mismatch',pairs:[pair(prepared,base)],code:'WRITER_B_CORE_REENABLE_SOURCE_PAIR_STOP'},
  {name:'foreign matching pair',pairs:[pair('d'.repeat(40))],code:'WRITER_B_CORE_REENABLE_SOURCE_PAIR_STOP'},
  {name:'pair moves to base',pairs:[pair(),pair(base)],locks:[true],waits:1,code:'WRITER_B_CORE_REENABLE_SOURCE_PAIR_STOP'},
  {name:'pair drift during wait',pairs:[pair(),pair(prepared,base)],locks:[true],waits:1,code:'WRITER_B_CORE_REENABLE_SOURCE_PAIR_STOP'},
  {name:'initial XML drift',definitions:[false],code:'WRITER_B_CORE_RESTORE_TASK_XML_DRIFT_STOP'},
  {name:'XML drift during wait',definitions:[true,false],locks:[true],waits:1,code:'WRITER_B_CORE_RESTORE_TASK_XML_DRIFT_STOP'},
  {name:'enable call fails',enableError:true,enable:1,code:'WRITER_B_EXECUTION_FAILED_STOP'},
  {name:'clock budget consumed',locks:[true],clockJump:3500,waits:1,code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'external enable',states:[q,q,{...q,enabled:true}],locks:[true],waits:1,code:'WRITER_B_CORE_REENABLE_TASK_STATE_CHANGED_STOP'},
  {name:'stale first sample',states:[{...q,relatedProcesses:1},q],enable:1,probes:2},
  {name:'new process after pair',states:[q,{...q,relatedProcesses:1}],waits:2,code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'probe read fails',probeErrorAt:2,code:'WRITER_B_TASK_PROBE_STOP'},
  {name:'reserved normal',reserved:true,enable:1},
  {name:'reserved nonquiet cannot extend approved hold',reserved:true,locks:[true,false],code:'WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'},
  {name:'already enabled XML changes',states:[{...q,enabled:true}],definitions:[true,false],code:'WRITER_B_CORE_ENABLED_DRIFT_STOP'},
 ];
 for(const c of cases){
  let time=0,probes=0,waits=0,enable=0,journals=0,definitions=0,pairs=0,locks=0;
  const steps=[];
  const at=(a,i,f)=>a?.[Math.min(i,a.length-1)]??f;
  const fail=code=>{throw Object.assign(Error(code),{code});};
  const io={
   baseHead:base,preparedSha:prepared,
   definitionMatches:()=>at(c.definitions,definitions++,true),
   readSourcePair:()=>{steps.push('pair');return at(c.pairs,pairs++,pair());},
   probe:()=>{steps.push('probe');const i=probes++;
    if(c.probeErrorAt===i+1)fail('WRITER_B_TASK_PROBE_STOP');
    return at(c.states,i,q);},
   cycleLockExists:()=>at(c.locks,locks++,false),
   clock:()=>time,wait:async ms=>{assert.ok(ms>0&&ms<=1500,c.name);waits++;time+=c.clockJump??ms;},
   enable:()=>{enable++;if(c.enableError)fail('WRITER_B_EXECUTION_FAILED_STOP');},
   journal:phase=>{assert.equal(phase,'CORE_RESUMED');journals++;},
  };
  const promise=restoreCoreAfterSourcePair(io,{reserved:c.reserved===true});
  if(c.code)await assert.rejects(promise,error=>{
   assert.equal(error.code,c.code,c.name);
   if(c.code==='WRITER_B_CORE_REENABLE_NOT_QUIET_STOP'){
    const d=error.idleObservation;
    assert.equal(d.windowMs,3000,c.name);
    assert.equal(d.samples,locks,c.name);
    assert.equal(d.activeSamples+d.otherSamples,d.samples,c.name);
    assert.equal(d.readySamples,0,c.name);
    assert.deepEqual(d.lastBlocker,{...at(c.states,probes-1,q),
     cycleLockPresent:at(c.locks,locks-1,false)},c.name);
   }else assert.equal(error.idleObservation,undefined,c.name);
   return true;
  },c.name);
  else await promise;
  assert.equal(enable,c.enable??0,c.name);
  assert.equal(waits,c.waits??0,c.name);
  assert.equal(journals,c.enable&&!c.enableError?1:0,c.name);
  if(c.probes!==undefined)assert.equal(probes,c.probes,c.name);
  if(c.name==='normal')assert.deepEqual(steps,['probe','pair','probe']);
  assert.ok(waits<=2&&enable<=1,c.name);
 }
});
