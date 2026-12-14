import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collectGithubReleaseInventory as collect} from './native-release-github-adapter.mjs';
const sourceSha='a'.repeat(40),treeSha='b'.repeat(40),bytes=Buffer.from('hello');
const blobSha=createHash('sha1').update(Buffer.concat([Buffer.from('blob 5'+String.fromCharCode(0)),bytes])).digest('hex');
function fixture({truncated=false,corrupt=false,fail=false}={}){
 return async (url,options)=>{
  assert.ok(url.startsWith('https://api.github.com/repos/ansqhd5774-Choi/zgmini/git/'));
  assert.equal(options.redirect,'error');
  const data=url.includes('/commits/')?{sha:sourceSha,tree:{sha:treeSha}}:url.includes('/trees/')?{sha:treeSha,truncated,tree:[{path:'a.mjs',type:'blob',mode:'100644',sha:blobSha,size:5}]}:{sha:blobSha,encoding:'base64',content:Buffer.from(corrupt?'wrong':'hello').toString('base64')};
  return {ok:!fail,json:async()=>data};
 };
}
test('collects verified raw bytes',async()=>{const r=await collect({sourceSha,fetchImpl:fixture()});assert.equal(r.complete,true);assert.equal(r.fileCount,1);assert.equal(r.files[0].sha256,createHash('sha256').update(bytes).digest('hex'));});
test('rejects truncated tree',async()=>assert.equal((await collect({sourceSha,fetchImpl:fixture({truncated:true})})).complete,false));
test('rejects corrupted blob',async()=>assert.equal((await collect({sourceSha,fetchImpl:fixture({corrupt:true})})).complete,false));
test('rejects API failure',async()=>assert.equal((await collect({sourceSha,fetchImpl:fixture({fail:true})})).complete,false));
