import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectApprovedMaintenanceAcl,MAINTENANCE_ACL_EXPECTED_RULES,APPROVED_MAINTENANCE_ACL_BASELINE} from '../tools/maintenance-acl-policy.mjs';

const SID='S-1-5-21-1827498423-240436441-3347350340-1001';
const temp=()=>fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'maintenance-acl-policy-'));
function walk(root){
 const rows=[],stack=[root];
 while(stack.length){
  const current=stack.pop(),stat=fs.lstatSync(current);
  rows.push({path:path.resolve(current),directory:stat.isDirectory()});
  if(stat.isDirectory())for(const name of fs.readdirSync(current))stack.push(path.join(current,name));
 }
 return rows;
}
function fixture(fn){
 const root=temp();
 try{
  for(const name of ['tools','receivers','leases','backups'])fs.mkdirSync(path.join(root,name),{recursive:true});
  for(const name of ['MAINTENANCE_INSTALL.json','tools/maintenance-agent.mjs','tools/maintenance-ancestry.vbs',
   'tools/maintenance-apply.mjs','tools/maintenance-contract.mjs','tools/maintenance-lock.mjs',
   'tools/source-bundle-register.mjs','tools/update.mjs'])
   fs.writeFileSync(path.join(root,name),'fixture');
  const startup=path.join(root,'profile','AppData','Microsoft','Windows','Start Menu','Programs','Startup','ZGMINI_PC_MAINTENANCE.vbs');
  fs.mkdirSync(path.dirname(startup),{recursive:true});fs.writeFileSync(startup,'startup');
  const boundary=path.resolve(root,'..','..');
  const dirs=[];let current=path.dirname(startup);
  for(let i=0;i<6;i++){dirs.unshift(current);current=path.dirname(current);}
  fn({root,startup,boundary,dirs});
 }finally{fs.rmSync(root,{recursive:true,force:true});}
}
function render(pathValue,aces){
 return pathValue+' '+aces[0]+'\r\n'
  +aces.slice(1).map(ace=>' '.repeat(pathValue.length+1)+ace+'\r\n').join('');
}
function fakeSpawn({root,startup,boundary,dirs,mutateTree,mutateBoundary,mutateStartup,missingObject,wrongSid,wrongOwner,ambiguousWhoami,sidCollision,driftTreeDacl,ownerDrift}){
 let treeReads=0,ownerReads=0;
 return (exe,args,options)=>{
  assert.equal(options.encoding,'utf8');
  assert.equal(options.windowsHide,true);
  if(exe.endsWith('whoami.exe')){
   const sid=wrongSid?'S-1-5-21-1-2-3-4':sidCollision?SID+'-999':SID;
   const rows='PC\\c06 '+sid+'\r\n';
   return 'USER NAME SID\r\n'+rows+(ambiguousWhoami?rows:'');
  }
  if(exe.endsWith('cscript.exe')){
   const target=args[2];
   assert.ok(fs.existsSync(target),target);
   ownerReads++;
   const wrong=(wrongOwner&&path.resolve(target)===path.resolve(root))
    ||(ownerDrift&&ownerReads>10);
   return 'OWNER_SID='+(wrong?'S-1-5-18':SID)+'\r\n';
  }
  assert.ok(exe.endsWith('icacls.exe'));
  const target=args[0];
  if(args.includes('/T')){
   treeReads++;
   const rows=walk(root);
   let output='';
   for(const item of rows){
    if(missingObject&&item.path===missingObject)continue;
    const aces=item.directory?MAINTENANCE_ACL_EXPECTED_RULES.maintenanceDirectory.aces:
     MAINTENANCE_ACL_EXPECTED_RULES.maintenanceFile.aces;
    let selected=mutateTree?mutateTree(item,aces):aces;
    if(driftTreeDacl&&treeReads>1&&item.path===path.resolve(root,'tools','maintenance-agent.mjs'))
     selected=[selected[0],'PC\\c06:(I)(M)'];
    output+=render(item.path,selected);
   }
   return output;
  }
  if(path.resolve(target)===path.resolve(boundary)){
   const aces=mutateBoundary?mutateBoundary(MAINTENANCE_ACL_EXPECTED_RULES.zgminiBoundary.aces):
    MAINTENANCE_ACL_EXPECTED_RULES.zgminiBoundary.aces;
   return render(path.resolve(target),aces);
  }
  if(path.resolve(target)===path.resolve(startup)){
   const aces=mutateStartup?mutateStartup(MAINTENANCE_ACL_EXPECTED_RULES.startupFile.aces):
    MAINTENANCE_ACL_EXPECTED_RULES.startupFile.aces;
   return render(path.resolve(target),aces);
  }
  const parent=dirs.find(x=>path.resolve(x)===path.resolve(target));
  if(parent){
   return render(path.resolve(target),MAINTENANCE_ACL_EXPECTED_RULES.startupAncestorDirectory.aces);
  }
  throw Error('UNEXPECTED_ACL_TARGET');
 };
}
const inspect=x=>inspectApprovedMaintenanceAcl({
 rootPath:x.root,startupPath:x.startup,platform:'win32',spawn:fakeSpawn(x),io:x.io??fs
});

test('approved ACL baseline is pinned and matches the observed operator identity',()=>{
 assert.equal(APPROVED_MAINTENANCE_ACL_BASELINE.baselineId,'PC-C06-MAINTENANCE-ACL-2026-11-30-V1');
 assert.equal(APPROVED_MAINTENANCE_ACL_BASELINE.approvedBySid,SID);
 assert.match(APPROVED_MAINTENANCE_ACL_BASELINE.policySha256,/^[a-f0-9]{64}$/);
});

