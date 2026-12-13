import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {evaluateMonitorCycle as evaluate} from '../tools/7057-monitor-cycle.mjs';
const expected={requestId:'fixture-7057',sourceSha:'a'.repeat(40)};
const expectedExecution={...expected,runId:123,attempt:1,seat:4,executionSha:'b'.repeat(40)};
const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_CLINE_STORED_PROPOSAL_V1',evidence:{status:'RESULT_VALID',sourceSha:expected.sourceSha,changesCount:1},patch:{status:'PATCH_VALID',...expected,changes:[{}]}}));
const sha256=createHash('sha256').update(bytes).digest('hex');
const blobSha=createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');
const key=expected.requestId+'/'+expected.sourceSha+'/'+sha256;
const receipt={status:'DELIVERED',code:'DEV_PRIVATE_DELIVERY_VERIFIED',repository:'ansqhd5774-Choi/zgmini-private-results',proposalOnly:true,...expected,bytes:bytes.length,sha256,blobSha,path:'cline-development/'+key+'.json'};
const report={schema:'ZGMINI_PC_RESULT_V1',controlRepository:'ansqhd5774-Choi/zgmini-pc-control',operation:'cline-development-proposal',jobId:'run-123-1-seat-4',requestId:expected.requestId,seat:4,requestedSourceSha:expected.sourceSha,actualExecutionSha:expectedExecution.executionSha,status:'PASS',code:'DEV_PROPOSAL_LOCAL_VERIFIED',result:{status:'PASS',code:'DEV_PROPOSAL_LOCAL_VERIFIED'},returnContract:{status:'COMPLETE',executionStatusUnchanged:true},startedAt:'2026-12-13T00:00:00Z',finishedAt:'2026-12-13T00:01:00Z'};
const inventory={complete:true,durableVerified:true,keys:[]};
const good={required:['runs'],observed:[{name:'runs',ok:true,total:1,terminalVerified:true,evidenceComplete:true,pages:[{cursor:null,nextCursor:null,ids:['123']}]}],newResult:true,executionStatus:'PASS',report,expectedExecution,bytes,receipt,expected,inventory};
for(const [name,patch,status,candidate] of [
 ['new',{},'PASS',true],
 ['duplicate',{inventory:{...inventory,keys:[key]}},'NO_UPDATE',false],
 ['conflict',{inventory:{...inventory,keys:[key.slice(0,-64)+'0'.repeat(64)]}},'INCOMPLETE',false],
 ['missing inventory',{inventory:null},'INCOMPLETE',false],
 ['missing coverage',{observed:[]},'INCOMPLETE',false],
 ['missing report',{report:null},'INCOMPLETE',false],
 ['wrong source',{expected:{...expected,sourceSha:'c'.repeat(40)}},'INCOMPLETE',false],
 ['wrong receipt',{receipt:{...receipt,sha256:'0'.repeat(64)}},'INCOMPLETE',false],
 ['tampered bytes',{bytes:Buffer.from('tampered')},'INCOMPLETE',false],
 ['running unverified',{executionStatus:'RUNNING',newResult:false},'INCOMPLETE',false],
 ['blocked',{executionStatus:'BLOCKED',report:{...report,status:'BLOCKED',result:{...report.result,status:'BLOCKED'}}},'BLOCKED',false]
])test(name,()=>{const actual=evaluate({...good,...patch});assert.equal(actual.observation,status);assert.equal(actual.newCandidate,candidate);});
