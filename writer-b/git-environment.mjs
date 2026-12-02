// Git subprocesses must be scoped to the explicit -C repository. Actions,
// Runner services and nested tools can inherit GIT_* overrides that redirect
// Git to another worktree/index or inject transient config.
const SAFE_OPERATION_OVERRIDES=new Set([
 'GIT_AUTHOR_NAME','GIT_AUTHOR_EMAIL','GIT_AUTHOR_DATE',
 'GIT_COMMITTER_NAME','GIT_COMMITTER_EMAIL','GIT_COMMITTER_DATE'
]);
export function isolatedGitEnvironment(source=process.env,overrides={}){
 const env={...source};
 for(const key of Object.keys(env)){
  if(/^GIT_/i.test(key))delete env[key];
 }
 for(const [key,value] of Object.entries(overrides)){
  if(!SAFE_OPERATION_OVERRIDES.has(key)||typeof value!=='string'){
   throw Object.assign(new Error('WRITER_B_GIT_ENV_OVERRIDE_STOP'),{
    code:'WRITER_B_GIT_ENV_OVERRIDE_STOP'
   });
  }
  env[key]=value;
 }
 return Object.freeze({
  ...env,
  GIT_CONFIG_NOSYSTEM:'1',
  GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',
  GIT_TERMINAL_PROMPT:'0',
  GIT_OPTIONAL_LOCKS:'0',
  GIT_NO_REPLACE_OBJECTS:'1'
 });
}
