// #5374: scope only the existing hosted Handoff source checks.
// A missing or uncertain comparison never suppresses the original suite.
import {readFileSync,appendFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {PUBLIC_INTAKE_REGRESSION} from '../ci-approval/public-completed-run-observe.mjs';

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
     c.files.length>REPORTS.size+1)return FULL;
  const names=new Set();
  for(const f of c.files){
    if(!(REPORTS.has(f?.filename)||f?.filename===INDEPENDENT_TEST)||f.status!=='modified'||
       f.previous_filename!==undefined||names.has(f.filename))return FULL;
    names.add(f.filename);
  }
  // Compose only the already reviewed report and independently covered fixture scopes.
  // Unknown paths and missing companion coverage still execute both existing suites.
  if(names.has(INDEPENDENT_TEST))return independentCoverage===true?INDEPENDENT:FULL;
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
    const comparison=await compare(base,head);
    const candidate=handoffScope(comparison,base,head,true);
    if(candidate!==INDEPENDENT)return candidate;
    const coverage=typeof independentCoverage==='function'?await independentCoverage():independentCoverage;
    return coverage===true?INDEPENDENT:FULL;
  }catch{return FULL;}
}

// Reviewed companion revisions are optional optimization evidence only.
// A changed/missing workflow disables the skip; it cannot reject a PR.
export function hasIndependentCoverage(intakeBlob,windowsBlob){
  return intakeBlob===PUBLIC_INTAKE_REGRESSION.blobSha&&
    windowsBlob==='db0c2955376eb1e9710c93d9dde1b0a319a48b51';
}
function readIndependentCoverage(){
  try{
    const blob=path=>execFileSync('git',['rev-parse','HEAD:'+path],{
      encoding:'utf8',timeout:1000,windowsHide:true
    }).trim();
    return hasIndependentCoverage(
      blob('.github/workflows/intake-focused-regression.yml'),
      blob('.github/workflows/maintenance-preflight-windows-source.yml')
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
    mode=await resolveHandoffScope({event,checkoutHead,independentCoverage:readIndependentCoverage,compare:async(base,head)=>{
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
