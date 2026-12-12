// #6876 research only: bind a producer and consumer to one live outer VBS.
 // No file writes, authorization, or production integration.
const OUTER='E:/ZGmini/data/pc-writer/archive-sidecar-r7/run-original-then-archive.vbs';
const INNER='E:/ZGmini/data/pc-writer/cutover-evidence/inflation-r37-2026-10-20T19-39-19-549Z/run-local-core.vbs';
const LEAF=INNER+'.r38-865e799b8991.vbs';
const NODE='E:/ZGmini/runtime/node.exe';
const ENTRY='E:/ZGmini/data/pc-writer/core-release-entry.mjs';
const ARCHIVE='E:/ZGmini/data/pc-writer/archive-sidecar-r7/archive-run.mjs';
const WS='C:/Windows/System32/wscript.exe';
const norm=s=>typeof s==='string'?s.replaceAll('\\','/').toLowerCase():'';
const valid=r=>r&&Number.isSafeInteger(r.pid)&&r.pid>0&&Number.isSafeInteger(r.parentPid)&&Number.isSafeInteger(r.createdMs)&&r.createdMs>0&&Array.isArray(r.argv)&&r.argv.every(s=>typeof s==='string');
const match=(r,exe,args)=>valid(r)&&norm(r.exe)===norm(exe)&&r.argv.length===args.length&&args.every((s,i)=>norm(s)===norm(r.argv[i]));
export function observeOuterIdentity({rows,selfPid,role}={}){
 if(!Array.isArray(rows)||!rows.every(valid)||new Set(rows.map(r=>r.pid)).size!==rows.length)return null;
 const byPid=new Map(rows.map(r=>[r.pid,r]));
 const chain=[],seen=new Set();let r=byPid.get(selfPid);
 const depth=role==='producer'?4:role==='consumer'?2:0;
 if(!depth)return null;
 for(let i=0;i<depth;i++){
  if(!r||seen.has(r.pid))return null;
  if(chain.length&&r.createdMs>chain.at(-1).createdMs)return null;
  chain.push(r);seen.add(r.pid);r=byPid.get(r.parentPid);
 }
 const outer=chain.at(-1);
 if(!match(outer,WS,[WS,OUTER]))return null;
 if(role==='producer'){
  if(!match(chain[0],NODE,[NODE,ENTRY,'--publish'])||
     !match(chain[1],WS,[WS,'//B','//Nologo',LEAF])||
     !match(chain[2],WS,[WS,INNER]))return null;
 }else if(!match(chain[0],NODE,[NODE,ARCHIVE,'--quiet']))return null;
 return {outerPid:outer.pid,outerCreatedMs:outer.createdMs,processPid:chain[0].pid,processCreatedMs:chain[0].createdMs};
}
export function compareInvocation({producer,consumer,runId,sourceSha}={}){
 const integer=x=>Number.isSafeInteger(x)&&x>0;
 const identity=x=>x&&['outerPid','outerCreatedMs','processPid','processCreatedMs'].every(k=>integer(x[k]))&&x.processCreatedMs>=x.outerCreatedMs;
 const eligible=Boolean(identity(producer)&&identity(consumer)&&producer.outerPid===consumer.outerPid&&producer.outerCreatedMs===consumer.outerCreatedMs&&producer.processPid!==consumer.processPid&&producer.processCreatedMs<=consumer.processCreatedMs&&typeof runId==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(runId)&&typeof sourceSha==='string'&&/^[0-9a-f]{40}$/.test(sourceSha));
 return {eligible,executionAuthorized:false,code:eligible?'SAME_OUTER_IDENTITY_CANDIDATE':'INVOCATION_UNVERIFIED'};
}
