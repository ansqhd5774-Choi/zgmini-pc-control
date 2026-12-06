import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {deriveNativeAfterPreview,validateNativeAfterIntent} from './writer-install-preimage-readonly.mjs';
import {validatePreimageApproval} from './preimage-manifest-contract.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const source='269445d29a4f12b58799d5423b88c8429eedc92c';
const candidateSha='4f59579d9ecce263d2b5b67ed9b560da56a3d4f6';
const requestId='19800000-6090-4db6-9c31-202612060001';
function fixture(t){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'native-after-preview-'));t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
 const base=path.join(tmp,'ZGmini'),data=path.join(base,'data'),nativeRoot=path.join(base,'projects','core-releases',source),candidateRoot=path.join(base,'candidate');
 const target='scripts/pc-writer/run-local.mjs',original=Buffer.from('const anchor=1;\nconst unrelated=2;\n'),candidate=Buffer.from('const candidate=3;\n');
 const nativeFile=path.join(nativeRoot,...target.split('/')),candidateFile=path.join(candidateRoot,...target.split('/'));
 fs.mkdirSync(path.dirname(nativeFile),{recursive:true});fs.mkdirSync(path.dirname(candidateFile),{recursive:true});fs.mkdirSync(path.join(data,'pc-writer','writer-b-install-once',requestId),{recursive:true});
 fs.writeFileSync(nativeFile,original);fs.writeFileSync(candidateFile,candidate);
 const selector={requestId,source,manifestSha256:null},manifest={schema:'ZGMINI_NATIVE_CORE_RELEASE_V1',source,root:nativeRoot,files:[{path:target,sha256:hash(original)}]};
 const manifestBytes=Buffer.from(JSON.stringify(manifest));selector.manifestSha256=hash(manifestBytes);
 fs.writeFileSync(path.join(data,'pc-writer','config.json'),JSON.stringify({coreRelease:selector}));
 fs.writeFileSync(path.join(data,'pc-writer','writer-b-install-once',requestId,'core-runtime.json'),manifestBytes);
 const insertions=[{anchor:'const anchor=1;',position:'after',text:'// approved native insertion\n'}];
 const runGit=cwd=>cwd===nativeRoot?source:candidateSha;
 const files=[{path:target,change:'M',nativeAfter:{insertions}}];
 return {data,candidateRoot,nativeRoot,nativeFile,candidateFile,target,original,candidate,manifest,selector,insertions,files,runGit};
}
test('Native AFTER approval accepts insertion intent only and rejects caller-supplied candidate digest',()=>{
 const intent={insertions:[{anchor:'const anchor=1;',position:'after',text:'// approved native insertion\\n'}]};
 assert.equal(validateNativeAfterIntent(intent,{filePath:'scripts/pc-writer/run-local.mjs'}),true);
 assert.equal(validateNativeAfterIntent({...intent,candidateSha256:'a'.repeat(64)},{filePath:'scripts/pc-writer/run-local.mjs'}),false);
 assert.equal(validateNativeAfterIntent({insertions:[]},{filePath:'scripts/pc-writer/run-local.mjs'}),false);
});

test('Native AFTER hash is derived from the exact selected immutable root and candidate source',t=>{
 const f=fixture(t),r=deriveNativeAfterPreview({dataRoot:f.data,candidateSourceSha:candidateSha,files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(r.status,'PASS');assert.equal(r.code,'NATIVE_AFTER_HASH_DERIVED_READONLY');
 const item=r.nativeAfter[0];assert.equal(item.beforeSha256,hash(f.original));assert.equal(item.candidateSha256,hash(f.candidate));
 assert.equal(item.afterSha256,hash(Buffer.from('const anchor=1;\n// approved native insertion\nconst unrelated=2;\n')));
 assert.equal(item.nativeSourceSha,source);assert.equal(item.nativeManifestSha256,f.selector.manifestSha256);
 assert.deepEqual(fs.readFileSync(f.nativeFile),f.original);assert.deepEqual(fs.readFileSync(f.candidateFile),f.candidate);
});
test('Native AFTER preview stops on stale inventory, candidate pin or ambiguous anchor',t=>{
 const f=fixture(t);fs.writeFileSync(f.nativeFile,Buffer.from('const anchor=9;\n'));
 let r=deriveNativeAfterPreview({dataRoot:f.data,candidateSourceSha:candidateSha,files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.notEqual(r.status,'PASS');
 fs.writeFileSync(f.nativeFile,f.original);
 r=deriveNativeAfterPreview({dataRoot:f.data,candidateRoot:f.candidateRoot,candidateSourceSha:'not-a-sha',files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(r.code,'NATIVE_AFTER_ARGUMENTS_STOP');
 const duplicate={...f.files[0],nativeAfter:{candidateSha256:hash(f.candidate),insertions:[{anchor:'const anchor=1;',position:'after',text:'// 1\n'},{anchor:'const anchor=1;',position:'before',text:'// 2\n'}]}};
 r=deriveNativeAfterPreview({dataRoot:f.data,candidateRoot:f.candidateRoot,candidateSourceSha:candidateSha,files:[duplicate],strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(r.status,'STATE_UNKNOWN');
});
test('only approved, bounded insertions can be included in A preimage scope',()=>{
 const manifest={schema:'ZGMINI_WRITER_PREIMAGE_SCOPE_APPROVAL_V1',status:'APPROVED_A_READONLY',scope:'PC_WRITER_APPROVED_SOURCE_PREIMAGE',sourceRoot:'projects/zgmini-earnings-history-pc-release',allowOtherPaths:false,files:[{path:'scripts/pc-writer/run-local.mjs',change:'M',nativeAfter:{insertions:[{anchor:'const anchor=1;',position:'after',text:'// exact patch\n'}]}}]};
 const bytes=Buffer.from(JSON.stringify(manifest)),digest=hash(bytes),pathName='approvals/writer-preimage/ionq-supplemental-20261206.json';
 const result=validatePreimageApproval(bytes,{expectedSha256:digest,manifestPath:pathName});
 assert.deepEqual(result.files[0].nativeAfter,manifest.files[0].nativeAfter);
 const invalid=structuredClone(manifest);invalid.files[0].change='A';
 assert.throws(()=>validatePreimageApproval(Buffer.from(JSON.stringify(invalid)),{expectedSha256:hash(Buffer.from(JSON.stringify(invalid))),manifestPath:pathName}));
});

test('Native AFTER preview refuses an insertion block already present in the selected Core',t=>{
 const f=fixture(t),duplicate=Buffer.from('const anchor=1;\\n// approved native insertion\\nconst unrelated=2;\\n');
 fs.writeFileSync(f.nativeFile,duplicate);
 f.manifest.files[0].sha256=hash(duplicate);
 const manifestBytes=Buffer.from(JSON.stringify(f.manifest));
 f.selector.manifestSha256=hash(manifestBytes);
 fs.writeFileSync(path.join(f.data,'pc-writer','config.json'),JSON.stringify({coreRelease:f.selector}));
 fs.writeFileSync(path.join(f.data,'pc-writer','writer-b-install-once',requestId,'core-runtime.json'),manifestBytes);
 const r=deriveNativeAfterPreview({dataRoot:f.data,candidateSourceSha:candidateSha,files:f.files,strictWindowsRoots:false,runGit:f.runGit});
 assert.equal(r.status,'STATE_UNKNOWN');
 assert.equal(r.code,'NATIVE_AFTER_PATCH_ALREADY_PRESENT');
 assert.deepEqual(fs.readFileSync(f.nativeFile),duplicate);
});
