import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, isAbsolute } from 'node:path';
import { createPublicReadbackGitReader } from '../controller/public-readback-git-blob.mjs';
const path='controller/specs/public-readback/consumption-v1.json';
const gitBinary=process.env.PUBLIC_READBACK_TEST_GIT || execFileSync(process.platform==='win32'?'where.exe':'which',['git'],{encoding:'utf8'}).trim().split(/\r?\n/)[0];
assert.ok(isAbsolute(gitBinary));
function fixture(t) {
 const root=mkdtempSync(join(tmpdir(),'readback-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const git=(...args)=>execFileSync(gitBinary,['-C',root,...args],{encoding:'utf8'}).trim();
 git('init');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');
 mkdirSync(dirname(join(root,path)),{recursive:true});
 writeFileSync(join(root,path),'original');git('add',path);git('commit','-m','fixture');
 const sourceSha=git('rev-parse','HEAD');
 const read=createPublicReadbackGitReader({gitBinary,repoRoot:root});
 return {root,git,sourceSha,read,args:{sourceSha,path,maxBytes:16384}};
}
test('immutable original despite worktree changes',async t=>{
 const x=fixture(t);writeFileSync(join(x.root,path),'modified');
 assert.equal((await x.read(x.args)).toString(),'original');
});
test('replacement object ignored',async t=>{
 const x=fixture(t);const old=x.git('rev-parse',x.sourceSha+':'+path);
 writeFileSync(join(x.root,path),'replacement');const replacement=x.git('hash-object','-w',path);
 x.git('replace',old,replacement);
 assert.equal((await x.read(x.args)).toString(),'original');
});
test('symlink mode rejected without OS symlink dependency',async t=>{
 const x=fixture(t);const blob=x.git('rev-parse',x.sourceSha+':'+path);
 x.git('update-index','--cacheinfo','120000,'+blob+','+path);x.git('commit','-m','symlink');
 await assert.rejects(x.read({...x.args,sourceSha:x.git('rev-parse','HEAD')}),/INVALID_BLOB_ENTRY/);
});
test('oversized committed blob rejected',async t=>{
 const x=fixture(t);writeFileSync(join(x.root,path),Buffer.alloc(16385));x.git('add',path);x.git('commit','-m','large');
 await assert.rejects(x.read({...x.args,sourceSha:x.git('rev-parse','HEAD')}),/INVALID_BLOB_SIZE/);
});
test('unapproved path rejected',async t=>{const x=fixture(t);await assert.rejects(x.read({...x.args,path:'../secret'}),/INVALID_BLOB_REQUEST/);});
test('symbolic revision rejected',async t=>{const x=fixture(t);await assert.rejects(x.read({...x.args,sourceSha:'HEAD'}),/INVALID_BLOB_REQUEST/);});
test('missing approved file rejected',async t=>{const x=fixture(t);await assert.rejects(x.read({...x.args,path:'controller/specs/public-readback/employment-v1.json'}),/INVALID_BLOB_ENTRY/);});
test('noncommit object rejected',async t=>{const x=fixture(t);await assert.rejects(x.read({...x.args,sourceSha:x.git('rev-parse',x.sourceSha+':'+path)}),/INVALID_SOURCE_TYPE/);});
