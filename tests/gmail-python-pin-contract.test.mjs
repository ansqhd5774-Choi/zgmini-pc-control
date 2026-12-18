import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {validateGmailPythonPin,PYTHON_PATH,PYTHON_PIN_SCHEMA,PYTHON_PIN_SCOPE} from '../tools/gmail-python-pin-contract.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const sha='a'.repeat(40),pin='b'.repeat(64);
function fixture(change=()=>{},override={}){
 const host={schema:'ZGMINI_PC_HOST_V1',controllerSourceSha:sha,controllerFiles:{x:'y'},approvedSources:{keep:true}};
 const hostBytes=Buffer.from(JSON.stringify(host));
 const proposed=Buffer.from(JSON.stringify({...host,gmailPythonSha256:pin},null,2)+'\n');
 const m={schema:PYTHON_PIN_SCHEMA,scope:PYTHON_PIN_SCOPE,installedControllerSha:sha,pythonPath:PYTHON_PATH,pythonVersion:'3.15.0',pythonSha256:pin,hostOriginalSha256:hash(hostBytes),hostProposedSha256:hash(proposed),approval:{grade:'B',scope:PYTHON_PIN_SCOPE,ref:'https://github.com/ansqhd5774-Choi/zgmini-pc-control/pull/8080'},rollback:{kind:'RESTORE_HOST_SHA256',sha256:hash(hostBytes)}};
 change(m);const manifestBytes=Buffer.from(JSON.stringify(m));
 return {manifestBytes,approvedManifestSha256:hash(manifestBytes),hostBytes,installedControllerSha:sha,observedPythonSha256:pin,observedPythonPath:PYTHON_PATH,observedPythonVersion:'3.15.0',approvalVerified:true,...override};
}
test('approved proposal preserves all existing host fields',()=>{const f=fixture();const r=validateGmailPythonPin(f);assert.deepEqual(JSON.parse(r.proposedBytes),{...JSON.parse(f.hostBytes),gmailPythonSha256:pin});assert.equal(hash(r.proposedBytes),r.proposedSha256);});
for(const [name,change,code] of [
 ['extra field',m=>m.extra=true,'PIN_FIELDS'],
 ['wrong scope',m=>m.scope='other','PIN_SCOPE'],
 ['wrong controller',m=>m.installedControllerSha='c'.repeat(40),'PIN_CONTROLLER'],
 ['wrong path',m=>m.pythonPath='other','PIN_RUNTIME'],
 ['wrong version',m=>m.pythonVersion='3.14.0','PIN_RUNTIME'],
 ['wrong digest',m=>m.pythonSha256='c'.repeat(64),'PIN_EXECUTABLE'],
 ['wrong grade',m=>m.approval.grade='A','PIN_APPROVAL'],
 ['foreign approval',m=>m.approval.ref='https://example.com/pull/1','PIN_APPROVAL'],
 ['wrong preimage',m=>m.hostOriginalSha256='c'.repeat(64),'PIN_HOST_PREIMAGE'],
 ['wrong proposal',m=>m.hostProposedSha256='c'.repeat(64),'PIN_HOST_PROPOSAL'],
 ['wrong rollback',m=>m.rollback.sha256='c'.repeat(64),'PIN_ROLLBACK']
])test(name,()=>assert.throws(()=>validateGmailPythonPin(fixture(change)),new RegExp(code)));
test('unverified approval blocked',()=>assert.throws(()=>validateGmailPythonPin(fixture(()=>{},{approvalVerified:false})),/PIN_APPROVAL_UNVERIFIED/));
test('manifest byte drift blocked',()=>assert.throws(()=>validateGmailPythonPin(fixture(()=>{},{approvedManifestSha256:'0'.repeat(64)})),/PIN_MANIFEST_DIGEST/));
test('host byte drift blocked',()=>assert.throws(()=>validateGmailPythonPin(fixture(()=>{},{hostBytes:Buffer.from('{}')})),/PIN_HOST_PREIMAGE/));

for(const [name,override,code] of [
 ['missing observed path',{observedPythonPath:undefined},'PIN_RUNTIME'],
 ['wrong observed version',{observedPythonVersion:'3.14.0'},'PIN_RUNTIME'],
 ['missing observed digest',{observedPythonSha256:undefined},'PIN_EXECUTABLE'],
 ['nonboolean approval',{approvalVerified:1},'PIN_APPROVAL_UNVERIFIED']
])test(name,()=>assert.throws(()=>validateGmailPythonPin(fixture(()=>{},override)),new RegExp(code)));
test('existing pin cannot be overwritten even with approved preimage',()=>{
 const hostBytes=Buffer.from(JSON.stringify({...JSON.parse(fixture().hostBytes),gmailPythonSha256:pin}));
 const f=fixture(m=>{m.hostOriginalSha256=hash(hostBytes);m.rollback.sha256=hash(hostBytes);},{hostBytes});
 assert.throws(()=>validateGmailPythonPin(f),/PIN_ALREADY_REGISTERED/);
});
test('comma joined keys cannot impersonate exact fields',()=>assert.throws(()=>validateGmailPythonPin(fixture(m=>{delete m.approval.grade;delete m.approval.ref;m.approval['grade,ref']='B';})),/PIN_APPROVAL/));
test('malformed manifest rejected',()=>{const manifestBytes=Buffer.from('{');assert.throws(()=>validateGmailPythonPin(fixture(()=>{},{manifestBytes,approvedManifestSha256:hash(manifestBytes)})),/PIN_MANIFEST_JSON/);});
test('invalid UTF8 rejected',()=>{const manifestBytes=Buffer.from([255]);assert.throws(()=>validateGmailPythonPin(fixture(()=>{},{manifestBytes,approvedManifestSha256:hash(manifestBytes)})),/PIN_MANIFEST_JSON/);});
test('oversized host rejected',()=>{const hostBytes=Buffer.alloc(1048577);assert.throws(()=>validateGmailPythonPin(fixture(m=>{m.hostOriginalSha256=hash(hostBytes);},{hostBytes})),/PIN_HOST_PREIMAGE/);});
