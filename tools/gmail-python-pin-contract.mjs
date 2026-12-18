import {createHash} from 'node:crypto';
export const PYTHON_PIN_SCHEMA='ZGMINI_GMAIL_PYTHON_PIN_V1';
export const PYTHON_PIN_SCOPE='PC_CONTROL_GMAIL_PYTHON_REGISTER';
export const PYTHON_PATH='C:\\Users\\c06\\AppData\\Local\\Python\\pythoncore-3.15-64\\python.exe';
const digest=b=>createHash('sha256').update(b).digest('hex');
const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const need=(v,code)=>{if(!v)throw Error(code);};
const keys=(v,k)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.split(',').length&&k.split(',').every(x=>Object.hasOwn(v,x));
// Pure proposal validator only: caller must authenticate approval and observe the
// locked runtime independently. Returned bytes are not write authorization.
function parse(bytes,code){
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}
 catch{throw Error(code);}
}
export function validateGmailPythonPin({manifestBytes,approvedManifestSha256,hostBytes,installedControllerSha,observedPythonSha256,observedPythonPath,observedPythonVersion,approvalVerified}){
 need(Buffer.isBuffer(manifestBytes)&&manifestBytes.length<=32768&&hex(approvedManifestSha256,64)&&digest(manifestBytes)===approvedManifestSha256,'PIN_MANIFEST_DIGEST');
 need(approvalVerified===true,'PIN_APPROVAL_UNVERIFIED');
 const m=parse(manifestBytes,'PIN_MANIFEST_JSON');
 need(keys(m,'schema,scope,installedControllerSha,pythonPath,pythonVersion,pythonSha256,hostOriginalSha256,hostProposedSha256,approval,rollback'),'PIN_FIELDS');
 need(m.schema===PYTHON_PIN_SCHEMA&&m.scope===PYTHON_PIN_SCOPE,'PIN_SCOPE');
 need(hex(installedControllerSha,40)&&m.installedControllerSha===installedControllerSha,'PIN_CONTROLLER');
 need(m.pythonPath===PYTHON_PATH&&m.pythonVersion==='3.15.0'&&observedPythonPath===PYTHON_PATH&&observedPythonVersion===m.pythonVersion,'PIN_RUNTIME');
 need(hex(m.pythonSha256,64)&&m.pythonSha256===observedPythonSha256,'PIN_EXECUTABLE');
 need(keys(m.approval,'grade,scope,ref')&&m.approval.grade==='B'&&m.approval.scope===PYTHON_PIN_SCOPE&&typeof m.approval.ref==='string'&&/^https:\/\/github\.com\/ansqhd5774-Choi\/zgmini-pc-control\/pull\/[1-9]\d*$/.test(m.approval.ref),'PIN_APPROVAL');
 need(Buffer.isBuffer(hostBytes)&&hostBytes.length>0&&hostBytes.length<=1048576&&hex(m.hostOriginalSha256,64)&&digest(hostBytes)===m.hostOriginalSha256,'PIN_HOST_PREIMAGE');
 const host=parse(hostBytes,'PIN_HOST_JSON');
 need(host?.schema==='ZGMINI_PC_HOST_V1'&&host.controllerSourceSha===installedControllerSha,'PIN_HOST_IDENTITY');
 need(!Object.hasOwn(host,'gmailPythonSha256'),'PIN_ALREADY_REGISTERED');
 need(keys(m.rollback,'kind,sha256')&&m.rollback.kind==='RESTORE_HOST_SHA256'&&m.rollback.sha256===m.hostOriginalSha256,'PIN_ROLLBACK');
 const proposedBytes=Buffer.from(JSON.stringify({...host,gmailPythonSha256:m.pythonSha256},null,2)+'\n');
 need(hex(m.hostProposedSha256,64)&&digest(proposedBytes)===m.hostProposedSha256,'PIN_HOST_PROPOSAL');
 return {proposedBytes,originalSha256:m.hostOriginalSha256,proposedSha256:m.hostProposedSha256,pythonSha256:m.pythonSha256};
}
