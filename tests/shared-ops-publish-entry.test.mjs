import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const workflow=readFileSync(new URL('../.github/workflows/shared-ops-8074.yml',import.meta.url),'utf8');
const entry=new URL('../tools/shared-ops-publish-entry.mjs',import.meta.url).href;
const entrySource=readFileSync(new URL('../tools/shared-ops-publish-entry.mjs',import.meta.url),'utf8');
const repo='ansqhd5774-Choi/zgmini-pc-control';
const env={...process.env,GITHUB_TOKEN:'fixture-only',GITHUB_ACTIONS:'true',GITHUB_REPOSITORY:repo,GITHUB_REPOSITORY_ID:'1442936296',GITHUB_REF:'refs/heads/main',GITHUB_WORKFLOW:'Shared operations snapshot 8074'};
delete env.NODE_OPTIONS;
function run(mode,overrides={}){
 const script="const mode="+JSON.stringify(mode)+";const entry="+JSON.stringify(entry)+";"+fixture;
 return spawnSync(process.execPath,['--input-type=module','-e',script],{env:{...env,...overrides},encoding:'utf8',timeout:15000});
}
const fixture=String.raw`
const repo='ansqhd5774-Choi/zgmini-pc-control';
const endpoint='https://api.github.com/repos/'+repo+'/issues/8074';
const prefix='prefix\n',suffix='\nsuffix';
let body=prefix+'<!-- shared-ops-snapshot:start -->\n31. 공통 운영 원장 및 검증 증거 경로 — UNKNOWN\n<!-- shared-ops-snapshot:end -->'+suffix;
let writes=0,reads=0;
globalThis.fetch=async(url,o)=>{
 if(o.headers.authorization!=='Bearer fixture-only')throw Error('AUTH_HEADER');
 if(url!==endpoint){
  if(o.method!=='GET'||!url.startsWith('https://api.github.com/repos/'+repo))throw Error('OUTSIDE_TARGET');
  return new Response('{}',{status:404});
 }
 if(o.method==='PATCH'){
  const p=JSON.parse(o.body);
  if(Object.keys(p).join(',')!=='body'||!p.body.startsWith(prefix)||!p.body.endsWith(suffix))throw Error('BODY_ONLY');
  writes++;body=p.body;
 }else if(o.method==='GET'){reads++;}
 else throw Error('METHOD');
 return Response.json({number:mode==='wrong-number'?8075:8074,repository_url:'https://api.github.com/repos/'+repo,user:{id:mode==='wrong-owner'?1:327938088},state:mode==='closed'?'closed':'open',body});
};
try{await import(entry);console.log('COUNTS='+reads+','+writes);}
catch(e){console.log('ERROR='+e.message+';WRITES='+writes+';READS='+reads);process.exitCode=1;}
`;
test('workflow fixed triggers and identity',()=>{
 assert.match(workflow,/branches: \[main\]/);
 assert.match(workflow,/cron: '17,47 \* \* \* \*'/);
 assert.match(workflow,/github.repository_id == '1442936296'/);
 assert.match(workflow,/github.repository_owner_id == '327938088'/);
 assert.match(workflow,/github.actor_id == '327938088'/);
 assert.match(workflow,/github.ref == 'refs\/heads\/main'/);
});
test('workflow least privilege and serialization',()=>{
 assert.match(workflow,/permissions: \{\}/);
 assert.match(workflow,/    permissions:\n      contents: read\n      issues: write\n      actions: read\n    concurrency:\n      group: shared-ops-8074\n      cancel-in-progress: false/);
 assert.match(workflow,/persist-credentials: false/);
 assert.match(workflow,/GITHUB_TOKEN: \$\{\{ github.token \}\}/);
 assert.equal((workflow.match(/issues: write/g)||[]).length,1);
});
test('entry rejects invalid workflow context before network',()=>{
 for(const key of Object.keys(env).filter(k=>['GITHUB_TOKEN','GITHUB_ACTIONS','GITHUB_REPOSITORY','GITHUB_REPOSITORY_ID','GITHUB_REF','GITHUB_WORKFLOW'].includes(k))){
  const r=run('normal',{[key]:''});assert.equal(r.status,1,r.stderr);assert.match(r.stdout,/ERROR=WORKFLOW_CONTEXT;WRITES=0;READS=0/);
 }
});
test('entry rejects wrong issue identity without mutation',()=>{
 for(const mode of ['wrong-number','wrong-owner','closed']){
  const r=run(mode);assert.equal(r.status,1,r.stderr);assert.match(r.stdout,/ERROR=ISSUE_IDENTITY;WRITES=0;READS=1/);
 }
});
test('entry publishes body only to fixed issue with readback',()=>{
 const r=run('normal');assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/"status":"PUBLISHED"/);assert.match(r.stdout,/COUNTS=3,1/);
});


test('production scheduled publisher explicitly selects both read-only Writer receipt locators',()=>{
 assert.match(entrySource,/writerAExecutionLocator:true,writerBExecutionLocator:true/);
 assert.match(entrySource,/controllerInventoryLocator:true,officialResultLocator:true,coreInventoryLocator:true/);
 assert.match(entrySource,/createRepositorySnapshotCollector\(/);
 assert.ok(!entrySource.includes('createProtectedWatchdogInstallationCollector('));
 assert.match(workflow,/schedule:\n    - cron:/);
});
