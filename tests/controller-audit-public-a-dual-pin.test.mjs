import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const workflow=fs.readFileSync(path.join(root,'.github/workflows/pc-job.yml'),'utf8');
const old='555f95708984580cd7d5a0fd05a80b718e867710';
const next='cde1dd372210e4658ae348cb9e2577967cb11634';
const lineage='d3764580fdb08ecddd5f9b1064051eec30f90492';
const sourceBaseline='0e23591e01037a0a6a5e3806c2589ada1b5e717a';
const byteCache=new Map();
const gitBytes=(sha,p)=>{const key=sha+':'+p;if(!byteCache.has(key))byteCache.set(key,execFileSync('git',['show',key],{cwd:root,windowsHide:true,timeout:10000,maxBuffer:2e6}));return byteCache.get(key);};
const sha256=b=>createHash('sha256').update(b).digest('hex');
const pin={
 'controller/common.mjs':'9e940a92c0f3ac332ba4d8a5d52b4bac0d647340bdb30863e2628b5b70d27083',
 'controller/entry.mjs':'1874aa1b0b9c6ce109a15737a608a711b81aecb7e3bdcc475032be8b54c1dca7',
 'controller/preimage-manifest-stager.mjs':'806950791803cfc9a1fb387dfdbc4b74757304c48df20e90a2d9b76d52c8cf10',
 'controller/upload.mjs':'a0a6065c7f2fd8f816e6b0a9efd9e7aba14e990bd0336aadc6b0be74baaefe8e'
};
const nextPin={
 'controller/operations.mjs':'0507663515206b97bb2cad72a2b3fb19032d5ab0f3c2bdd1305eaa6d225d5375',
 'config/operations.json':'177cb15b40ca34fc415a091bf93f8f6ac6d607ce4d6f7f429a77d73c8abdcccf'
};
const lineagePin={'controller/operations.mjs':'6c0441108c244d1d5dd58e7793b785a371169a9d96b69e606200d905e8f59966',
 'config/operations.json':nextPin['config/operations.json']};
const line=workflow.split(/\r?\n/).find(s=>s.includes('const f=require(\'node:fs\')'));
assert.ok(line,'exact installed controller guard should exist');
const raw=line.slice(line.indexOf(' -e "')+5);
assert.ok(raw.endsWith('"'));
const script=raw.slice(0,-1);
const start="if(h.controllerSourceSha!=='"+old+"')process.exit(2);";
const replacement="const next='"+next+"',lineage='"+lineage+"';if(h.controllerSourceSha!==next&&h.controllerSourceSha!==lineage){if(h.controllerSourceSha!=='"+old+"')process.exit(2);}if(h.controllerSourceSha===next||h.controllerSourceSha===lineage){p['controller/operations.mjs']=h.controllerSourceSha===lineage?'"+lineagePin['controller/operations.mjs']+"':'"+nextPin['controller/operations.mjs']+"';p['config/operations.json']='"+nextPin['config/operations.json']+"';}";

