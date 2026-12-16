import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collectRemoteInventory} from './native-release-remote-inventory.mjs';
import {collectGithubReleaseInventory} from './native-release-github-adapter.mjs';
const sourceSha='a'.repeat(40),treeSha='b'.repeat(40);
const blob=b=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+b.length+'\0'),b])).digest('hex');
const bytes=Buffer.from('release');
const hash=blob(bytes),extra=Buffer.from('unrelated'),extraHash=blob(extra);
function fixture({truncated=false,missing=false,corrupt=false,symlink=false,duplicate=false}={}){
 const entries=[...(missing?[]:[{path:'dist/release.mjs',type:symlink?'blob':'blob',mode:symlink?'120000':'100644',sha:hash,size:bytes.length}]),
 {path:'README.md',type:'blob',mode:'100644',sha:extraHash,size:extra.length}];
 if(duplicate)entries.push(entries[0]);
 let blobs=0;
 const collect=async()=>collectRemoteInventory({sourceSha,expectedPaths:['dist/release.mjs'],
  readCommitTree:async()=>({sourceSha,truncated,entries}),
  readBlob:async sha=>{blobs++;return sha===hash?(corrupt?Buffer.from('changed'):bytes):extra;}});
 return {collect,blobCalls:()=>blobs,entries};
}
test('only manifest closure fetched, unrelated repository files ignored',async()=>{
 const f=fixture(),r=await f.collect();
 assert.equal(r.complete,true);assert.equal(r.fileCount,1);assert.equal(f.blobCalls(),1);
 assert.deepEqual(r.files,[{path:'dist/release.mjs',size:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}]);
 assert.equal(r.expectedPathCount,1);
});
test('manifest path absent is missing, not unrelated githubOnly',async()=>{
 const f=fixture({missing:true}),r=await f.collect();
 assert.equal(r.complete,true);assert.deepEqual(r.files,[]);assert.equal(f.blobCalls(),0);
});
for(const [name,options,code] of [
 ['tree truncated',{truncated:true},'TREE_UNVERIFIED'],
 ['symlink',{symlink:true},'SCOPED_ENTRY_UNVERIFIED'],
 ['duplicate',{duplicate:true},'TREE_PATH_DUPLICATE'],
 ['corrupt',{corrupt:true},'BLOB_UNVERIFIED']
])test(name+' fails closed',async()=>assert.equal((await fixture(options).collect()).code,code));
for(const paths of [[],['../secret'],['dist/./release.mjs'],['dist/release.mjs','dist/release.mjs'],['A.mjs','a.mjs']])
 test('invalid expected scope rejected '+JSON.stringify(paths),async()=>{
  const result=await collectRemoteInventory({sourceSha,expectedPaths:paths,
   readCommitTree:async()=>{throw Error('must not fetch');},readBlob:async()=>bytes});
  assert.equal(result.code,'INVALID_SCOPE');
 });
test('API adapter binds fixed commit and scoped immutable blob',async()=>{
 const urls=[];
 const fetchImpl=async u=>{
  urls.push(u);
  const data=u.includes('/commits/')?{sha:sourceSha,tree:{sha:treeSha}}:
   u.includes('/trees/')?{sha:treeSha,truncated:false,tree:fixture().entries}:
   {sha:hash,encoding:'base64',content:bytes.toString('base64')};
  return {ok:true,json:async()=>data};
 };
 const out=await collectGithubReleaseInventory({sourceSha,expectedPaths:['dist/release.mjs'],fetchImpl});
 assert.equal(out.complete,true);assert.equal(urls.length,3);
 assert.ok(urls.every(u=>u.startsWith('https://api.github.com/repos/ansqhd5774-Choi/zgmini/git/')));
});
