import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const repo=path.resolve(import.meta.dirname,'../../..');
const cache=path.join(process.env.TEMP,'zgmini-failure-return-audit-20261217');
const failed=/^(?:FAIL|FAILED|FAILURE|BLOCKED|CANCELLED|CANCELED|TIMED_OUT|TIMEOUT|STATE_UNKNOWN|UNKNOWN|RECOVERY_REQUIRED|INCOMPLETE)$/;
const safe=v=>typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_:-]{0,100}$/.test(v)?v:null;
const files=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())walk(f);else files.push(f);}}walk(path.join(repo,'results'));
const rows=[],invalid=[];let jsonCount=0;
for(const f of files.filter(f=>f.endsWith('.json'))){jsonCount++;let obj;try{obj=JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));}catch{invalid.push(path.relative(repo,f).replaceAll('\\','/'));continue;}
 const evidence=[];let seen=0;
 function visit(o,p,depth){if(!o||typeof o!=='object'||depth>18||++seen>100000)return;
  if(!Array.isArray(o)){
   const item={pointer:p};for(const k of ['status','code','failureCode','diagnosticCode','stage','lastPass','firstFail','firstFailure','reason','executionStatus','evidenceStatus'])if(safe(o[k]))item[k]=o[k];
   if(o.diagnosticCode===null)item.diagnosticCode=null;
   if(o.diagnosticComplete===false)item.diagnosticComplete=false;
   if(o.operationalWrites===0)item.operationalWrites=0;
   if(Object.keys(item).length>1)evidence.push(item);
  }
  for(const [k,v] of Object.entries(o)){if(['value','raw','rawResult','config','environment','stdout','stderr','stack','message'].includes(k))continue;if(typeof v==='object')visit(v,p+'/'+k,depth+1);}
 }visit(obj,'',0);
 const faults=evidence.filter(e=>failed.test(e.status??'')||e.diagnosticComplete===false||e.code==='RESULT_REDACTED'||e.code==='RESEARCH_FUNCTION_FAILED');
 if(!faults.length)continue;
 const relative=path.relative(repo,f).replaceAll('\\','/');
 const run=path.basename(f).match(/^(\d{9,})-(\d+)-seat-\d+\.json$/);
 rows.push({file:relative,runId:run?Number(run[1]):null,attempt:run?Number(run[2]):null,
  issueNumber:Number.isSafeInteger(obj.issueNumber)?obj.issueNumber:null,
  requestIdHash:typeof obj.requestId==='string'?createHash('sha256').update(obj.requestId).digest('hex'):null,
  executionSha:/^[a-f0-9]{40}$/.test(obj.actualExecutionSha??'')?obj.actualExecutionSha:null,
  txtPair:fs.existsSync(f.replace(/\.json$/,'.txt')),evidence:faults,
  hasSpecificCode:faults.some(e=>e.code&&!['RESULT_REDACTED','RESEARCH_FUNCTION_FAILED','RESEARCH_PREPARATION_FAILED','UNVERIFIED','UNKNOWN'].includes(e.code)),
  inspection:'STRUCTURED_RECEIPT_CLASSIFICATION_NOT_ROOT_CAUSE_PROOF'});
}
fs.writeFileSync(path.join(cache,'stored-results.json'),JSON.stringify({files:files.length,jsonCount,invalid,rows}));
console.log(JSON.stringify({files:files.length,jsonCount,invalid:invalid.length,candidateFailureFiles:rows.length}));