const s6='66b8a66c6112441576917e0ac9fbe4d39cbd5eea';
const s6fix='ee8d8ea8fc7f29a64fb3636f4280e5c6ba51a5c9';
const s6fix2='15c109dcc2e64a9d2d443f50efc7fe4ce06ff807';
const p0='0323d47515b6be1687f3b93084461bd095554320';
const p0Pin={"controller/engine.mjs":"290dfdb8d3cf67825084b4c31025ce102bf74bb303dbedc7e47086759f5cdf57","controller/operations.mjs":"5c0027a15ac70daa51a16432929d38965a36d73cbbdd29c0b45bfc2a6698f9a7","config/operations.json":"95873e17a8e0d44be78b7353f99c99288500a2566cf7b1708ff51c463abaf32c","controller/s6-journal-readonly.mjs":"79a0480ac66454829bd7cfe6fb93d2a3fd3c57371c1ea2537f58e92624af4a52"};
const p0Block="if(h.controllerSourceSha===p0){p['controller/engine.mjs']='290dfdb8d3cf67825084b4c31025ce102bf74bb303dbedc7e47086759f5cdf57';p['controller/operations.mjs']='5c0027a15ac70daa51a16432929d38965a36d73cbbdd29c0b45bfc2a6698f9a7';p['config/operations.json']='95873e17a8e0d44be78b7353f99c99288500a2566cf7b1708ff51c463abaf32c';p['controller/s6-journal-readonly.mjs']='79a0480ac66454829bd7cfe6fb93d2a3fd3c57371c1ea2537f58e92624af4a52';}";
const independent='d3cdc35afaf0d741b51ff29e7890b2a2372372a6';
const independentPin={"controller/common.mjs":"aecb1466c244fb76fa4b591561afa2331b499ec81735391d1c040bf077c53585","controller/engine.mjs":"237a18f032d31966cd48496680c53904ce9926539d8ea1db0a28727cb0df05fd"};
const independentBlock="if(h.controllerSourceSha===independent){p['controller/common.mjs']='aecb1466c244fb76fa4b591561afa2331b499ec81735391d1c040bf077c53585';p['controller/engine.mjs']='237a18f032d31966cd48496680c53904ce9926539d8ea1db0a28727cb0df05fd';p['controller/operations.mjs']='5c0027a15ac70daa51a16432929d38965a36d73cbbdd29c0b45bfc2a6698f9a7';p['config/operations.json']='95873e17a8e0d44be78b7353f99c99288500a2566cf7b1708ff51c463abaf32c';p['controller/s6-journal-readonly.mjs']='79a0480ac66454829bd7cfe6fb93d2a3fd3c57371c1ea2537f58e92624af4a52';}";
const alpacaRetired='92ad4824d84462a07de161301ec118b0ba9bd5ce';
const alpacaPin={...p0Pin,...independentPin,'controller/operations.mjs':'223442060838441c21d12396a6b079e4546ec33f558560f1c3fd0fab314ec246'};
const alpacaBlock=independentBlock.replace('===independent){','===independent||h.controllerSourceSha===alpacaRetired){').replace("p['controller/operations.mjs']='"+p0Pin['controller/operations.mjs']+"'","p['controller/operations.mjs']=h.controllerSourceSha===alpacaRetired?'"+alpacaPin['controller/operations.mjs']+"':'"+p0Pin['controller/operations.mjs']+"'");
const wp06='86c4d6a71a10aa719e1c5caac6d0ccef776cfd8d';
const wp06Pin={...alpacaPin,
 'controller/operations.mjs':'9134b68be850daa371bb8815d85d2c36d3e18e8f36d26462752d47fb722f9031',
 'config/operations.json':'9112cd3010039f6383a33f933d72be6c3e395ee157a047e326f2d1850bc61af9',
 'controller/process-inventory-readonly.mjs':'5d522577a63fd57cfebe0c336e732a6c1ab0cd8ae67d19a2c6dde96883473301'};
const preWp06Workflow=workflow
 .replace(",wp06='"+wp06+"'",'')
 .replace('&&h.controllerSourceSha!==wp06','')
 .replace('||h.controllerSourceSha===wp06','')
 .replace("h.controllerSourceSha===wp06?'"+wp06Pin['controller/operations.mjs']+"':",'')
 .replace("p['config/operations.json']=h.controllerSourceSha===wp06?'"+wp06Pin['config/operations.json']+"':'"+p0Pin['config/operations.json']+"';",
  "p['config/operations.json']='"+p0Pin['config/operations.json']+"';")
 .replace("if(h.controllerSourceSha===wp06)p['controller/process-inventory-readonly.mjs']='"+wp06Pin['controller/process-inventory-readonly.mjs']+"';",'');
const preAlpacaWorkflow=preWp06Workflow.replace(",alpacaRetired='"+alpacaRetired+"'",'').replace('&&h.controllerSourceSha!==alpacaRetired','').replace(alpacaBlock,independentBlock);
const preP0Workflow=preAlpacaWorkflow.replace(",independent='"+independent+"'",'').replace('&&h.controllerSourceSha!==independent','').replace(independentBlock,'').replace(",p0='"+p0+"'",'').replace('&&h.controllerSourceSha!==p0','').replace(p0Block,'');
const s6fixHash='79a0480ac66454829bd7cfe6fb93d2a3fd3c57371c1ea2537f58e92624af4a52';
const s6Pin={
 'controller/operations.mjs':'d8d26f2ff7e0740676a2be3d25a35bd3799ab8d08b4f82d4d7426b9a89942631',
 'config/operations.json':'95873e17a8e0d44be78b7353f99c99288500a2566cf7b1708ff51c463abaf32c',
 'controller/s6-journal-readonly.mjs':'0801332a91641be02ca62f9237e9b8fc01b052651ac99caa07044b305351b46d'
};
const priorS6Guard="if(h.controllerSourceSha!==next&&h.controllerSourceSha!==lineage){if(h.controllerSourceSha!=='555f95708984580cd7d5a0fd05a80b718e867710')process.exit(2);}";
const newS6Guard="const s6='66b8a66c6112441576917e0ac9fbe4d39cbd5eea';if(h.controllerSourceSha!==s6&&h.controllerSourceSha!==next&&h.controllerSourceSha!==lineage){if(h.controllerSourceSha!=='555f95708984580cd7d5a0fd05a80b718e867710')process.exit(2);}";
const newS6Pins="if(h.controllerSourceSha===s6){p['controller/operations.mjs']='d8d26f2ff7e0740676a2be3d25a35bd3799ab8d08b4f82d4d7426b9a89942631';p['config/operations.json']='95873e17a8e0d44be78b7353f99c99288500a2566cf7b1708ff51c463abaf32c';p['controller/s6-journal-readonly.mjs']='0801332a91641be02ca62f9237e9b8fc01b052651ac99caa07044b305351b46d';}";

