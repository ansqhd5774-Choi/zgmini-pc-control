// Audit all active Action refs against exact upstream action.yml runs.using proofs; unknown remote refs fail closed.
// Verified Node24 manifests: checkout blob 5b0524f730db83f9513c18ab31a6c086c7239076;
// setup-node blob fbc851b6e56c64db8ad81b50878c5cfe4531505d;
// upload-artifact blob 28f04cc696830ad0609506e0888d8b3b83d5d616.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export const OBSOLETE_NODE20_ACTION_REFS = Object.freeze({
  'actions/checkout': '11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node': '49933ea5288caeca8642d1e84afbd3f7d6820020',
  'actions/upload-artifact': 'ea165f8d65b6e75b540449e92b4886f43607fa02',
});
// The upstream checkout action.yml at this immutable commit declares runs.using: node20.
export const ADDITIONAL_NODE20_ACTION_REFS = Object.freeze({
  'actions/checkout': '11bd71901bbe5b1630ceea73d27597364c9af683',
});
export const REVIEWED_NODE24_ACTION_REFS = Object.freeze({
  'actions/checkout': '3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node': 'a0853c24544627f65ddf259abe73b1d18a591444',
  'actions/upload-artifact': 'b7c566a772e6b6bfb58ed0dc250532a479d7789f',
});
const SHA40 = /^[0-9a-f]{40}$/i;
const USES = /^\s*-\s*uses:\s*(['"]?)([^\s#'"]+)\1(?:\s+#.*)?\s*$/;
const JOB_USES = /^\s*uses:\s*(['"]?)([^\s#'"]+)\1(?:\s+#.*)?\s*$/;

export function classifyActionReference(reference) {
  if (reference.startsWith('./') || reference.startsWith('docker://'))
    return {kind:'local-or-docker', status:'NOT_JAVASCRIPT_ACTION_MANIFEST_VERIFIED'};
  if (reference.includes('$'+'{{'))
    return {kind:'expression', status:'DYNAMIC_REF_REVIEW_REQUIRED'};
  const at = reference.lastIndexOf('@');
  if (at < 1) return {kind:'unknown',status:'UNRESOLVED_ACTION_REFERENCE'};
  const name = reference.slice(0,at);
  const pin = reference.slice(at+1);
  const immutable = SHA40.test(pin);
  if (OBSOLETE_NODE20_ACTION_REFS[name] === pin || ADDITIONAL_NODE20_ACTION_REFS[name] === pin)
    return {kind:'remote',name,pin,immutable,status:'BLOCKED_KNOWN_NODE20_PIN'};
  if (REVIEWED_NODE24_ACTION_REFS[name] === pin)
    return {kind:'remote',name,pin,immutable,status:'REVIEWED_NODE24_PIN'};
  return {kind:'remote',name,pin,immutable,status:
    immutable?'RUNTIME_METADATA_UNVERIFIED':'MUTABLE_PIN_AND_RUNTIME_UNVERIFIED'};
}

export function scanWorkflowActionReferences(source,file) {
  return source.replace(/\r\n/g,'\n').split('\n').flatMap((line,i)=>{
    if (/^\s*#/.test(line)) return [];
    const match = line.match(USES)||line.match(JOB_USES);
    if (!match) {
      if (/^\s*(?:-\s*)?uses:/.test(line))
        return [{file,line:i+1,reference:null,status:'UNPARSEABLE_USES_REVIEW_REQUIRED',kind:'unresolved'}];
      return [];
    }
    return [{file,line:i+1,reference:match[2],...classifyActionReference(match[2])}];
  });
}

export function inventoryWorkflowActions(directory=new URL('../.github/workflows/',import.meta.url)) {
  const names=fs.readdirSync(directory).filter(x=>/\.ya?ml$/i.test(x)).sort();
  const rows=names.flatMap(name=>
    scanWorkflowActionReferences(fs.readFileSync(new URL(name,directory),'utf8'),name));
  return {files:names.length, references:rows.length, rows,
    blocked:rows.filter(x=>x.status==='BLOCKED_KNOWN_NODE20_PIN'),
    unsafe:rows.filter(x=>['BLOCKED_KNOWN_NODE20_PIN','UNPARSEABLE_USES_REVIEW_REQUIRED','DYNAMIC_REF_REVIEW_REQUIRED','UNRESOLVED_ACTION_REFERENCE'].includes(x.status)),
    needsReview:rows.filter(x=>!['REVIEWED_NODE24_PIN','NOT_JAVASCRIPT_ACTION_MANIFEST_VERIFIED'].includes(x.status))};
}

// The dedicated audit and local invocations remain full-repository checks.
// For an exact ordinary Intake PR diff, scope this literal Action-reference
// audit to changed workflow definitions, not arbitrary application paths.
// Local action definitions and the audit implementation/contract itself
// retain full coverage. Other source files still run their existing suites.
export function runtimeAuditScope(changedPaths) {
  if (!Array.isArray(changedPaths) || changedPaths.length===0) return null;
  const affected=new Set();
  for (const file of changedPaths) {
    if (typeof file!=='string'||!file||file.includes('\\')||file.startsWith('/')||
        file.split('/').some(part=>!part||part==='.'||part==='..')) return null;
    const match=/^\.github\/workflows\/([A-Za-z0-9_.-]+\.ya?ml)$/.exec(file);
    if (match) { affected.add(match[1]); continue; }
    if (file.startsWith('.github/')||
        file==='tools/workflow-action-runtime-inventory.mjs'||
        file==='tests/public-migration-job-inventory.test.mjs'||
        file==='tests/single-operating-pc.test.mjs'||
        /(?:^|\/)(?:package(?:-lock)?\.json|action\.ya?ml)$/.test(file)) return null;
    // An ordinary source/document change cannot alter the literal remote
    // Action references in an unchanged workflow. No filename registration.
  }
  return affected;
}
export function resolveRuntimeAuditScope({env=process.env,readEvent=filename=>JSON.parse(fs.readFileSync(filename,'utf8')),git=args=>execFileSync('git',args,{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8',timeout:5000,maxBuffer:4*1024*1024})}={}) {
  try {
    if (env.GITHUB_ACTIONS!=='true'||env.GITHUB_EVENT_NAME!=='pull_request'||
        env.GITHUB_WORKFLOW!=='Intake focused regression'||env.GITHUB_JOB!=='regression') return null;
    const e=readEvent(env.GITHUB_EVENT_PATH),p=e.pull_request;
    const base=p?.base?.sha,head=p?.head?.sha;
    if(e.repository?.id!==1442936296||p?.base?.repo?.id!==1442936296||
       p?.head?.repo?.id!==1442936296||p.base.ref!=='main'||
       !SHA40.test(base??'')||!SHA40.test(head??'')) return null;
    const checkout=git(['rev-parse','HEAD']).trim();
    if(!SHA40.test(checkout)||checkout!==env.GITHUB_SHA) return null;
    // Default Intake checkout is the synthetic PR merge commit. Require its
    // exact parents, or an exact head with a verified base ancestor.
    if(checkout!==head){
      const parents=git(['rev-list','--parents','-n','1',checkout]).trim().split(/\s+/);
      if(parents.length!==3||parents[0]!==checkout||parents[1]!==base||parents[2]!==head)return null;
    }else if(git(['merge-base',base,head]).trim()!==base)return null;
    const raw=git(['diff','--name-only','--no-renames','-z',base,checkout,'--']);
    if(!raw.endsWith('\0'))return null;
    return runtimeAuditScope(raw.slice(0,-1).split('\0'));
  }catch{return null;}
}
export function scopedRuntimeFindings(inventory,affected) {
  if(affected===null)return {...inventory,independent:[]};
  // A changed caller can introduce an existing reusable workflow's refs.
  // Follow local reusable-workflow edges transitively; cycles terminate.
  const scope=new Set(affected),queue=[...scope];
  while(queue.length){
    const file=queue.pop();
    for(const row of inventory.rows){
      if(row.file!==file||typeof row.reference!=='string')continue;
      const callee=/^\.\/\.github\/workflows\/([A-Za-z0-9_.-]+\.ya?ml)$/.exec(row.reference)?.[1];
      if(callee&&!scope.has(callee)){scope.add(callee);queue.push(callee);}
    }
  }
  const relevant=rows=>rows.filter(row=>scope.has(row.file));
  return {...inventory,blocked:relevant(inventory.blocked),unsafe:relevant(inventory.unsafe),
    needsReview:relevant(inventory.needsReview),
    independent:inventory.needsReview.filter(row=>!scope.has(row.file))};
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=inventoryWorkflowActions();
  process.stdout.write(JSON.stringify(result)+'\n');
  if (result.needsReview.length) process.exitCode=1;
}
