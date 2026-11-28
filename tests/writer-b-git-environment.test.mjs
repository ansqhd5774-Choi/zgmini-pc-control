import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {isolatedGitEnvironment} from '../writer-b/git-environment.mjs';

test('Git checkout and global config cannot be redirected by inherited GIT variables',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'writer-b-git-env-platform-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const candidate=path.join(root,'candidate'),other=path.join(root,'other');
 fs.mkdirSync(candidate);fs.mkdirSync(other);
 const clean=isolatedGitEnvironment(process.env);
 const git=(env,args)=>execFileSync('git',args,{env,encoding:'utf8',windowsHide:true}).trim();
 git(clean,['init','-q',candidate]);
 git(clean,['init','-q',other]);
 git(clean,['-C',candidate,'-c','user.name=Fixture','-c',
  'user.email=fixture@example.invalid','commit','--allow-empty','-m','candidate']);
 const expected=git(clean,['-C',candidate,'rev-parse','HEAD']);
 const rogueGlobal=path.join(root,'rogue.gitconfig');
 fs.writeFileSync(rogueGlobal,'[core]'+String.fromCharCode(10)+'    worktree = '+other.split(path.sep).join('/')+String.fromCharCode(10));
 const poisoned=isolatedGitEnvironment({
  ...process.env,
  GIT_DIR:path.join(other,'.git'),
  GIT_WORK_TREE:other,
  GIT_INDEX_FILE:path.join(other,'.git','index'),
  GIT_COMMON_DIR:path.join(other,'.git'),
  GIT_OBJECT_DIRECTORY:path.join(other,'.git','objects'),
  GIT_CONFIG_GLOBAL:rogueGlobal,
  GIT_CONFIG_COUNT:'1',
  GIT_CONFIG_KEY_0:'core.worktree',
  GIT_CONFIG_VALUE_0:other
 });
 assert.equal(poisoned.GIT_CONFIG_GLOBAL,process.platform==='win32'?'NUL':'/dev/null');
 assert.equal(git(poisoned,['-C',candidate,'rev-parse','HEAD']),expected);
 assert.equal(path.resolve(git(poisoned,['-C',candidate,'rev-parse','--show-toplevel'])).toLowerCase(),
  fs.realpathSync.native(candidate).toLowerCase());
 assert.equal(git(poisoned,['-C',candidate,'status','--porcelain=v1','--untracked-files=all']),'');
});

test('only explicit Git commit identity overrides survive isolation',()=>{
 const env=isolatedGitEnvironment(process.env,{
  GIT_AUTHOR_NAME:'ZGMINI Approved Writer B',
  GIT_AUTHOR_EMAIL:'writer-b@localhost',
  GIT_COMMITTER_NAME:'ZGMINI Approved Writer B',
  GIT_COMMITTER_EMAIL:'writer-b@localhost'
 });
 assert.equal(env.GIT_AUTHOR_NAME,'ZGMINI Approved Writer B');
 assert.equal(env.GIT_COMMITTER_EMAIL,'writer-b@localhost');
 assert.throws(()=>isolatedGitEnvironment(process.env,{GIT_DIR:'bad'}),
  {code:'WRITER_B_GIT_ENV_OVERRIDE_STOP'});
});
