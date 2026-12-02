const SENSITIVE=/(^|\/)(auth|authorization|approval|approvals|secrets?|permissions?|branch-protection|rulesets?)(\/|\.|$)|(^|\/)(controller|receiver|writer-b|pc-install|rollback|signing|provenance)(-|\.|\/)/i;
const AUTH_FILES=new Set(['.github/CODEOWNERS','.github/dependabot.yml']);

function isNonExecutableSupportPath(path) {
  return path.startsWith('docs/') || path.startsWith('tests/') || path.split('/').includes('docs') ||
    path.split('/').includes('__tests__') ||
    /\.(?:test|spec)\.[^.]+$/i.test(path) ||
    /(^|\/)(README|CHANGELOG|CONTRIBUTING)(?:\.[^.]+)?$/i.test(path);
}

export function classifyPullRequestRisk(files, options={}) {
  // Independent review is opt-in only when an active repository rule or a
  // named, pre-existing policy explicitly requires it for this exact PR.
  const independentReviewRequired=options?.existingIndependentReviewRequired===true;
  const normalized=Array.isArray(files)?files.map(f=>typeof f==='string'?f.split(String.fromCharCode(92)).join('/'):f):null;
  if(!Array.isArray(normalized)||files.length===0||files.length>500||
     normalized.some(f=>typeof f!=='string'||!f||f.startsWith('/')||/^[a-z]:/i.test(f)||f.split('/').some(p=>p===''||p==='.'||p==='..')||/[\x00-\x1f\x7f]/.test(f))) {
    return {valid:false,risk:'UNKNOWN',ownerDecisionRequired:false,requiresEvidence:true,advisoryOnly:true,independentReviewRequired,reason:'DIFF_CONTEXT_INVALID'};
  }
  const sensitive=normalized.some(f=>{
    if(isNonExecutableSupportPath(f)) return false;
    return f==='config/operations.json'||SENSITIVE.test(f)||AUTH_FILES.has(f)||
      f.startsWith('ci-approval/')||f.startsWith('approvals/')||
      f.startsWith('controller/')||f.startsWith('sidecar-b/')||
      (f.startsWith('.github/workflows/')&&/(approval|deploy|release|writer|pc-job|controller)/i.test(f));
  });
  return {valid:true,risk:sensitive?'REVIEW_EFFECTS':'ROUTINE',ownerDecisionRequired:false,requiresEffectReview:sensitive,advisoryOnly:true,independentReviewRequired,reason:sensitive?'PATH_HINT_REQUIRES_EFFECT_ASSESSMENT':'NO_SENSITIVE_PATH_HINT'};
}

// Compare evidence must be complete and bound to the exact expected base and head.
// A stale or truncated comparison cannot grant a routine classification.
export function classifyComparedPullRequestRisk(evidence, expected, options={}) {
  const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
  if(!sha(expected?.baseSha)||!sha(expected?.headSha)||
     evidence?.baseSha!==expected.baseSha||evidence?.headSha!==expected.headSha||
     evidence?.complete!==true||!Number.isSafeInteger(evidence?.behindBy)||evidence.behindBy<0||
     !Array.isArray(evidence.files)||evidence.fileCount!==evidence.files.length)
    return classifyPullRequestRisk(null,options);
  const risk=classifyPullRequestRisk(evidence.files,options);
  return {...risk,advisoryOnly:true,baseBehindBy:evidence.behindBy,requiresIntegrationCheck:evidence.behindBy>0};
}

// GitHub compare responses expose at most 300 changed files. At the cap,
// completeness is ambiguous; renamed paths must include both names.
export function classifyGitHubComparison(compare, expected, options={}) {
  const files=compare?.files;
  if(!/^[0-9a-f]{40}$/.test(compare?.merge_base_commit?.sha??'')||compare?.base_commit?.sha!==expected?.baseSha||
     !Array.isArray(files)||files.length>=300||!['ahead','diverged'].includes(compare?.status)||
     (compare.status==='ahead'&&(compare.behind_by!==0||compare.merge_base_commit.sha!==expected.baseSha))||
     (compare.status==='diverged'&&(!(compare.behind_by>0)||compare.merge_base_commit.sha===expected.baseSha))||
     !Array.isArray(compare?.commits)||compare.commits.at(-1)?.sha!==expected?.headSha||
     compare.total_commits!==compare.commits.length||files.some(f=>!f||typeof f.filename!=='string'||(f.status==='renamed'&&typeof f.previous_filename!=='string')))
    return classifyPullRequestRisk(null,options);
  const paths=files.flatMap(f=>f.status==='renamed'?[f.filename,f.previous_filename]:[f.filename]);
  return classifyComparedPullRequestRisk({baseSha:compare.base_commit.sha,headSha:compare.commits.at(-1).sha,complete:true,behindBy:compare.behind_by,fileCount:paths.length,files:paths},expected,options);
}

 // Read-only public API observer; never authorizes or merges a PR.
