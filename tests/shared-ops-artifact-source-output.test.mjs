import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createSourceVerifier} from '../tools/shared-ops-artifact-source.mjs';
import {createArtifactOutput} from '../tools/shared-ops-artifact-output.mjs';
import {extractSingle} from '../tools/shared-ops-artifact-transport.mjs';
test('source verifier rejects changed blobs and unrelated revisions',async()=>{
 const checkout='a'.repeat(40),sha='b'.repeat(40),workflowPath='.github/workflows/a.yml';
 let changed=false,unrelated=false;
 const git=(_,args)=>{if(args[0]==='merge-base'){if(unrelated)throw Error('unrelated');return '';}if(args[1]==='HEAD')return checkout;return changed&&args[1].startsWith(sha)?'d'.repeat(40):'c'.repeat(40);};
 const verify=createSourceVerifier({checkout,paths:[workflowPath,'tools'],git});
 assert.equal(await verify({sha,workflowPath}),true);
 changed=true;assert.equal(await verify({sha,workflowPath}),false);
 changed=false;unrelated=true;assert.equal(await verify({sha,workflowPath}),false);
});
test('output isolates immutable pairs and does not overwrite',()=>{
 const root=mkdtempSync(join(tmpdir(),'ops-evidence-'));
 try{const out=createArtifactOutput({root}),a='a'.repeat(64),b='b'.repeat(64);
 out.writeEvidence(a,Buffer.from('first'));out.writeEvidence(b,Buffer.from('second'));out.writeEvidence(a,Buffer.from('overwrite'));
 assert.deepEqual(out.keys(),[a,b]);assert.equal(readFileSync(join(root,a,'comparison-evidence.json'),'utf8'),'first');
 assert.throws(()=>out.writeEvidence('../escape',Buffer.from('x')));
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('single-entry ZIP rejects malformed archive',()=>assert.throws(()=>extractSingle(Buffer.alloc(100),'comparison-evidence.json')));

import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {createArtifactAuthority} from '../tools/shared-ops-artifact-authority.mjs';
function zipOne(bytes){
 const name=Buffer.from('comparison-evidence.json'),packed=deflateRawSync(bytes);
 const l=Buffer.alloc(30),c=Buffer.alloc(46),e=Buffer.alloc(22);
 l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(8,8);l.writeUInt32LE(packed.length,18);l.writeUInt32LE(bytes.length,22);l.writeUInt16LE(name.length,26);
 c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(8,10);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(bytes.length,24);c.writeUInt16LE(name.length,28);
 e.writeUInt32LE(0x06054b50);e.writeUInt16LE(1,8);e.writeUInt16LE(1,10);e.writeUInt32LE(c.length+name.length,12);e.writeUInt32LE(l.length+name.length+packed.length,16);
 return Buffer.concat([l,name,packed,c,name,e]);
}
test('artifact authority verifies archive digest and extracts deflated evidence',async()=>{
 const bytes=Buffer.from('{"test":true}'),zip=zipOne(bytes),key='a'.repeat(64),sha='b'.repeat(40),repository='owner/repo',workflowPath='.github/workflows/a.yml';
 const a={id:1,expired:false,expires_at:'2030-01-01T00:00:00Z',name:'shared-ops-comparison-'+key+'-2-1',digest:'sha256:'+createHash('sha256').update(zip).digest('hex'),size_in_bytes:zip.length,workflow_run:{id:2,repository_id:3,head_repository_id:3,head_branch:'main',head_sha:sha}};
 const run={id:2,workflow_id:4,path:workflowPath,repository:{id:3,full_name:repository},head_repository:{id:3},head_branch:'main',head_sha:sha,status:'completed',conclusion:'success',event:'push',run_attempt:1};
 const auth=overrides=>createArtifactAuthority({repositoryId:3,repository,workflowId:4,workflowPath,readMetadata:async()=>a,readRun:async()=>run,download:async()=>zip,extractSingle,verifySource:async()=>true,now:()=>Date.parse('2026-12-21'),...overrides});
 assert.deepEqual((await auth()(1,key)).bytes,bytes);
 assert.equal(await auth({verifySource:async()=>false})(1,key),null);
 assert.equal(await auth({download:async()=>Buffer.alloc(zip.length)})(1,key),null);
 assert.equal(await auth({readRun:async()=>({...run,head_branch:'other'})})(1,key),null);
 assert.equal(await auth()(1,'c'.repeat(64)),null);
});
