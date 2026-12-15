// Proposal-only child invoked by the trusted Controller.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPinnedSdk } from './cline-development-sdk-integrity.mjs';

const INPUT_LIMIT = 512 * 1024;
const OUTPUT_LIMIT = 1024 * 1024;
const STAGE_EVENTS = new Set([
  'CHILD_INPUT_READ_STARTED',
  'CHILD_INPUT_READ_COMPLETED',
  'SDK_PIN_LOAD_STARTED',
  'SDK_PIN_LOAD_COMPLETED',
  'SDK_PIN_LOAD_FAILED',
  'SDK_INPUT_PREPARE_STARTED',
  'SDK_INPUT_PREPARE_COMPLETED',
  'SDK_RUN_ENTERED',
  'SDK_RUN_RETURNED',
  'SDK_INPUT_VALIDATION_STARTED',
  'SDK_INPUT_VALIDATION_COMPLETED',
  'SDK_PACKAGE_LOAD_STARTED',
  'SDK_PACKAGE_LOAD_COMPLETED',
  'SDK_PACKAGE_LOAD_FAILED',
  'SDK_GATEWAY_CREATE_STARTED',
  'SDK_GATEWAY_CREATE_COMPLETED',
  'SDK_GATEWAY_CREATE_FAILED',
  'SDK_MODEL_BINDING_COMPLETED',
  'SDK_MODEL_BINDING_FAILED',
  'SDK_AGENT_CONSTRUCTION_COMPLETED',
  'SDK_AGENT_CONSTRUCTION_FAILED',
  'SDK_AGENT_RUN_STARTED',
  'SDK_AGENT_RUN_COMPLETED',
  'SDK_AGENT_RUN_FAILED',
  'SDK_AGENT_ABORT_REQUESTED',
  'SDK_AGENT_ABORT_SETTLED',
  'SDK_AGENT_ABORT_UNCONFIRMED',
  'SDK_AGENT_ABORT_FAILED',
  'SDK_AGENT_ABORT_UNAVAILABLE',
  'SDK_RESULT_DECODED'
]);
const reportStage = stage => {
  if (!STAGE_EVENTS.has(stage)) return;
  try { process.stderr.write('ZGMINI_CLINE_STAGE_V1 '+JSON.stringify({stage})+'\n'); } catch {}
};
const rejected = code => ({status:'REJECTED',code});
const failed = code => ({status:'FAILED',code});
const exact = (value, fields) => value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === fields.length && fields.every(k=>Object.hasOwn(value,k));

export async function readDevelopmentInput(stream) {
  const chunks=[];
  let size=0;
  try {
    for await (const item of stream) {
      const chunk=Buffer.isBuffer(item)?item:Buffer.from(item);
      size+=chunk.length;
      if(size>INPUT_LIMIT) return rejected('INPUT_LIMIT');
      chunks.push(chunk);
    }
  } catch { return failed('INPUT_READ_FAILED'); }
  try {
    const text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks));
    return {status:'READY',input:JSON.parse(text)};
  } catch { return rejected('INVALID_INPUT_JSON'); }
}

// The second argument is callable test code, never deserialized input.
// Real provider execution is not enabled by this module yet.
export async function evaluateDevelopmentInput(input, testDependencies={}) {
  if (!exact(input,['request','spec','originals'])) return rejected('INVALID_INPUT_ENVELOPE');
  const stage=typeof testDependencies.onStage==='function'?testDependencies.onStage:()=>{};
  try { stage('SDK_PIN_LOAD_STARTED'); } catch {}
  let sdk;
  try { sdk=await loadPinnedSdk(); }
  catch { try { stage('SDK_PIN_LOAD_FAILED'); } catch {} return failed('SDK_IMPORT_FAILED'); }
  try { stage('SDK_PIN_LOAD_COMPLETED'); } catch {}
  if (sdk.status!=='PASS') return sdk;
  try {
    try { stage('SDK_INPUT_PREPARE_STARTED'); } catch {}
    const ready=sdk.prepare(input);
    try { stage('SDK_INPUT_PREPARE_COMPLETED'); } catch {}
    if (ready.status!=='ADAPTER_READY') return ready;
    if (typeof testDependencies.loadSdk!=='function') {
      return {status:'BLOCKED',code:'APPROVAL_BINDING_NOT_READY'};
    }
    return await sdk.run(input,{loadSdk:testDependencies.loadSdk,now:testDependencies.now??Date.now,onStage:stage});
  } catch { return failed('SDK_EVALUATION_FAILED'); }
}

/**
 * Internal execution primitive for the trusted Controller.
 * The caller establishes approval before invoking this function.
 * This is not an independent OS security boundary.
 */
export async function executeControllerApprovedInput(input,onStage=()=>{}) {
  if (!exact(input,['request','spec','originals'])) {
    return rejected('INVALID_INPUT_ENVELOPE');
  }

  try {
    try { onStage('SDK_PIN_LOAD_STARTED'); } catch {}
    const sdk=await loadPinnedSdk();
    try { onStage('SDK_PIN_LOAD_COMPLETED'); } catch {}

    if(sdk.status!=='PASS') return sdk;

    const snapshot=structuredClone(input);
    try { onStage('SDK_INPUT_PREPARE_STARTED'); } catch {}
    const ready=sdk.prepare(snapshot);
    try { onStage('SDK_INPUT_PREPARE_COMPLETED'); } catch {}

    if(ready.status!=='ADAPTER_READY') return ready;

    try { onStage('SDK_RUN_ENTERED'); } catch {}
    const result=await sdk.run(snapshot,{onStage});
    try { onStage('SDK_RUN_RETURNED'); } catch {}
    return result;
  } catch {
    return failed('SDK_EVALUATION_FAILED');
  }
}

export async function runChild(stream,controllerApproved=false) {
  const onStage=controllerApproved?reportStage:()=>{};
  try { onStage('CHILD_INPUT_READ_STARTED'); } catch {}
  const parsed=await readDevelopmentInput(stream);
  try { onStage('CHILD_INPUT_READ_COMPLETED'); } catch {}
  if(parsed.status!=='READY') return parsed;
  return controllerApproved
    ? executeControllerApprovedInput(parsed.input,onStage)
    : evaluateDevelopmentInput(parsed.input,{onStage});
}

if(process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url) {
  let result;
  try {
    const args=process.argv.slice(2);
    if(args.length===0){
      result=await runChild(process.stdin);
    }else if(args.length===1 &&
             args[0]==='--controller-approved'){
      result=await runChild(process.stdin,true);
    }else{
      result=rejected('INVALID_CHILD_ARGUMENTS');
    }
  }
  catch { result=failed('CHILD_FAILED'); }
  let text=JSON.stringify(result);
  if(Buffer.byteLength(text,'utf8')+1>OUTPUT_LIMIT) text=JSON.stringify(failed('OUTPUT_LIMIT'));
  process.stdout.write(text+'\n');
}
