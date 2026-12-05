import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {materializePinnedWorktree,inspectStagedRelease,materializeInitialPinnedWorktree,verifyInitialReleaseBytes} from './release-worktree.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const rid='01234567-89ab-4cde-8fab-0123456789ab';
function fixture(t,{dependencies=false}={}){
 // Use the actual created directory, not a host TEMP alias (e.g. Windows 8.3 path).
 const temp=fs.realpathSync.native(fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'zgmini-release-test-')));
 t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));
 const source=path.join(temp,'live'),stage=path.join(temp,'stage'),releaseParent=path.join(temp,'releases'),hooks=path.join(temp,'hooks');
 for(const p of [source,releaseParent,hooks])fs.mkdirSync(p);
 const env={...process.env,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:path.join(temp,'empty-config'),GIT_AUTHOR_NAME:'Fixture',GIT_AUTHOR_EMAIL:'fixture@localhost',GIT_COMMITTER_NAME:'Fixture',GIT_COMMITTER_EMAIL:'fixture@localhost'};
 const gitLive=(...args)=>execFileSync('git',['-c','core.hooksPath='+hooks,'-c','core.autocrlf=false',...args],{env,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 const git=(root,...args)=>gitLive('-C',root,...args);
 git(source,'init','-q','-b','main');
 const name='scripts/pc-writer/local-cycle.mjs';
 const write=(root,bytes)=>{const p=path.join(root,name);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,bytes)};
 if(dependencies){fs.writeFileSync(path.join(source,'package-lock.json'),'{"lockfileVersion":3}\n');fs.writeFileSync(path.join(source,'.gitignore'),'node_modules/\n');}
 write(source,'export const version=1;\n');git(source,'add','.');git(source,'commit','-qm','base');const base=git(source,'rev-parse','HEAD');
 gitLive('clone','-q',source,stage);write(stage,'export const version=2;\n');git(stage,'add','.');git(stage,'commit','-qm','next');
 const sha=git(stage,'rev-parse','HEAD'),sourceRef='refs/heads/writer-b/'+rid;
 git(stage,'update-ref',sourceRef,sha);
 const prepared={sha,preparedTreeOid:git(stage,'rev-parse','HEAD^{tree}'),sourceRef};
 const manifestFiles=[{path:name,afterSha256:hash(fs.readFileSync(path.join(stage,name)))}];
 const phases=[];const input={source,stage,releaseParent,prepared,manifestFiles,git,gitLive,journal:x=>phases.push(x)};
 return {input,phases,base,name,source,stage,releaseParent,git,write};
}
test('real Git checkout pins v2 without changing v1; later live changes cannot change pinned bytes',t=>{
 const f=fixture(t);const out=materializePinnedWorktree(f.input);
 assert.equal(out.status,'SOURCE_STAGED_ONLY');assert.equal(out.activationAllowed,false);assert.equal(f.git(f.source,'rev-parse','HEAD'),f.base);assert.match(fs.readFileSync(path.join(f.source,f.name),'utf8'),/version=1/);
 assert.match(fs.readFileSync(path.join(out.canonicalRoot,f.name),'utf8'),/version=2/);
 f.write(f.source,'export const version=3;\n');f.git(f.source,'add','.');f.git(f.source,'commit','-qm','v3');
 assert.equal(f.git(out.canonicalRoot,'rev-parse','HEAD'),f.input.prepared.sha);assert.match(fs.readFileSync(path.join(out.canonicalRoot,f.name),'utf8'),/version=2/);
 assert.deepEqual(f.phases,['RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED']);
});
test('prepared ref drift refuses before fetch',t=>{const f=fixture(t);f.git(f.stage,'update-ref',f.input.prepared.sourceRef,f.base);assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_PREPARED_DRIFT_STOP'});assert.deepEqual(f.phases,[])});
test('existing destination refuses without overwrite',t=>{const f=fixture(t);const dest=path.join(f.releaseParent,f.input.prepared.sha);fs.mkdirSync(dest);fs.writeFileSync(path.join(dest,'sentinel'),'keep');assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_DEST_EXISTS_STOP'});assert.equal(fs.readFileSync(path.join(dest,'sentinel'),'utf8'),'keep')});
test('manifest byte mismatch leaves staging unactivated and preserves live checkout',t=>{const f=fixture(t);f.input.manifestFiles[0].afterSha256='0'.repeat(64);assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_FILE_READBACK_STOP'});assert.equal(f.git(f.source,'rev-parse','HEAD'),f.base);assert.deepEqual(f.phases,['RELEASE_FETCH_INTENT','RELEASE_FETCHED']);assert.equal(fs.existsSync(path.join(f.releaseParent,f.input.prepared.sha)),true)});
test('existing local ref not overwritten',t=>{const f=fixture(t);f.git(f.source,'update-ref',f.input.prepared.sourceRef,f.base);assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_REF_EXISTS_STOP'});assert.equal(f.git(f.source,'rev-parse',f.input.prepared.sourceRef),f.base)});
test('live dirty file preserved while creating separate worktree',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.source,'unrelated.txt'),'local');const out=materializePinnedWorktree(f.input);assert.equal(out.status,'SOURCE_STAGED_ONLY');assert.equal(fs.readFileSync(path.join(f.source,'unrelated.txt'),'utf8'),'local');assert.equal(fs.existsSync(path.join(out.canonicalRoot,'unrelated.txt')),false)});
test('next release from detached active source preserves both prior checkouts',t=>{
 const f=fixture(t),v2=materializePinnedWorktree(f.input);
 f.write(f.stage,'export const version=3;\n');f.git(f.stage,'add','.');f.git(f.stage,'commit','-qm','v3');
 const sha=f.git(f.stage,'rev-parse','HEAD'),sourceRef='refs/heads/writer-b/11234567-89ab-4cde-8fab-0123456789ab';
 f.git(f.stage,'update-ref',sourceRef,sha);
 const v3=materializePinnedWorktree({...f.input,source:v2.canonicalRoot,repositoryRoot:f.source,prepared:{sha,sourceRef,preparedTreeOid:f.git(f.stage,'rev-parse','HEAD^{tree}')},manifestFiles:[{path:f.name,afterSha256:hash(fs.readFileSync(path.join(f.stage,f.name)))}]});
 assert.equal(f.git(v2.canonicalRoot,'rev-parse','HEAD'),v2.sourceSha);assert.equal(f.git(f.source,'rev-parse','HEAD'),f.base);assert.match(fs.readFileSync(path.join(v3.canonicalRoot,f.name),'utf8'),/version=3/);assert.equal(v3.activationAllowed,false);
});
test('different Git repository rejected before fetch',t=>{const f=fixture(t);assert.throws(()=>materializePinnedWorktree({...f.input,repositoryRoot:f.stage}),{code:'WRITER_RELEASE_REPOSITORY_MISMATCH_STOP'});assert.deepEqual(f.phases,[])});
test('prepared commit parent must match actual active checkout',t=>{const f=fixture(t);f.write(f.source,'export const version=4;\n');f.git(f.source,'add','.');f.git(f.source,'commit','-qm','drift');assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_PARENT_DRIFT_STOP'});assert.deepEqual(f.phases,[])});

function recoveryFixture(t,phaseCount=7){
 const f=fixture(t),journalRoot=path.join(path.dirname(f.source),'journals'),dir=path.join(journalRoot,rid);
 fs.mkdirSync(dir,{recursive:true});
 const manifestSha256='a'.repeat(64),p={schema:'ZGMINI_PC_WRITER_B_LOCAL_OVERLAY_PROVENANCE_V1',mode:'LOCAL_OVERLAY',localOnly:true,requestId:rid,manifestSha:manifestSha256,baseHead:f.base,preparedLocalSha:f.input.prepared.sha,preparedTreeOid:f.input.prepared.preparedTreeOid,localRef:f.input.prepared.sourceRef,fileHashes:f.input.manifestFiles};
 const raw=Buffer.from(JSON.stringify(p)+'\n');fs.writeFileSync(path.join(dir,'provenance.json'),raw);
 const phases=['CLAIMED','CLAIMED','BACKED_UP','STAGED','RELEASE_FETCH_INTENT','RELEASE_FETCHED','RELEASE_SOURCE_STAGED'];
 const journal=path.join(dir,'journal.jsonl');fs.writeFileSync(journal,phases.slice(0,phaseCount).map((phase,i)=>JSON.stringify({[i===0?'status':'phase']:phase})).join('\n')+'\n');
 const args={journalRoot,requestId:rid,manifestSha256,provenanceSha256:hash(raw),repositoryRoot:f.source,releaseParent:f.releaseParent,git:f.git};
 return {...f,args,journal,dir};
}
test('read-only recovery verifies completed checkout even if final stage receipt was lost',t=>{
 const f=recoveryFixture(t,6);materializePinnedWorktree(f.input);const before=fs.readFileSync(f.journal);
 const result=inspectStagedRelease(f.args);assert.equal(result.status,'SOURCE_STAGED_VERIFIED');assert.equal(result.journalStageRecorded,false);assert.equal(result.activationAllowed,false);assert.equal(result.retryAllowed,false);assert.deepEqual(fs.readFileSync(f.journal),before);assert.equal(f.git(f.source,'rev-parse','HEAD'),f.base);
});
test('missing worktree after fetch remains partial, not retryable',t=>{const f=recoveryFixture(t,6);f.input.gitLive('-C',f.source,'fetch','--no-tags','--no-write-fetch-head',f.stage,f.input.prepared.sourceRef+':'+f.input.prepared.sourceRef);const result=inspectStagedRelease(f.args);assert.equal(result.status,'PARTIAL_RELEASE_RETAINED');assert.equal(result.retryAllowed,false);assert.equal(fs.existsSync(path.join(f.releaseParent,f.input.prepared.sha)),false)});
test('wrong provenance digest prevents recovery inspection',t=>{const f=recoveryFixture(t);assert.equal(inspectStagedRelease({...f.args,provenanceSha256:'0'.repeat(64)}).code,'WRITER_RELEASE_RECOVERY_PROVENANCE_STOP')});
test('partial journal line remains unknown',t=>{const f=recoveryFixture(t,6);fs.appendFileSync(f.journal,'{');assert.equal(inspectStagedRelease(f.args).code,'WRITER_RELEASE_RECOVERY_JOURNAL_STOP')});
test('changed worktree file cannot be verified or overwritten',t=>{const f=recoveryFixture(t);const out=materializePinnedWorktree(f.input);f.write(out.canonicalRoot,'export const version=99;\n');const result=inspectStagedRelease(f.args);assert.equal(result.status,'STATE_UNKNOWN');assert.equal(result.code,'WRITER_RELEASE_WORKTREE_DIRTY_STOP');assert.equal(result.retryAllowed,false);assert.match(fs.readFileSync(path.join(out.canonicalRoot,f.name),'utf8'),/version=99/)});
test('same commit in an unrelated clone is not the registered release worktree',t=>{const f=recoveryFixture(t);const ref=f.input.prepared.sourceRef;f.input.gitLive('-C',f.source,'fetch','--no-tags','--no-write-fetch-head',f.stage,ref+':'+ref);const dest=path.join(f.releaseParent,f.input.prepared.sha);f.input.gitLive('clone','-q',f.stage,dest);f.git(dest,'checkout','--detach',f.input.prepared.sha);assert.equal(inspectStagedRelease(f.args).code,'WRITER_RELEASE_WORKTREE_READBACK_STOP')});

function dependencyFixture(t){
 const f=fixture(t,{dependencies:true}),relative='node_modules/fixture-package/index.mjs',pkg=path.join(f.source,'node_modules','fixture-package');
 fs.mkdirSync(pkg,{recursive:true});fs.writeFileSync(path.join(pkg,'package.json'),'{"name":"fixture-package","type":"module","exports":"./index.mjs"}');fs.writeFileSync(path.join(pkg,'index.mjs'),'export default 42;\n');
 const m={schema:'ZGMINI_CORE_RELEASE_DEPENDENCIES_V1',sourceSha:f.base,releaseSha:f.input.prepared.sha,lockfileSha256:hash(fs.readFileSync(path.join(f.source,'package-lock.json'))),entrypoints:[relative],files:['node_modules/fixture-package/package.json',relative].map(p=>{const b=fs.readFileSync(path.join(f.source,p));return {path:p,size:b.length,sha256:hash(b)};})};
 const bind=()=>{const manifestBytes=Buffer.from(JSON.stringify(m));f.input.runtimeDependencies={manifestBytes,manifestSha256:hash(manifestBytes)};};bind();return {...f,m,bind,relative};
}
test('approved dependencies copied into actual release and isolated from subsequent live changes',t=>{
 const f=dependencyFixture(t),out=materializePinnedWorktree(f.input);
 assert.equal(out.runtimeDependencies.status,'APPROVED_DEPENDENCY_BYTES_STAGED');assert.equal(out.runtimeDependencies.files,2);assert.equal(out.runtimeDependencies.closureVerified,false);assert.equal(out.activationAllowed,false);
 fs.writeFileSync(path.join(f.source,f.relative),'export default 99;\n');
 const run=root=>execFileSync(process.execPath,['--input-type=module','-e',"import n from 'fixture-package'; console.log(n)"],{cwd:root,encoding:'utf8'}).trim();
 assert.equal(run(out.canonicalRoot),'42');assert.equal(run(f.source),'99');
 assert.equal(fs.statSync(path.join(out.canonicalRoot,f.relative)).nlink,1);
});
test('missing required dependency fails without copying other package files',t=>{const f=dependencyFixture(t);fs.unlinkSync(path.join(f.source,f.relative));assert.throws(()=>materializePinnedWorktree(f.input),{code:'ENOENT'});assert.equal(fs.existsSync(path.join(f.releaseParent,f.input.prepared.sha,'node_modules')),false)});
test('wrong lockfile fails before package copying',t=>{const f=dependencyFixture(t);f.m.lockfileSha256='0'.repeat(64);f.bind();assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_DEPENDENCY_LOCKFILE_STOP'});assert.equal(fs.existsSync(path.join(f.releaseParent,f.input.prepared.sha,'node_modules')),false)});
test('manifest mismatch and case collision cannot copy files',t=>{const f=dependencyFixture(t);f.m.files.push({...f.m.files[1],path:f.relative.toUpperCase().replace('NODE_MODULES','node_modules')});f.bind();assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_DEPENDENCY_SCOPE_STOP'})});
test('unapproved manifest bytes do not permit package staging',t=>{const f=dependencyFixture(t);f.input.runtimeDependencies.manifestSha256='0'.repeat(64);assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_DEPENDENCY_MANIFEST_STOP'})});
test('package symlink refused without reading or copying linked contents',t=>{const f=dependencyFixture(t);const p=path.join(f.source,f.relative);fs.unlinkSync(p);fs.symlinkSync(path.join(f.source,'package-lock.json'),p);assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_DEPENDENCY_PATH_STOP'});assert.equal(fs.existsSync(path.join(f.releaseParent,f.input.prepared.sha,'node_modules')),false)});
test('dependency byte mismatch never records complete source stage',t=>{const f=dependencyFixture(t);f.m.files[1].sha256='0'.repeat(64);f.bind();assert.throws(()=>materializePinnedWorktree(f.input),{code:'WRITER_RELEASE_DEPENDENCY_HASH_STOP'});assert.equal(f.phases.at(-1),'RELEASE_FETCHED');assert.equal(f.git(f.source,'rev-parse','HEAD'),f.base)});

function initialFixture(t,{dependencies=false}={}){
 const f=dependencies?dependencyFixture(t):fixture(t);
 const initial={sourceSha:f.base,treeOid:f.git(f.source,'rev-parse','HEAD^{tree}')};
 const input={source:f.source,releaseParent:f.releaseParent,initial,manifestFiles:[{path:f.name,afterSha256:hash(fs.readFileSync(path.join(f.source,f.name)))}],git:f.git,gitLive:f.input.gitLive,journal:x=>f.phases.push(x)};
 if(dependencies){
  f.m.releaseSha=f.base;
  const manifestBytes=Buffer.from(JSON.stringify(f.m));
  input.runtimeDependencies={manifestBytes,manifestSha256:hash(manifestBytes)};
 }
 return {...f,input,initial};
}
test('initial approved release stages same source without fetch, branch switch or new commit',t=>{
 const f=initialFixture(t),branch=f.git(f.source,'rev-parse','--abbrev-ref','HEAD');
 const out=materializeInitialPinnedWorktree(f.input);
 assert.equal(out.sourceSha,f.base);
 assert.equal(out.treeOid,f.initial.treeOid);
 assert.equal(out.activationAllowed,false);
 assert.equal(f.git(out.canonicalRoot,'rev-parse','--abbrev-ref','HEAD'),'HEAD');
 assert.equal(f.git(f.source,'rev-parse','HEAD'),f.base);
 assert.equal(f.git(f.source,'rev-parse','--abbrev-ref','HEAD'),branch);
 assert.deepEqual(f.phases,['RELEASE_BOOTSTRAP_STAGE_INTENT','RELEASE_SOURCE_STAGED']);
 assert.match(fs.readFileSync(path.join(out.canonicalRoot,f.name),'utf8'),/version=1/);
 f.write(f.source,'export const version=3;\n');
 f.git(f.source,'add','.');f.git(f.source,'commit','-qm','later');
 assert.match(fs.readFileSync(path.join(out.canonicalRoot,f.name),'utf8'),/version=1/);
});
test('initial release refuses dirty or changed original before staging intent',t=>{
 const f=initialFixture(t);
 f.write(f.source,'export const version=99;\n');
 assert.throws(()=>materializeInitialPinnedWorktree(f.input),{code:'WRITER_RELEASE_BOOTSTRAP_PREIMAGE_STOP'});
 f.git(f.source,'add','.');f.git(f.source,'commit','-qm','changed');
 assert.throws(()=>materializeInitialPinnedWorktree(f.input),{code:'WRITER_RELEASE_BOOTSTRAP_PREIMAGE_STOP'});
 assert.deepEqual(f.phases,[]);
});
test('initial release requires exact approved file bytes before staging',t=>{
 const f=initialFixture(t);f.input.manifestFiles[0].afterSha256='0'.repeat(64);
 assert.throws(()=>materializeInitialPinnedWorktree(f.input),{code:'WRITER_RELEASE_FILE_READBACK_STOP'});
 assert.deepEqual(f.phases,[]);
});
test('initial release existing destination is retained without replay',t=>{
 const f=initialFixture(t),out=materializeInitialPinnedWorktree(f.input);
 const prior=[...f.phases];
 assert.throws(()=>materializeInitialPinnedWorktree(f.input),{code:'WRITER_RELEASE_DEST_EXISTS_STOP'});
 assert.deepEqual(f.phases,prior);
 assert.equal(f.git(out.canonicalRoot,'rev-parse','HEAD'),f.base);
});
test('initial release approved package bytes are independently staged, not a closure or activation claim',t=>{
 const f=initialFixture(t,{dependencies:true}),out=materializeInitialPinnedWorktree(f.input);
 assert.equal(out.runtimeDependencies.files,2);
 assert.equal(out.runtimeDependencies.closureVerified,false);
 assert.equal(out.activationAllowed,false);
 fs.writeFileSync(path.join(f.source,f.relative),'export default 99;\n');
 assert.match(fs.readFileSync(path.join(out.canonicalRoot,f.relative),'utf8'),/42/);
 assert.equal(fs.statSync(path.join(out.canonicalRoot,f.relative)).nlink,1);
});

test('initial release CAS recheck reads exact staged bytes after live source changes',t=>{
 const f=initialFixture(t),out=materializeInitialPinnedWorktree(f.input);
 f.write(f.source,'export const version=3;\n');
 assert.deepEqual(verifyInitialReleaseBytes(f.input),{status:'APPROVED_STAGED_BYTES_VERIFIED',sourceSha:f.base,files:1});
 f.write(out.canonicalRoot,'export const version=9;\n');
 assert.throws(()=>verifyInitialReleaseBytes(f.input),{code:'WRITER_RELEASE_FILE_READBACK_STOP'});
});
test('initial release CAS recheck rejects a same-byte hardlink to mutable original',t=>{
 const f=initialFixture(t),out=materializeInitialPinnedWorktree(f.input);
 const dest=path.join(out.canonicalRoot,f.name),src=path.join(f.source,f.name);
 fs.unlinkSync(dest);fs.linkSync(src,dest);
 assert.throws(()=>verifyInitialReleaseBytes(f.input),{code:'WRITER_RELEASE_FILE_READBACK_STOP'});
});
test('initial release CAS recheck rejects a replaced SHA directory with a junction',t=>{
 const f=initialFixture(t),out=materializeInitialPinnedWorktree(f.input);
 const moved=out.canonicalRoot+'-retained';
 fs.renameSync(out.canonicalRoot,moved);
 fs.symlinkSync(moved,out.canonicalRoot,process.platform==='win32'?'junction':'dir');
 assert.throws(()=>verifyInitialReleaseBytes(f.input),{code:'WRITER_RELEASE_ROOT_STOP'});
});