test('entire maintenance tree, ZGmini boundary and Startup chain match exact approved DACLs',()=>fixture(x=>{
 const result=inspect(x);
 assert.equal(result.status,'ACL_POLICY_VERIFIED',JSON.stringify(result));
 assert.equal(result.aclVerified,true);
 assert.equal(result.baselineId,APPROVED_MAINTENANCE_ACL_BASELINE.baselineId);
 assert.equal(result.objectsVerified,walk(x.root).length);
 assert.equal(result.aceEntriesVerified,result.objectsVerified*2+2+6*4+4);
 assert.equal(result.startupTargetsVerified,7);
 assert.match(result.fingerprint,/^[a-f0-9]{64}$/);
}));

test('an Everyone ACE anywhere in the maintenance tree blocks verification',()=>fixture(x=>{
 const result=inspect({...x,mutateTree:(item,aces)=>item.directory&&item.path===path.resolve(x.root)
  ?aces.concat('Everyone:(I)(OI)(CI)(F)'):aces});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.aclVerified,false);
}));

test('a changed operator right blocks verification',()=>fixture(x=>{
 const result=inspect({...x,mutateTree:(item,aces)=>item.path===path.resolve(x.root,'tools','maintenance-agent.mjs')
  ?[aces[0],'PC\\c06:(I)(M)']:aces});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'MAINTENANCE_DACL_MISMATCH');
}));

test('an unknown principal ACE fails closed',()=>fixture(x=>{
 const result=inspect({...x,mutateTree:(item,aces)=>item.path===path.resolve(x.root,'tools','maintenance-agent.mjs')
  ?aces.concat('PC\\Unexpected:(I)(F)'):aces});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_UNRECOGNIZED_ACE');
}));

test('Everyone at the ZGmini inheritance boundary blocks verification',()=>fixture(x=>{
 const result=inspect({...x,mutateBoundary:aces=>aces.concat('Everyone:(OI)(CI)(F)')});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_UNRECOGNIZED_ACE');
}));

test('Startup Sandbox full control is rejected; RX is the only approved right',()=>fixture(x=>{
 const result=inspect({...x,mutateStartup:aces=>[
  'PC\\CodexSandboxUsers:(I)(F)',...aces.slice(1)
 ]});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_TARGET_POLICY_MISMATCH');
}));

test('current Windows user SID must equal the approved operator SID',()=>fixture(x=>{
 const result=inspect({...x,wrongSid:true});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'CURRENT_USER_SID_MISMATCH');
}));

test('an unreadable or omitted tree object blocks verification',()=>fixture(x=>{
 const result=inspect({...x,missingObject:path.resolve(x.root,'tools','maintenance-agent.mjs')});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'MAINTENANCE_TREE_OBJECT_SET_MISMATCH');
}));

test('reparse-point objects are rejected before DACL comparison',()=>fixture(x=>{
 const outside=path.join(x.root,'outside');fs.writeFileSync(outside,'x');
 fs.symlinkSync(outside,path.join(x.root,'tools','unexpected-link'));
 const result=inspect(x);
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_TREE_REPARSE_OR_SPECIAL_FILE');
}));
test('maintenance and Startup owners must remain the approved PC c06 account',()=>fixture(x=>{
 const result=inspect({...x,wrongOwner:true});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_OWNER_POLICY_MISMATCH');
 assert.equal(result.aclVerified,false);
}));


test('whoami output must contain exactly one matching account and SID row',()=>fixture(x=>{
 const result=inspect({...x,ambiguousWhoami:true});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'CURRENT_USER_SID_MISMATCH');
 assert.equal(result.aclVerified,false);
}));
test('SID suffix collisions are rejected',()=>fixture(x=>{
 const result=inspect({...x,sidCollision:true});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'CURRENT_USER_SID_MISMATCH');
}));
test('tree DACL changes during the observation window are rejected',()=>fixture(x=>{
 const result=inspect({...x,driftTreeDacl:true});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_TREE_DACL_CHANGED_DURING_OBSERVATION');
}));
test('owner SID drift after the first pass is rejected',()=>fixture(x=>{
 const result=inspect({...x,ownerDrift:true});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_OWNER_POLICY_MISMATCH');
 assert.equal(result.aclVerified,false);
}));
test('tree object identity replacement during the observation window is rejected',()=>fixture(x=>{
 const target=path.resolve(x.root,'tools','maintenance-agent.mjs');
 let reads=0;
 const io=new Proxy(fs,{get(object,key){
  if(key==='lstatSync')return (file,...args)=>{
   const stat=fs.lstatSync(file,...args);
   if(path.resolve(String(file))===target&&++reads>=2){
    const clone=Object.assign(Object.create(Object.getPrototypeOf(stat)),stat);
    clone.ino=stat.ino+1;
    return clone;
   }
   return stat;
  };
  return object[key];
 }});
 const result=inspect({...x,io});
 assert.equal(result.status,'ACL_POLICY_MISMATCH');
 assert.equal(result.reason,'ACL_TREE_CHANGED_DURING_OBSERVATION');
 assert.equal(result.aclVerified,false);
}));
test('failed ACL query never returns verified status',()=>fixture(x=>{
 const result=inspectApprovedMaintenanceAcl({rootPath:x.root,startupPath:x.startup,platform:'win32',
  spawn:()=>{throw Error('access denied');},io:fs});
 assert.equal(result.status,'ACL_QUERY_UNAVAILABLE');
 assert.equal(result.aclVerified,false);
}));

test('non-Windows environment cannot pass ACL verification',()=>{
 const result=inspectApprovedMaintenanceAcl({rootPath:'/tmp',startupPath:'/tmp/startup.vbs',platform:'linux',spawn:()=>''});
 assert.equal(result.status,'ACL_QUERY_UNAVAILABLE');
 assert.equal(result.aclVerified,false);
});
