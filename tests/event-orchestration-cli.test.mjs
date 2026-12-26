import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawnSync} from 'node:child_process';import {pathToFileURL} from 'node:url';
import {INDEPENDENT_WRITER_REQUEST_SCHEMA} from '../writer-b/contract.mjs';
test('actual maintenance CLI completes its module cycle and reports structured validation failure',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'8656-cli-entry-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const repo='ansqhd5774-Choi/zgmini-pc-control',identity={id:327938088,login:'ansqhd5774-Choi'},effect='a'.repeat(64);
 const issue={number:8658,user:identity,state:'closed',title:'pc-writer-source-install',labels:['pc-maintenance','pc-independent','pc-writer-b-install'].map(name=>({name})),body:JSON.stringify({schema:INDEPENDENT_WRITER_REQUEST_SCHEMA,requestId:'86560000-8656-4e7c-9a51-202612250001',chatId:'86560000-8656-4e7c-9a51-202612250002',operation:'pc-writer-source-install',controlRepository:repo,preimageIssueNumber:8657,effectSha256:effect})};
 const routes={user:identity,['repos/'+repo]:{id:1442936296,full_name:repo,owner:identity,private:false},['repos/'+repo+'/issues/8658']:issue};
 const preload=path.join(root,'ports.mjs');fs.writeFileSync(preload,`import cp from 'node:child_process';import {syncBuiltinESMExports} from 'node:module';const routes=${JSON.stringify(routes)};cp.execFileSync=(file,args)=>{if(file!=='gh'||!Object.hasOwn(routes,args[1]))throw Error('UNEXPECTED_EXTERNAL_CALL');return JSON.stringify(routes[args[1]]);};syncBuiltinESMExports();`);
 const file=path.join(root,'evidence.json');fs.writeFileSync(file,JSON.stringify({writerIssueNumber:8658,expected:{},location:{commitSha:'b'.repeat(40)},approvedEffectSha256:effect,effectBase64:''}));
 const r=spawnSync(process.execPath,['--import',pathToFileURL(preload).href,'tools/maintenance-request.mjs','verify-operation','--evidence-file',file],{encoding:'utf8',timeout:15000,windowsHide:true});
 assert.equal(r.error,undefined);assert.doesNotMatch(r.stderr,/unsettled top-level await/);
 const result=JSON.parse(r.stdout);assert.equal(result.status,'AUTOMATION_BLOCKED');assert.equal(result.code,'INSTALLATION_RECEIPT_LOCATION_INVALID');assert.equal(r.status,1);
});
