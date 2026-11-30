// Fixed local Owner B transaction. No Native-policy/ACL/admin transition.
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {SINGLE_PC_WRITER as FIXED,authorizeSinglePcWriterOwner,sha256} from './contract.mjs';
import {makeWindowsBAdapter} from './windows-adapter.mjs';
import {performWriterBInstall,verifyWriterBPreimage,verifyWriterBCandidate} from './installer.mjs';
import {isolatedGitEnvironment} from './git-environment.mjs';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const root=fileURLToPath(new URL('../',import.meta.url));
const need=(yes,code)=>{if(!yes)throw Object.assign(new Error(code),{code});};
export function validateLocalSinglePcContext({platform,hostname,env}){
 need(platform==='win32'&&hostname.toUpperCase()==='PC'&&
  !env.GITHUB_ACTIONS&&!env.RUNNER_NAME&&!env.GITHUB_RUN_ID,
  'WRITER_B_SINGLE_PC_LOCAL_OPERATOR_STOP');
}
function run(binary,args,{git=false}={}){
 const r=spawnSync(binary,args,{cwd:root,windowsHide:true,shell:false,
  encoding:'utf8',timeout:30000,maxBuffer:2_000_000,
  env:git?isolatedGitEnvironment(process.env):process.env});
 need(r.status===0&&!r.error,'WRITER_B_SINGLE_PC_EVIDENCE_COMMAND_STOP');
 return r.stdout.trim();
}
const api=route=>JSON.parse(run('gh',['api',route]));
export async function main(args=process.argv.slice(2)){
 validateLocalSinglePcContext({platform:process.platform,hostname:os.hostname(),env:process.env});
 need(args.length===3&&['--preflight','--execute'].includes(args[0])&&
  /^[1-9][0-9]{0,8}$/.test(args[1])&&path.isAbsolute(args[2]),
  'WRITER_B_SINGLE_PC_ARGUMENT_STOP');
 const [mode,number,candidateRoot]=args;
 const head=run('git',['rev-parse','HEAD'],{git:true});
 const main=api(`repos/${REPO}/branches/main`).commit.sha;
 need(head===main,'WRITER_B_SINGLE_PC_MAIN_SOURCE_STOP');
 need(run('git',['status','--porcelain=v1','--untracked-files=all'],{git:true})==='',
  'WRITER_B_SINGLE_PC_CONTROL_DIRTY_STOP');
 // Read canonical reviewed approval bytes, never a caller-supplied JSON file.
 const bytes=Buffer.from(run('git',['cat-file','blob',`HEAD:${FIXED.manifestPath}`],{git:true})+'\n');
 need(sha256(bytes)===FIXED.manifestSha256,'WRITER_B_SINGLE_PC_APPROVAL_BYTES_STOP');
 const repository=api(`repos/${REPO}`),identity=api('user'),issue=api(`repos/${REPO}/issues/${number}`);
 const auth=authorizeSinglePcWriterOwner({repository,identity,issue,controlSha:head,manifestBytes:bytes});
 const io=makeWindowsBAdapter(auth,{candidateRoot,controlRoot:root});
 if(mode==='--preflight'){
  verifyWriterBPreimage(auth.manifest,await io.readPcPreimage());
  verifyWriterBCandidate(auth.manifest,await io.readCandidate());
  const result={schema:'ZGMINI_SINGLE_PC_WRITER_RESULT_V1',status:'PREFLIGHT_PASS',
   requestId:auth.requestId,issueNumber:auth.issueNumber,controlSha:head,
   manifestSha256:auth.manifestSha256,operationalWrites:0};
  console.log(JSON.stringify(result));return result;
 }
 const result=await performWriterBInstall(auth,io);
 const output={schema:'ZGMINI_SINGLE_PC_WRITER_RESULT_V1',requestId:auth.requestId,
  issueNumber:auth.issueNumber,controlSha:head,manifestSha256:auth.manifestSha256,result};
 console.log(JSON.stringify(output));
 if(result.status!=='WRITER_B_INSTALLED_VERIFIED')process.exitCode=1;
 return output;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{await main();}catch(e){console.log(JSON.stringify({status:'WRITER_B_SINGLE_PC_SETUP_STOP',
  code:/^WRITER_B_[A-Z0-9_]+$/.test(e.code??'')?e.code:'WRITER_B_SINGLE_PC_UNEXPECTED_STOP',
  ...(e.preimageCheck?{preimageCheck:e.preimageCheck}:{})}));process.exitCode=1;}
}
