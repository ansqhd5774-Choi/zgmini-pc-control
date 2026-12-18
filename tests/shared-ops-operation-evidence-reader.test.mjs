import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOperationEvidenceReader as create} from '../tools/shared-ops-operation-evidence-reader.mjs';
const repository='ansqhd5774-Choi/zgmini-pc-control',digest=b=>createHash('sha256').update(b).digest('hex');
function fixture({size=9000,status='COMPLETE',mutate=()=>{},origin=true,maxPages=100,repoId=1442936296}={}){
 const evidence={value:'x'.repeat(size),returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status}};
 const bytes=Buffer.from(JSON.stringify(evidence)),ref={sha256:digest(bytes),bytes:bytes.length},count=Math.ceil(bytes.length/4500),rows=[];
 for(let i=0;i<count;i++){
  const chunk=bytes.subarray(i*4500,(i+1)*4500),p={schema:'ZGMINI_OPERATION_EVIDENCE_PART_V1',issueNumber:123,index:i+1,count,fullSha256:ref.sha256,chunkSha256:digest(chunk),encoding:'base64',data:chunk.toString('base64')};
  rows.push({id:i+1,user:{id:327938088},body:'<!-- zgmini-operation-evidence:123:'+ref.sha256+':'+(i+1)+' -->\n```json\n'+JSON.stringify(p)+'\n```'});
 }
 mutate(rows);const calls=[];
 const reader=create({token:'fixture',repositories:[{name:repository,private:false}],verifyOrigin:async()=>origin,maxPages,fetchImpl:async(url,opts)=>{assert.equal(opts.method,'GET');calls.push(url);const page=Number(new URL(url).searchParams.get('page'));return new Response(JSON.stringify(page?rows.slice((page-1)*100,page*100):{id:repoId,full_name:repository,private:false}),{headers:page&&page*100<rows.length?{link:'<https://api.github.com/example>; rel="next"'}:{}});}});
 return {reader,input:{issueNumber:123,ref},evidence,calls};
}
const patch=(row,fn)=>{const lines=row.body.split('\n'),p=JSON.parse(lines[2]);fn(p);lines[2]=JSON.stringify(p);row.body=lines.join('\n');};
test('ordered assembly of reversed parts',async()=>{const f=fixture({mutate:r=>r.reverse()});assert.deepEqual((await f.reader.read(f.input)).evidence,f.evidence);});
test('multiple pages',async()=>{const f=fixture({size:460000});assert.equal((await f.reader.read(f.input)).transferVerified,true);assert.equal(f.calls.length,3);});
test('incomplete technical evidence is not complete',async()=>{const f=fixture({status:'INCOMPLETE'});assert.equal((await f.reader.read(f.input)).evidenceComplete,false);});
for(const [name,opts,code] of [
 ['missing part',{mutate:r=>r.pop()},'EVIDENCE_INCOMPLETE'],
 ['duplicate part',{mutate:r=>r.push({...r[0],id:999})},'EVIDENCE_DUPLICATE'],
 ['duplicate comment ID',{mutate:r=>r.push(r[0])},'EVIDENCE_PAGE_DRIFT'],
 ['wrong author',{mutate:r=>r[0].user.id=1},'EVIDENCE_AUTHOR'],
 ['wrong index',{mutate:r=>patch(r[0],p=>p.index=2)},'EVIDENCE_PART_BINDING'],
 ['wrong count',{mutate:r=>patch(r[0],p=>p.count++)},'EVIDENCE_PART_BINDING'],
 ['wrong chunk digest',{mutate:r=>patch(r[0],p=>p.chunkSha256='0'.repeat(64))},'EVIDENCE_CHUNK_INTEGRITY'],
 ['invalid base64',{mutate:r=>patch(r[0],p=>p.data='!'+p.data.slice(1))},'EVIDENCE_CHUNK_INTEGRITY'],
 ['wrong full digest despite valid chunk',{mutate:r=>patch(r[0],p=>{const b=Buffer.from(p.data,'base64');b[100]^=1;p.data=b.toString('base64');p.chunkSha256=digest(b);})},'EVIDENCE_FULL_INTEGRITY'],
 ['origin rejected',{origin:false},'EVIDENCE_ORIGIN'],
 ['wrong repository',{repoId:1},'EVIDENCE_REPOSITORY'],
 ['page limit',{size:460000,maxPages:1},'EVIDENCE_INCOMPLETE'],
 ['invalid envelope',{status:'UNKNOWN'},'EVIDENCE_ENVELOPE']
])test(name,async()=>{const f=fixture(opts);await assert.rejects(f.reader.read(f.input),new RegExp(code));});
test('authority required',()=>assert.throws(()=>create(),/EVIDENCE_AUTHORITY_REQUIRED/));
test('exact 32 MiB boundary',async()=>{const overhead=Buffer.byteLength(JSON.stringify({value:'',returnContract:{schema:'ZGMINI_TECHNICAL_EVIDENCE_RETURN_V1',status:'COMPLETE'}}));const f=fixture({size:32*1024*1024-overhead});assert.equal(f.input.ref.bytes,33554432);const x=await f.reader.read(f.input);assert.deepEqual(x.evidence,f.evidence);assert.equal(f.calls.length,76);});
test('32 MiB plus one rejected before GET',async()=>{const f=fixture();f.input.ref.bytes=33554433;await assert.rejects(f.reader.read(f.input),/EVIDENCE_IDENTITY/);assert.equal(f.calls.length,0);});
