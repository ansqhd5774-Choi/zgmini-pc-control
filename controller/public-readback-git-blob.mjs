import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { isAbsolute } from 'node:path';
const run = promisify(execFile);
const allowed = new Set([
  'controller/specs/public-readback/consumption-v1.json',
  'controller/specs/public-readback/employment-v1.json',
]);
// gitBinary and repoRoot must be resolved by the existing trusted controller
// checkout mechanism. This reader does not establish source approval.
export function createPublicReadbackGitReader({ gitBinary, repoRoot }) {
  if (!isAbsolute(gitBinary) || !isAbsolute(repoRoot)) throw new Error('INVALID_GIT_CONTEXT');
  // Do not inherit Git repository, object, config or transport overrides.
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([key]) => !/^GIT_/i.test(key)));
  Object.assign(env,{GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0',
    GIT_NO_LAZY_FETCH:'1',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',
    GIT_ALLOW_PROTOCOL:''});
  const git = async (args, maxBuffer=65536) => (await run(gitBinary,
    ['--no-replace-objects','-C',repoRoot,...args],
    {encoding:'buffer',maxBuffer,timeout:5000,windowsHide:true,env})).stdout;
  return async ({sourceSha,path,maxBytes}) => {
    if (typeof sourceSha !== 'string' || !/^[0-9a-f]{40}$/.test(sourceSha) ||
        !allowed.has(path) || maxBytes !== 16384) throw new Error('INVALID_BLOB_REQUEST');
    const type = (await git(['cat-file','-t',sourceSha])).toString('ascii').trim();
    if (type !== 'commit') throw new Error('INVALID_SOURCE_TYPE');
    const entry = (await git(['ls-tree','-z',sourceSha,'--',path])).toString('utf8');
    const match = /^(100644|100755) blob ([0-9a-f]{40})\t([^\0]+)\0$/.exec(entry);
    if (!match || match[3] !== path) throw new Error('INVALID_BLOB_ENTRY');
    const size = (await git(['cat-file','-s',match[2]])).toString('ascii').trim();
    if (!/^[0-9]+$/.test(size) || Number(size)>maxBytes) throw new Error('INVALID_BLOB_SIZE');
    const bytes = await git(['cat-file','blob',match[2]],maxBytes);
    if (bytes.length !== Number(size)) throw new Error('BLOB_SIZE_MISMATCH');
    return bytes;
  };
}
