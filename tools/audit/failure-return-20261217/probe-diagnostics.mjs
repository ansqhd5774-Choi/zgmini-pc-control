import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
import {independentResearchBootstrap} from '../../independent-cas-operation-handlers.mjs';
import {projectTechnicalEvidence} from '../../independent-cas-projection.mjs';
import {projectTechnicalEvidence as projectControllerEvidence} from '../../../controller/core-source-context.mjs';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-failure-diagnostic-fixture-'));
const results=[];
for(const [name,body] of Object.entries({ReferenceError:"throw new ReferenceError('PRIVATE_DO_NOT_PUBLISH')",SyntaxError:"throw new SyntaxError('PRIVATE_DO_NOT_PUBLISH')",ENOENT:"throw Object.assign(new Error('PRIVATE_DO_NOT_PUBLISH'),{code:'ENOENT'})",TypeError:"throw new TypeError('PRIVATE_DO_NOT_PUBLISH')"})){
 const dir=path.join(root,name);fs.mkdirSync(path.join(dir,'source'),{recursive:true});
 const request={requestId:'pc-audit-isolated-fixture',sourceSha:'a'.repeat(40),entry:'fixture.mjs',exportName:'calculate',packages:[],args:[]};
 fs.writeFileSync(path.join(dir,'request.json'),JSON.stringify(request));fs.writeFileSync(path.join(dir,'source/fixture.mjs'),'export function calculate(){'+body+';}');fs.writeFileSync(path.join(dir,'invoke.mjs'),independentResearchBootstrap);
 const out=path.join(dir,'result.json');try{execFileSync('E:/ZGmini/runtime/node.exe',[path.join(dir,'invoke.mjs'),path.join(dir,'request.json'),out,dir,'fixture-nonce',''],{stdio:'ignore',timeout:20000,windowsHide:true});}catch{}
 const r=JSON.parse(fs.readFileSync(out));results.push({fixture:name,status:r.status,code:r.code,diagnosticCode:r.diagnosticCode,privateMessagePublished:JSON.stringify(r).includes('PRIVATE_DO_NOT_PUBLISH')});
}
const actual=[];const receipts='E:/ZGmini/automation/pc-watchdog/independent-cas-receipts';
for(const issue of [7928,7930]){
 const raw=fs.readFileSync(path.join(receipts,`research-result-${issue}.json`));const r=JSON.parse(raw);
 const stateFile=path.join(receipts,'research-'+r.requestId+'.json');
 let matches=null;try{const state=JSON.parse(fs.readFileSync(stateFile));matches=fs.readFileSync(path.join(state.workspace,'invoke.mjs'),'utf8')===independentResearchBootstrap;}catch{}
 actual.push({issue,status:r.status,code:r.code,diagnosticCode:r.diagnosticCode,resultSha256:createHash('sha256').update(raw).digest('hex'),bootstrapMatchesAuditedSource:matches});
}
const data={at:new Date().toISOString(),operationalExecution:0,isolatedSyntheticFailures:results,actualRetainedFailures:actual,
 incompleteDiagnosticAcceptedAsComplete:projectTechnicalEvidence({status:'FAIL',code:'RESEARCH_FUNCTION_FAILED',diagnosticCode:null}),
 controllerMirrorIncompleteDiagnostic:projectControllerEvidence({status:'FAIL',code:'RESEARCH_FUNCTION_FAILED',diagnosticCode:null})};
fs.writeFileSync(path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217','diagnostic-probe.json'),JSON.stringify(data,null,2));console.log(JSON.stringify(data));