export async function observePullRequestRisk({repository,number,fetchImpl=globalThis.fetch}={}) {
  const unknown=()=>classifyPullRequestRisk(null);
  if(repository!=='ansqhd5774-Choi/zgmini-pc-control'||!Number.isSafeInteger(number)||number<1)return unknown();
  const root='https://api.github.com/repos/'+repository;
  const get=async path=>{
    const r=await fetchImpl(root+path,{headers:{Accept:'application/vnd.github+json'},redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw new Error('API_READ_FAILED');
    return r.json();
  };
  try {
    const snapshot=async()=>{
      const [pr,main]=await Promise.all([get('/pulls/'+number),get('/branches/main')]);
      if(pr.state!=='open'||pr.base?.ref!=='main'||pr.base?.repo?.full_name!==repository||pr.head?.repo?.full_name!==repository)throw new Error('PR_SCOPE_INVALID');
      return {baseSha:main.commit.sha,headSha:pr.head.sha};
    };
    const expected=await snapshot();
    if(!Object.values(expected).every(s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s)))return unknown();
    const compare=await get('/compare/'+expected.baseSha+'...'+expected.headSha);
    const risk=classifyGitHubComparison(compare,expected);
    let operationsEffects;
    if(risk.valid && compare.files.some(f=>f.filename==='config/operations.json'||f.previous_filename==='config/operations.json')){
      try {
        const readConfig=async sha=>{
          const r=await fetchImpl(root+'/contents/config/operations.json?ref='+sha,{headers:{Accept:'application/vnd.github.raw+json'},redirect:'error',signal:AbortSignal.timeout(10000)});
          if(!r.ok)throw new Error('CONFIG_READ_FAILED');
          return JSON.parse(await r.text());
        };
        const [beforeConfig,afterConfig]=await Promise.all([readConfig(compare.merge_base_commit.sha),readConfig(expected.headSha)]);
        operationsEffects=compareOperationsEffects(beforeConfig,afterConfig);
      } catch {operationsEffects={state:'UNKNOWN',advisoryOnly:true,changes:[]};}
    }
    const after=await snapshot();
    if(after.baseSha!==expected.baseSha||after.headSha!==expected.headSha)return unknown();
    return operationsEffects?{...risk,risk:'REVIEW_EFFECTS',requiresEffectReview:true,operationsEffects}:risk;
  }catch{return unknown();}
}

// Advisory comparison of the actual operations configuration, not execution authority.
// Inputs must be retrieved from the exact compared revisions by the caller.
export function compareOperationsEffects(before, after) {
  const valid=x=>x && typeof x==='object' && !Array.isArray(x) &&
    x.schema==='ZGMINI_PC_OPERATIONS_V1' &&
    Array.isArray(x.allowedActors) && x.allowedActors.every(a=>typeof a==='string') &&
    typeof x.mutationsEnabled==='boolean' &&
    x.operations && typeof x.operations==='object' && !Array.isArray(x.operations) &&
    Object.values(x.operations).every(o=>o && ['A','B','C'].includes(o.grade));
  if(!valid(before)||!valid(after)) return {state:'UNKNOWN',advisoryOnly:true,changes:[]};
  const changes=[];
  for(const actor of after.allowedActors) if(!before.allowedActors.includes(actor)) changes.push('ACTOR_ADDED:'+actor);
  if(!before.mutationsEnabled && after.mutationsEnabled) changes.push('MUTATIONS_ENABLED');
  for(const key of ['controlRepository','sourceRepository']) if(before[key]!==after[key]) changes.push('REPOSITORY_CHANGED:'+key);
  for(const [name,op] of Object.entries(after.operations)){
    const previous=Object.hasOwn(before.operations,name)?before.operations[name]:null;
    if(!previous) changes.push('OPERATION_ADDED:'+name);
    else if(previous.grade!==op.grade) changes.push('OPERATION_GRADE_CHANGED:'+name);
  }
  return {state:changes.length?'AUTHORITY_CHANGE_DETECTED':'NO_LISTED_AUTHORITY_CHANGE',advisoryOnly:true,changes};
}
