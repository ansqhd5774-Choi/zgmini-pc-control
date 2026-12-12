// Isolated verification of the actual R17 paired source, never import or execute
// operational entrypoints. The injected VM exercises the exact embedded block.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
const launcher=fs.readFileSync(path.join(dir,'core-release-launcher.mjs'),'utf8');
const archive=fs.readFileSync(path.join(dir,'archive-run.mjs'),'utf8');
function block(s){
 const start=s.indexOf('const archiveHandoff6876=(()=>{');
 const end=s.indexOf('\n})();',start);
 assert.ok(start>=0&&end>start);
 return s.slice(start,end+6);
}
const shared=block(launcher);
test('paired implementations identical',()=>assert.equal(shared,block(archive)));
test('launcher preserves original outcome recording order',()=>{
 assert.ok(launcher.includes('authority.recordLaunchOutcome(claim,outcome);\n archiveHandoff6876.produce(claim,outcome,lane);\n return outcome;'));
});
test('archive skip precedes approvedCheck and database open',()=>{
 const body=archive.slice(archive.indexOf('export async function run('));
 assert.ok(body.indexOf('archiveHandoff6876.consume()')>0);
 assert.ok(body.indexOf('archiveHandoff6876.consume()')<body.indexOf('const cfg=approvedCheck()'));
 assert.ok(body.indexOf('const cfg=approvedCheck()')<body.indexOf('new DatabaseSync'));
 assert.ok(body.includes("!dryRun&&publishRemote&&process.argv.slice(2).join(' ')==='--quiet'"));
});
const withFixture=fn=>{
 const root=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'archive-r18-'));
 try{
  // Only test instrumentation: redirect all fixed storage into isolated temp,
  // replace platform/process identity and WMI/ACL with fixture values.
  const source=shared.replace("const ROOT='E:/ZGmini/data/pc-writer/archive-invocation-6876';","const ROOT=fixture.root;").replace("const HOME6876='E:/ZGmini/data/pc-writer';","const HOME6876=fixture.root;");
  const fixture={root,role:'producer',acl:true,schedulePid:99};
  const w='C:/Windows/System32/wscript.exe',n='E:/ZGmini/runtime/node.exe',h='E:/ZGmini/data/pc-writer/';
  const inner=h+'cutover-evidence/inflation-r37-2026-10-20T19-39-19-549Z/run-local-core.vbs';
  const row=(ProcessId,ParentProcessId,ms,ExecutablePath,args)=>({ProcessId,ParentProcessId,created:new Date(ms).toISOString(),ExecutablePath,CommandLine:args.map(x=>'"'+x+'"').join(' ')});
  const outer=row(101,99,1000,w,[w,h+'archive-sidecar-r7/run-original-then-archive.vbs']);
  const prod=[outer,row(102,101,1100,w,[w,inner]),row(103,102,1200,w,[w,'//B','//Nologo',inner+'.r38-865e799b8991.vbs']),row(104,103,1300,n,[n,h+'core-release-entry.mjs','--publish'])];
  const cons=[outer,row(105,101,1600,n,[n,h+'archive-sidecar-r7/archive-run.mjs','--quiet'])];
  const process={platform:'win32',get pid(){return fixture.role==='producer'?104:105}};
  const execFileSync=(_exe,args)=>args.at(-1).includes('Win32_Service')?JSON.stringify({rows:fixture.role==='producer'?prod:cons,schedulePid:fixture.schedulePid}):fixture.acl?'PASS':'FAIL';
  const api=vm.runInNewContext(source+'\narchiveHandoff6876',{fs,path,Buffer,process,execFileSync,fixture});
  const claim={source:'a'.repeat(40),runId:'12345678-1234-4123-8123-123456789abc'};
  const success={state:'CHILD_EXIT_OBSERVED',exitCode:0};
  const receipt=()=>fs.writeFileSync(path.join(root,'local-core-release-last-run.json'),JSON.stringify({source:claim.source,runId:claim.runId,status:success.state,exitCode:0,at:new Date(1500).toISOString()}));
  const consume=()=>{fixture.role='consumer';return api.consume()};
  fn({api,fixture,claim,success,receipt,consume});
 }finally{fs.rmSync(root,{recursive:true,force:true})}
};
test('paired handoff success and replay rejection',()=>withFixture(f=>{f.receipt();f.api.produce(f.claim,f.success,'core');assert.equal(f.consume(),true);assert.equal(f.consume(),false)}));
test('nonzero core exit produces no skip',()=>withFixture(f=>{f.receipt();f.api.produce(f.claim,{...f.success,exitCode:2},'core');assert.equal(f.consume(),false)}));
test('non-core lane produces no skip',()=>withFixture(f=>{f.receipt();f.api.produce(f.claim,f.success,'korea');assert.equal(f.consume(),false)}));
test('missing fixed receipt denies skip',()=>withFixture(f=>{f.api.produce(f.claim,f.success,'core');assert.equal(f.consume(),false)}));
test('unapproved directory denies skip',()=>withFixture(f=>{f.receipt();f.fixture.acl=false;f.api.produce(f.claim,f.success,'core');assert.equal(f.consume(),false)}));
test('wrong schedule service parent denies skip',()=>withFixture(f=>{f.receipt();f.fixture.schedulePid=98;f.api.produce(f.claim,f.success,'core');assert.equal(f.consume(),false)}));
test('different receipt run denies skip',()=>withFixture(f=>{f.receipt();f.api.produce({...f.claim,runId:'22345678-1234-4123-8123-123456789abc'},f.success,'core');assert.equal(f.consume(),false)}));
