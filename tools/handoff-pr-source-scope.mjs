// #5374: scope only the existing hosted Handoff source checks.
// A missing or uncertain comparison never suppresses the original suite.
import {readFileSync,appendFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const REPO='ansqhd5774-Choi/zgmini-pc-control';
const REPO_ID=1442936296;
const SHA=/^[a-f0-9]{40}$/;
const REPORTS=new Set([
  'docs/CI_FAILURE_LEDGER_20261129.md',
  'docs/CI_R1_R2_FINAL_LIST_20261126.md'
]);
// This standalone fixture is exercised by both existing Intake and Windows
// Maintenance Preflight source CI. Neither Handoff test group executes it.
// Do not generalize to tests/**, shared fixtures or any production file.
const INDEPENDENT_TEST='tests/maintenance-preflight-readonly.test.mjs';
const FULL='FULL_EXISTING', NA='NOT_APPLICABLE', INDEPENDENT='INDEPENDENT_TEST_ONLY';

// Exact, bounded immutable comparison. Do not infer safety from extensions,
// missing files, divergent history, truncated listings, additions or renames.
export function handoffScope(comparison,base,head,independentCoverage=false){
  if(!SHA.test(base??'')||!SHA.test(head??'')||base===head)return FULL;
  const c=comparison;
  if(c?.status!=='ahead'||c.base_commit?.sha!==base||
     c.merge_base_commit?.sha!==base||c.behind_by!==0||
     !Number.isSafeInteger(c.total_commits)||c.total_commits<1||
     c.total_commits>100||c.ahead_by!==c.total_commits||
     !Array.isArray(c.commits)||c.commits.length!==c.total_commits||
     c.commits.at(-1)?.sha!==head||
     !Array.isArray(c.files)||c.files.length<1||
     c.files.length>REPORTS.size)return FULL;
  const names=new Set();
  for(const f of c.files){
    if(!(REPORTS.has(f?.filename)||f?.filename===INDEPENDENT_TEST)||f.status!=='modified'||
       f.previous_filename!==undefined||names.has(f.filename))return FULL;
    names.add(f.filename);
  }
  if(names.has(INDEPENDENT_TEST))return names.size===1&&independentCoverage===true?INDEPENDENT:FULL;
  return NA;
}

export async function resolveHandoffScope({event,checkoutHead,compare,independentCoverage=false}={}){
  try{
    const p=event?.pull_request;
    const base=p?.base?.sha,head=p?.head?.sha;
    if(event?.repository?.id!==REPO_ID||event.repository.full_name!==REPO||
       p?.base?.repo?.id!==REPO_ID||p?.head?.repo?.id!==REPO_ID||
       p.base.ref!=='main'||!SHA.test(base??'')||!SHA.test(head??'')||
       checkoutHead!==head||typeof compare!=='function')return FULL;
    return handoffScope(await compare(base,head),base,head,independentCoverage);
  }catch{return FULL;}
}

// Coverage drift disables the optional optimization; it never fails a PR.
export function hasIndependentCoverage(intake,windows){
  return typeof intake==='string'&&typeof windows==='string'&&
    /^  pull_request:\s*$/m.test(intake)&&
    /name: Run maintenance preflight regression\s*\n\s*run: node --test tests\/maintenance-preflight-readonly\.test\.mjs\s*$/m.test(intake)&&
    /^  pull_request:\s*\n\s*paths:\s*$/m.test(windows)&&
    /- 'tests\/maintenance-preflight-readonly\.test\.mjs'/.test(windows)&&
    /name: Run maintenance preflight source regression on Windows\s*\n\s*run: node --test tests\/maintenance-preflight-readonly\.test\.mjs\s*$/m.test(windows);
}
function readIndependentCoverage(){
  try{
    return hasIndependentCoverage(
      readFileSync(new URL('../.github/workflows/intake-focused-regression.yml',import.meta.url),'utf8'),
      readFileSync(new URL('../.github/workflows/maintenance-preflight-windows-source.yml',import.meta.url),'utf8')
    );
  }catch{return false;}
}

async function main(){
  let mode=FULL;
  try{
    const event=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
    const checkoutHead=execFileSync('git',['rev-parse','HEAD'],{
      encoding:'utf8',timeout:3000,windowsHide:true
    }).trim();
    mode=await resolveHandoffScope({event,checkoutHead,independentCoverage:readIndependentCoverage(),compare:async(base,head)=>{
      const response=await fetch('https://api.github.com/repos/'+REPO+
        '/compare/'+base+'...'+head+'?per_page=100',{
        headers:{Accept:'application/vnd.github+json',
          Authorization:'Bearer '+process.env.GITHUB_TOKEN,
          'X-GitHub-Api-Version':'2022-11-28'},
        redirect:'error',signal:AbortSignal.timeout(5000)
      });
      if(!response.ok)throw Error('comparison unavailable');
      return response.json();
    }});
  }catch{}
  appendFileSync(process.env.GITHUB_OUTPUT,'mode='+mode+'\n');
  console.log('Handoff source scope: '+mode);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await main();
}
