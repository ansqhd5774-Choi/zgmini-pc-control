// Git subprocesses must be scoped to the explicit -C repository. Actions,
// Runner services and nested tools can inherit GIT_* overrides that redirect
// Git to another worktree/index or inject transient config.
export function isolatedGitEnvironment(source=process.env){
 const env={...source};
 for(const key of Object.keys(env)){
  if(/^GIT_/i.test(key))delete env[key];
 }
 return Object.freeze({
  ...env,
  GIT_CONFIG_NOSYSTEM:'1',
  GIT_TERMINAL_PROMPT:'0',
  GIT_OPTIONAL_LOCKS:'0',
  GIT_NO_REPLACE_OBJECTS:'1'
 });
}