test('Public A audit transition changes only exact version-pinned guard, never issue admission or other effects',()=>{
 const baseline=gitBytes(sourceBaseline,'.github/workflows/pc-job.yml').toString('utf8');
 const gate=text=>text.split(/\r?\n/).find(line=>line.includes("const f=require('node:fs')"));
 const withoutRegisteredFallback=text=>{let t=text.replace('let pending=false;const next=','const next=');const start=t.indexOf("if(h.controllerSourceSha!=='555f95708984580cd7d5a0fd05a80b718e867710'){"),end=t.indexOf('if(!pending){',start);if(start>=0&&end>start)t=t.slice(0,start)+"if(h.controllerSourceSha!=='555f95708984580cd7d5a0fd05a80b718e867710')process.exit(2);}"+t.slice(end+'if(!pending){'.length);return t.replace('}}}catch{process.exitCode=2}','}}catch{process.exitCode=2}');};
 assert.equal(gate(withoutRegisteredFallback(preP0Workflow)),gate(baseline),'all historical pin checks remain unchanged after isolating the new registered-tree branch');
 assert.match(workflow,/github\.event\.repository\.private == false/);
 assert.match(workflow,/github\.actor_id == 327938088/);
 assert.match(workflow,/github\.run_attempt == 1/);
 assert.equal((workflow.match(/steps\.installed_controller\.outcome == 'success'/g)||[]).length,3);
});

function guard({installed=old,drift=null,manifestDrift=null,alias=null}={}){
 const fixed=[s6fix,s6fix2].includes(installed);
 const source=installed===wp06?wp06:installed===alpacaRetired?alpacaRetired:installed===independent?independent:installed===p0?p0:fixed?installed:installed===s6?s6:installed===next||installed===lineage?next:old;
 const expected={...pin,...(installed===wp06?wp06Pin:installed===alpacaRetired?alpacaPin:installed===independent?{...p0Pin,...independentPin}:installed===p0?p0Pin:installed===next?nextPin:installed===lineage?lineagePin:installed===s6?s6Pin:fixed?{...s6Pin,'controller/s6-journal-readonly.mjs':s6fixHash}:{})};
 const data=new Map();
 const rootPath='E:/ZGmini/automation/pc-control';
 for(const p of Object.keys(expected)){
  let bytes=gitBytes(source,p);
  if(installed===lineage&&p==='controller/operations.mjs'){
   const before='report.actualExecutionSha===host?.controllerSourceSha';
   const after="report.actualExecutionSha==='555f95708984580cd7d5a0fd05a80b718e867710'";
   const text=bytes.toString('utf8');
   assert.equal(text.split(before).length-1,1);
   bytes=Buffer.from(text.replace(before,after));
  }
  assert.equal(sha256(bytes),expected[p],p);
  data.set(rootPath+'/'+p,bytes);
 }
 const host={controllerSourceSha:installed,controllerFiles:{...expected}};
 if(manifestDrift)host.controllerFiles[manifestDrift]='b'.repeat(64);
 data.set(rootPath+'/host.json',Buffer.from(JSON.stringify(host)));
 if(drift){const p=rootPath+'/'+drift;data.set(p,Buffer.from('tampered'));}
 const filesystem={
  lstatSync(p){
   if(!data.has(p))throw Error('ENOENT');
   return {isFile:()=>true,isSymbolicLink:()=>p===rootPath+'/'+alias};
  },
  readFileSync(p){if(!data.has(p))throw Error('ENOENT');return data.get(p);}
 };
 const proc={exitCode:0,exit(n){this.exitCode=n;throw Error('STOP')}};
 const crypto={createHash};
 vm.runInNewContext(script,{require(n){if(n==='node:fs')return filesystem;
  if(n==='node:crypto')return crypto;throw Error('MODULE_NOT_ALLOWED');},process:proc},
 {timeout:10000});
 return proc.exitCode;
}
test('Public A guard preserves old pin and accepts only exact new installed B target',()=>{
 assert.equal(guard({installed:old}),0);
 assert.equal(guard({installed:next}),0);
 assert.equal(guard({installed:lineage}),0);
 assert.equal(guard({installed:'a'.repeat(40)}),2);
 for(const key of Object.keys(pin))assert.equal(guard({installed:old,drift:key}),2,key);
 for(const key of Object.keys({...pin,...nextPin})){
  assert.equal(guard({installed:next,drift:key}),2,key);
  assert.equal(guard({installed:next,manifestDrift:key}),2,key);
  assert.equal(guard({installed:next,alias:key}),2,key);
 }
 for(const key of Object.keys({...pin,...lineagePin})){
  assert.equal(guard({installed:lineage,drift:key}),2,key);
  assert.equal(guard({installed:lineage,manifestDrift:key}),2,key);
  assert.equal(guard({installed:lineage,alias:key}),2,key);
 }
});

