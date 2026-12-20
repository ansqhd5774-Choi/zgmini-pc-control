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
