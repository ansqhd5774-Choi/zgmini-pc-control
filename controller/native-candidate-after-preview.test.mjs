import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {deriveNativeAfterPreview} from './writer-install-preimage-readonly.mjs';
import {validatePreimageApproval} from './preimage-manifest-contract.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const nativeSha='269445d29a4f12b58799d5423b88c8429eedc92c';
const candidateSha='6758849034eddc52fe269f5d7ae2755c892812a2';
const requestId='19800000-6090-4db6-9c31-202612060001';
const target='scripts/pc-writer/run-local.mjs';
function fixture(t,{nativeText='// anchor\nconst original=1;\n',candidateText='// anchor\nconst candidate=2;\n',candidateHead=candidateSha,dirty=''}={}){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'native-candidate-preview-'));
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
 const base=path.join(tmp,'ZGmini'),data=path.join(base,'data');
 const nativeRoot=path.join(base,'projects','core-releases',nativeSha);
 const candidateRoot=path.join(base,'projects','zgmini-earnings-history-pc-release');
 const nativeFile=path.join(nativeRoot,...target.split('/'));
 const candidateFile=path.join(candidateRoot,...target.split('/'));
 const journal=path.join(data,'pc-writer','writer-b-install-once',requestId);
 fs.mkdirSync(path.dirname(nativeFile),{recursive:true});
 fs.mkdirSync(path.dirname(candidateFile),{recursive:true});
 fs.mkdirSync(journal,{recursive:true});
 fs.mkdirSync(path.join(data,'pc-writer'),{recursive:true});
 const nativeBytes=Buffer.from(nativeText),candidateBytes=Buffer.from(candidateText);
 fs.writeFileSync(nativeFile,nativeBytes);fs.writeFileSync(candidateFile,candidateBytes);
 const manifest={schema:'ZGMINI_NATIVE_CORE_RELEASE_V1',source:nativeSha,root:nativeRoot,files:[{path:target,sha256:hash(nativeBytes)}]};
 const manifestBytes=Buffer.from(JSON.stringify(manifest));
 const selector={requestId,source:nativeSha,manifestSha256:hash(manifestBytes)};
 fs.writeFileSync(path.join(data,'pc-writer','config.json'),JSON.stringify({coreRelease:selector}));
 fs.writeFileSync(path.join(journal,'core-runtime.json'),manifestBytes);
 const insertions=[{anchor:'// anchor',position:'after',text:'// supplemental insertion\n'}];
 const files=[{path:target,change:'M',nativeAfter:{insertions}}];
 const runGit=(cwd,args)=>{
  if(args[0]==='rev-parse')return cwd===nativeRoot?nativeSha:cwd===candidateRoot?candidateHead:'';
  if(args[0]==='status')return cwd===candidateRoot?dirty:'';
  throw Error('unexpected git command');
 };
 return {data,base,nativeRoot,candidateRoot,nativeFile,candidateFile,nativeBytes,candidateBytes,insertions,files,runGit};
}
test('A derives candidate SHA from exact clean requested checkout and Native AFTER bytes',t=>{
 const f=fixture(t),r=deriveNativeAfterPreview({dataRoot:f.data,candidateRoot:f.candidateRoot,candidateSourceSha:candidateSha,files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(r.status,'PASS');
 assert.equal(r.candidateSourceSha,candidateSha);
 assert.equal(r.nativeAfter[0].beforeSha256,hash(f.nativeBytes));
 assert.equal(r.nativeAfter[0].candidateSha256,hash(f.candidateBytes));
 assert.equal(r.nativeAfter[0].afterSha256,hash(Buffer.from('// anchor\n// supplemental insertion\nconst original=1;\n')));
 assert.deepEqual(fs.readFileSync(f.nativeFile),f.nativeBytes);
 assert.deepEqual(fs.readFileSync(f.candidateFile),f.candidateBytes);
});
test('A blocks changed candidate HEAD or dirty candidate checkout',t=>{
 const f=fixture(t,{candidateHead:'a'.repeat(40)});
 const wrongHead=deriveNativeAfterPreview({dataRoot:f.data,candidateRoot:f.candidateRoot,candidateSourceSha:candidateSha,files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(wrongHead.code,'NATIVE_AFTER_CANDIDATE_HEAD_STOP');
 const g=fixture(t,{dirty:' M scripts/pc-writer/run-local.mjs'});
 const dirty=deriveNativeAfterPreview({dataRoot:g.data,candidateRoot:g.candidateRoot,candidateSourceSha:candidateSha,files:g.files,strictWindowsRoots:false,runGit:g.runGit});
 assert.equal(dirty.code,'NATIVE_AFTER_CANDIDATE_DIRTY_STOP');
});
test('A rejects duplicate insertion and Native inventory drift',t=>{
 const f=fixture(t,{nativeText:'// anchor\n// supplemental insertion\nconst original=1;\n'});
 const duplicate=deriveNativeAfterPreview({dataRoot:f.data,candidateRoot:f.candidateRoot,candidateSourceSha:candidateSha,files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(duplicate.code,'NATIVE_AFTER_PATCH_ALREADY_PRESENT');
 const g=fixture(t);fs.writeFileSync(g.nativeFile,'// changed\n');
 const drift=deriveNativeAfterPreview({dataRoot:g.data,candidateRoot:g.candidateRoot,candidateSourceSha:candidateSha,files:g.files,strictWindowsRoots:false,runGit:g.runGit});
 assert.equal(drift.code,'NATIVE_AFTER_MANIFEST_FILE_DRIFT');
});
test('approval scope pins insertion intent only; candidate digest is derived by A',()=>{
 const manifest={schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',allowOtherPaths:false,files:[{path:target,change:'M',nativeAfter:{insertions:[{anchor:'// anchor',position:'after',text:'// approved\n'}]}}]};
 const bytes=Buffer.from(JSON.stringify(manifest)),expected=hash(bytes);
 const valid=validatePreimageApproval(bytes,{expectedSha256:expected,manifestPath:'approvals/writer-preimage/ionq-supplemental-native-after-20261207.json'});
 assert.deepEqual(valid.files[0].nativeAfter,manifest.files[0].nativeAfter);
 const invalid=structuredClone(manifest);invalid.files[0].nativeAfter.candidateSha256='a'.repeat(64);
 assert.throws(()=>validatePreimageApproval(Buffer.from(JSON.stringify(invalid)),{expectedSha256:hash(Buffer.from(JSON.stringify(invalid))),manifestPath:'approvals/writer-preimage/ionq-supplemental-native-after-20261207.json'}));
});
