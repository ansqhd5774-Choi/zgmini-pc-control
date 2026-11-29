import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {inspectPolicyCas} from '../controller/policy-cas-readonly.mjs';

test('Windows real filesystem CAS identity and link checks',{skip:process.platform!=='win32'},()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'cas-test-'));
 const dir=path.join(root,'ZGmini','automation','pc-maintenance');
 const file=path.join(dir,'MAINTENANCE_INSTALL.json');
 const manifest={schema:'ZGMINI_PC_MAINTENANCE_INSTALL_V1',sourceSha:'b'.repeat(40),startupSha256:'c'.repeat(64),files:Object.fromEntries(Array.from({length:7},(_,i)=>['file'+i,'d'.repeat(64)])),ciControllerBPolicy:{schema:'ZGMINI_CI_CONTROLLER_B_INSTALLED_POLICY_V1',enabled:true,workflowId:123,workflowBlobSha:'a'.repeat(40),workflowPath:'.github/workflows/ci-approval-controller-b.yml'}};
 const translate=p=>path.join(root,p.slice(3));
 const adapter={...fs,lstatSync:p=>fs.lstatSync(translate(p)),openSync:(p,...args)=>fs.openSync(translate(p),...args)};
 try{
  fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(file,JSON.stringify(manifest));
  assert.equal(inspectPolicyCas(adapter).status,'PASS');
  const alias=path.join(root,'hardlink.json');fs.linkSync(file,alias);
  assert.equal(inspectPolicyCas(adapter).status,'STATE_UNKNOWN');fs.unlinkSync(alias);
  const moved=dir+'-moved';fs.renameSync(dir,moved);fs.symlinkSync(moved,dir,'junction');
  assert.equal(inspectPolicyCas(adapter).status,'STATE_UNKNOWN');fs.unlinkSync(dir);fs.renameSync(moved,dir);
  assert.equal(inspectPolicyCas(adapter).status,'PASS');
  const changed={...adapter,readFileSync(fd){const bytes=fs.readFileSync(fd);fs.appendFileSync(file,' ');return bytes;}};
  assert.equal(inspectPolicyCas(changed).status,'STATE_UNKNOWN');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
