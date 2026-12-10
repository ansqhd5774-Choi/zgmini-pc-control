import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {verifyRegisteredPublicAController as verify} from '../tools/public-controller-tree-readonly.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex'),blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
function fixture(){const source='a'.repeat(40),before='b'.repeat(40),main='c'.repeat(40),rootSha='d'.repeat(40),ctlSha='e'.repeat(40),cfgSha='f'.repeat(40);const names=['controller/common.mjs','controller/engine.mjs','controller/entry.mjs','controller/upload.mjs','config/operations.json'];const local=Object.fromEntries(names.map(p=>[p,Buffer.from('fixed '+p+'\n')]));const host={schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:source,controllerFiles:Object.fromEntries(names.map(p=>[p,hash(local[p])]))};const allowFiles=names.slice(0,1).map(p=>({path:p,sha256:host.controllerFiles[p]}));const spec={schema:'ZGMINI_PC_UPDATE_V1',installedSha:before,targetSha:source,purpose:'pc-controller-maintenance',controllerOnlyInstall:true,approval:{grade:'B',scope:'PC_CONTROL_CONTROLLER_UPDATE',ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/commit/'+main},allowFiles,checks:{status:'PASS',targetSha:source,manifestSha256:hash(Buffer.from(JSON.stringify(allowFiles)))},backup:{strategy:'VERSIONED_SNAPSHOT',rollback:{kind:'RESTORE_INSTALLED_SHA',sha:before}},selectiveSource:{schema:'ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1',mainSha:main,branch:'codex/test',customPaths:[names[0]]}};const pin={schema:'ZGMINI_CONTROLLER_SELECTIVE_PIN_V1',installedSha:before,targetSha:source,sourceMainSha:main,targetBranch:'codex/test',approvalRef:spec.approval.ref,allowFiles,customPaths:[names[0]]};const controller={sha:ctlSha,truncated:false,tree:names.filter(p=>p.startsWith('controller/')).map(p=>({path:p.slice(11),type:'blob',mode:'100644',sha:blob(local[p])}))};const config={sha:cfgSha,truncated:false,tree:[{path:'operations.json',type:'blob',mode:'100644',sha:blob(local['config/operations.json'])}]};const root={sha:rootSha,truncated:false,tree:[{path:'controller',type:'tree',sha:ctlSha},{path:'config',type:'tree',sha:cfgSha}]};const commit={sha:source,tree:{sha:rootSha}},ancestry={status:'ahead',base_commit:{sha:main},merge_base_commit:{sha:main},behind_by:0};let reads=0;const routes=[];const contents=(p,v)=>{const bytes=Buffer.from(JSON.stringify(v));return{type:'file',path:p,encoding:'base64',sha:blob(bytes),content:bytes.toString('base64')};};const readJson=async p=>{routes.push(p);if(p.startsWith('contents/approvals/controller-updates/'))return contents('approvals/controller-updates/'+source+'.json',spec);if(p.startsWith('contents/approvals/controller-selective-targets/'))return contents('approvals/controller-selective-targets/'+source+'.json',pin);if(p.startsWith('compare/'))return ancestry;if(p==='git/commits/'+source)return commit;if(p==='git/trees/'+rootSha)return root;if(p==='git/trees/'+ctlSha)return controller;if(p==='git/trees/'+cfgSha)return config;throw Error('UNEXPECTED_ROUTE');};return{host,spec,pin,commit,root,controller,config,ancestry,local,routes,ports:{host,readJson,readLocal:p=>{reads++;return local[p];}},reads:()=>reads};}
test('registered immutable tree verifies every installed byte without a version-list update or source download',async()=>{const f=fixture(),r=await verify(f.ports);assert.equal(r.status,'PASS');assert.equal(r.fileCount,5);assert.equal(r.operationalWrites,0);assert.equal(r.executionAuthorized,false);assert.equal(f.reads(),5);assert.ok(!f.routes.some(p=>p.startsWith('git/blobs/')));});
for(const [name,change,code]of [
 ['wrong host schema',f=>{f.host.schema='other'},'PUBLIC_TREE_HOST_INVALID'],
 ['caller-selected path',f=>{f.host.controllerFiles['../private']='a'.repeat(64)},'PUBLIC_TREE_HOST_FILES_INVALID'],
 ['unregistered target',f=>{f.spec.targetSha='9'.repeat(40)},'PUBLIC_TREE_SPEC_SCOPE_INVALID'],
 ['foreign reference',f=>{f.spec.approval.ref='https://example.com/pull/1'},'PUBLIC_TREE_SPEC_SCOPE_INVALID'],
 ['wrong effect scope',f=>{f.spec.purpose='writer-install'},'PUBLIC_TREE_SPEC_SCOPE_INVALID'],
 ['changed effect digest',f=>{f.spec.allowFiles[0].sha256='9'.repeat(64)},'PUBLIC_TREE_EFFECT_FILES_INVALID'],
 ['missing successful checks',f=>{f.spec.checks.status='UNKNOWN'},'PUBLIC_TREE_SPEC_CHECKS_INVALID'],
 ['pin drift',f=>{f.pin.installedSha='9'.repeat(40)},'PUBLIC_TREE_SELECTIVE_PIN_INVALID'],
 ['source not on Main',f=>{f.ancestry.behind_by=1},'PUBLIC_TREE_SOURCE_NOT_ON_MAIN'],
 ['foreign commit',f=>{f.commit.sha='9'.repeat(40)},'PUBLIC_TREE_COMMIT_INVALID'],
 ['truncated root',f=>{f.root.truncated=true},'PUBLIC_TREE_ROOT_INVALID'],
 ['missing directory',f=>{f.root.tree.shift()},'PUBLIC_TREE_DIRECTORY_INVALID'],
 ['truncated subtree',f=>{f.controller.truncated=true},'PUBLIC_TREE_TRUNCATED'],
 ['subtree identity drift',f=>{f.controller.sha='9'.repeat(40)},'PUBLIC_TREE_SUBTREE_INVALID'],
 ['Git symlink',f=>{f.controller.tree[0].mode='120000'},'PUBLIC_TREE_FILE_SET_INVALID'],
 ['missing installed file',f=>{delete f.host.controllerFiles['controller/upload.mjs']},'PUBLIC_TREE_HOST_FILES_INVALID'],
 ['remote Blob drift',f=>{f.controller.tree[0].sha='9'.repeat(40)},'PUBLIC_TREE_INSTALLED_BYTES_MISMATCH'],
 ['local byte drift',f=>{f.local['controller/upload.mjs']=Buffer.from('drift')},'PUBLIC_TREE_INSTALLED_BYTES_MISMATCH'],
])test('tree verifier rejects '+name,async()=>{const f=fixture();change(f);await assert.rejects(()=>verify(f.ports),new RegExp(code));});
test('Contents raw bytes must match the authenticated Git blob identity',async()=>{const f=fixture(),get=f.ports.readJson;await assert.rejects(()=>verify({...f.ports,readJson:async p=>{const r=await get(p);return p.startsWith('contents/')?{...r,sha:'9'.repeat(40)}:r;}}),/PUBLIC_TREE_SPEC_BLOB_INVALID/);});
test('Workflow downloads only the immutable verifier blob before using it; legacy fallback fails closed without auth',()=>{const bytes=readFileSync(new URL('../tools/public-controller-tree-readonly.mjs',import.meta.url)),y=readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8');assert.ok(y.includes("git/blobs/"+blob(bytes)));assert.ok(y.includes("!== '"+blob(bytes)+"'")||y.includes("!=='"+blob(bytes)+"'"));assert.match(y,/PUBLIC_TREE_VERIFIER_INVALID/);assert.match(y,/if\(!token\)process\.exit\(2\)/);assert.match(y,/GITHUB_TOKEN: \$\{\{ github\.token \}\}/);assert.match(y,/t\.nlink!==1/);});

test('Main-only selective overlay accepts empty customPaths without additional remote reads',async()=>{
 const f=fixture();f.spec.selectiveSource.customPaths=[];f.pin.customPaths=[];
 const baseline=fixture();await verify(baseline.ports);
 assert.equal((await verify(f.ports)).status,'PASS');
 assert.deepEqual(f.routes,baseline.routes);
 assert.equal(f.reads(),baseline.reads());
});
test('mixed selective overlay accepts a strict customPaths subset',async()=>{
 const f=fixture();f.spec.allowFiles.push({path:'controller/engine.mjs',sha256:f.host.controllerFiles['controller/engine.mjs']});
 f.spec.checks.manifestSha256=hash(Buffer.from(JSON.stringify(f.spec.allowFiles)));
 assert.equal((await verify(f.ports)).status,'PASS');
});
for(const custom of [['controller/upload.mjs'],['controller/common.mjs','controller/common.mjs'],['../private']]){
 test('selective custom path outside contract or duplicate is rejected: '+custom.join(','),async()=>{
  const f=fixture();f.spec.selectiveSource.customPaths=custom;f.pin.customPaths=custom;
  await assert.rejects(()=>verify(f.ports),/PUBLIC_TREE_SELECTIVE_SOURCE_INVALID/);
 });
}

test('registered heavy readonly Controller verifies identical full tree contract',async()=>{
 const f=fixture();f.spec.purpose='pc-controller-heavy-readonly';f.spec.approval.scope='PC_CONTROL_HEAVY_READONLY_UPDATE';
 const baseline=fixture();await verify(baseline.ports);
 const result=await verify(f.ports);assert.equal(result.status,'PASS');assert.equal(result.executionAuthorized,false);
 assert.deepEqual(f.routes,baseline.routes);assert.equal(f.reads(),baseline.reads());
});
for(const [purpose,scope] of [
 ['pc-controller-heavy-readonly','PC_CONTROL_CONTROLLER_UPDATE'],
 ['pc-controller-maintenance','PC_CONTROL_HEAVY_READONLY_UPDATE'],
 ['pc-controller-moderate-readonly','PC_CONTROL_MODERATE_READONLY_UPDATE'],
 ['writer-install','PC_CONTROL_HEAVY_READONLY_UPDATE']
])test('tree verifier rejects mismatched or unsupported approval '+purpose+' '+scope,async()=>{
 const f=fixture();f.spec.purpose=purpose;f.spec.approval.scope=scope;
 await assert.rejects(()=>verify(f.ports),/PUBLIC_TREE_SPEC_SCOPE_INVALID/);
 assert.equal(f.reads(),0);
});
