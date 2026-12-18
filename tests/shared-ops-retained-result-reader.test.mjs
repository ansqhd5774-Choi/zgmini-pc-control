import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRetainedResultReader as create} from '../tools/shared-ops-retained-result-reader.mjs';
const repository='owner/repo',revision='a'.repeat(40),requestId='pc-test-123',jobId='run-123-1-seat-1',operation='core-status',issueNumber=123;
const hash=(b,a='sha256')=>createHash(a).update(b).digest('hex');
function fixture({artifactPatch={},reportPatch={},inputPatch={},badBlob=false,badDigest=false,origin=true,http=200}={}){
 const report={requestId,jobId,operation,actualExecutionSha:revision,status:'PASS',returnContract:{status:'COMPLETE'},...reportPatch};
 const bytes=Buffer.from(JSON.stringify({schema:'ZGMINI_RETAINED_PC_EVIDENCE_V1',issueNumber,originalRequestId:requestId,originalJobId:jobId,executionReplayed:false,report,...artifactPatch}));
 const expectedSha256=badDigest?'b'.repeat(64):hash(bytes),path='results/retained-pc-evidence-'+issueNumber+'-'+expectedSha256+'.json';
 const calls=[],origins=[];
 const reader=create({token:'fixture',repositories:[{name:repository,private:false}],verifyOrigin:async x=>{origins.push(x);return origin;},fetchImpl:async(url,opts)=>{calls.push({url,method:opts.method});return new Response(JSON.stringify({type:'file',path,encoding:'base64',content:bytes.toString('base64'),size:bytes.length,sha:badBlob?'c'.repeat(40):hash(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1')}),{status:http});}});
 return {reader,calls,origins,input:{repository,revision,issueNumber,expectedSha256,requestId,jobId,operation,...inputPatch}};
}
test('valid pinned GET and origin binding',async()=>{const f=fixture();const x=await f.reader.read(f.input);assert.equal(x.evidenceSha256,f.input.expectedSha256);assert.equal(x.report.operation,operation);assert.equal(f.calls.length,1);assert.equal(f.calls[0].method,'GET');assert.equal(new URL(f.calls[0].url).searchParams.get('ref'),revision);assert.deepEqual(f.origins,[f.input]);});
for(const [name,options,code] of [
 ['digest mismatch',{badDigest:true},'RESULT_INTEGRITY'],
 ['blob mismatch',{badBlob:true},'RESULT_INTEGRITY'],
 ['issue mismatch',{artifactPatch:{issueNumber:124}},'RESULT_BINDING'],
 ['request mismatch',{reportPatch:{requestId:'pc-other-123'}},'RESULT_BINDING'],
 ['job mismatch',{reportPatch:{jobId:'run-999-1-seat-1'}},'RESULT_BINDING'],
 ['operation mismatch',{reportPatch:{operation:'other'}},'RESULT_BINDING'],
 ['replayed result',{artifactPatch:{executionReplayed:true}},'RESULT_BINDING'],
 ['failed execution',{reportPatch:{status:'FAIL'}},'RESULT_BINDING'],
 ['incomplete evidence',{reportPatch:{returnContract:{status:'INCOMPLETE'}}},'RESULT_BINDING'],
 ['origin rejected',{origin:false},'RESULT_ORIGIN'],
 ['denied repository',{inputPatch:{repository:'other/repo'}},'REPOSITORY_DENIED'],
 ['invalid revision',{inputPatch:{revision:'main'}},'RESULT_IDENTITY'],
 ['HTTP failure',{http:403},'GITHUB_HTTP_403']
])test(name,async()=>{const f=fixture(options);await assert.rejects(f.reader.read(f.input),new RegExp(code));if(code!=='RESULT_ORIGIN')assert.equal(f.origins.length,0);});
test('origin verifier required',()=>assert.throws(()=>create(),/ORIGIN_VERIFIER_REQUIRED/));