test('S6 successor guard preserves all old pins and requires exact three additional installed bytes',()=>{
 assert.equal(guard({installed:s6}),0);
 for(const key of Object.keys({...pin,...s6Pin})){
  assert.equal(guard({installed:s6,drift:key}),2,key);
  assert.equal(guard({installed:s6,manifestDrift:key}),2,key);
  assert.equal(guard({installed:s6,alias:key}),2,key);
 }
});

test('S6 nullish successors require exact new files and preserve all prior guards',()=>{
 for(const installed of [s6fix,s6fix2]){
 assert.equal(guard({installed}),0);
 for(const key of Object.keys({...pin,...s6Pin})){
  assert.equal(guard({installed,drift:key}),2,key);
  assert.equal(guard({installed,manifestDrift:key}),2,key);
  assert.equal(guard({installed,alias:key}),2,key);
 }
 }
});

 test('approved P0 overlay requires exact engine, operations, policy and S6 bytes',()=>{
 assert.equal(guard({installed:p0}),0);
 for(const key of Object.keys({...pin,...p0Pin})){
  assert.equal(guard({installed:p0,drift:key}),2,key);
  assert.equal(guard({installed:p0,manifestDrift:key}),2,key);
  assert.equal(guard({installed:p0,alias:key}),2,key);
 }
});


test('independent Engine overlay preserves prior pins and requires exact common/engine bytes',()=>{
 assert.equal(guard({installed:independent}),0);
 for(const key of Object.keys({...pin,...p0Pin,...independentPin})){
  assert.equal(guard({installed:independent,drift:key}),2,key);
  assert.equal(guard({installed:independent,manifestDrift:key}),2,key);
  assert.equal(guard({installed:independent,alias:key}),2,key);
 }
});

test('Alpaca retirement successor accepts exact target and preserves all file integrity checks',()=>{
 assert.equal(guard({installed:alpacaRetired}),0);
 for(const key of Object.keys({...pin,...alpacaPin})){
  assert.equal(guard({installed:alpacaRetired,drift:key}),2,key);
  assert.equal(guard({installed:alpacaRetired,manifestDrift:key}),2,key);
  assert.equal(guard({installed:alpacaRetired,alias:key}),2,key);
 }
});

test('WP06 installed selective Controller pins admit only exact 3-file new target',()=>{
 assert.equal(guard({installed:wp06}),0);
 assert.equal(guard({installed:independent}),0);
 assert.equal(guard({installed:alpacaRetired}),0);
 for(const key of Object.keys(wp06Pin)){
  assert.equal(guard({installed:wp06,drift:key}),2,'drift: '+key);
  assert.equal(guard({installed:wp06,manifestDrift:key}),2,'manifest: '+key);
  assert.equal(guard({installed:wp06,alias:key}),2,'symlink: '+key);
 }
 assert.equal(guard({installed:'f'.repeat(40)}),2);
 const manifest=JSON.parse(fs.readFileSync(path.join(root,
  'approvals/controller-updates/'+wp06+'.json'),'utf8'));
 assert.deepEqual(Object.fromEntries(manifest.allowFiles.map(f=>[f.path,f.sha256])),
  Object.fromEntries(manifest.allowFiles.map(f=>[f.path,wp06Pin[f.path]])));
 assert.equal(manifest.targetSha,wp06);
 assert.equal(manifest.postOperation,'core-status');
});
