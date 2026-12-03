// ZGMINI design prototype. No repository/CI/production writes.
// Inputs must be produced by a trusted, SHA-bound Git/ESLint/dependency adapter.
import {createHash} from 'node:crypto';
export const sha256 = text => createHash('sha256').update(text).digest('hex');
const SHA = /^[a-f0-9]{40}$/;
const DIGEST = /^[a-f0-9]{64}$/;
const validPath = p => typeof p === 'string' && p.length > 0 && !p.startsWith('/') && !p.includes('\\') && !p.split('/').some(x=>!x||x==='.'||x==='..');

// Parse only zero-context Git diff hunk coordinates for one non-renamed file.
// Unchanged base/head line pairs are corroborated by exact source text.
export function unchangedLines(baseText, headText, diff) {
 const a=baseText.split('\n'), b=headText.split('\n');
 const map=new Map(); let i=1,j=1;
 const pairUntil=(ei,ej)=>{if(ei-i!==ej-j||ei<i||ej<j)throw Error('DIFF_UNVERIFIED');while(i<ei){if(a[i-1]!==b[j-1])throw Error('DIFF_UNVERIFIED');map.set(j++,i++);}};
 for(const line of diff.split('\n')){
  if(!line.startsWith('@@'))continue;
  const m=/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
  if(!m)throw Error('DIFF_UNVERIFIED');
  const [x,n,y,k]=[+m[1],m[2]===undefined?1:+m[2],+m[3],m[4]===undefined?1:+m[4]];
  pairUntil(x+(n===0?1:0),y+(k===0?1:0));i+=n;j+=k;
  if(i>a.length+1||j>b.length+1)throw Error('DIFF_UNVERIFIED');
 }
 pairUntil(a.length+1,b.length+1);return map;
}
const matchDiag=(a,b)=>a.path===b.path&&a.ruleId===b.ruleId&&a.message===b.message&&a.messageId===b.messageId&&a.severity===b.severity&&a.column===b.column&&a.endColumn===b.endColumn&&a.nodeType===b.nodeType&&a.contextHash===b.contextHash;
const validDiag=d=>d&&validPath(d.path)&&typeof d.message==='string'&&Number.isInteger(d.line)&&d.line>0&&Number.isInteger(d.endLine)&&d.endLine>=d.line&&Number.isInteger(d.column)&&d.column>0&&Number.isInteger(d.endColumn)&&d.endColumn>0&&Number.isInteger(d.scopeStart)&&d.scopeStart>0&&Number.isInteger(d.scopeEnd)&&d.scopeEnd>=d.endLine&&d.scopeStart<=d.line&&DIGEST.test(d.contextHash??'');
// Safe default: no rule can become nonblocking until explicitly reviewed.
// Unknown config, source identity, rename, incomplete context or fatal errors never get waived.
export function lintDecision({head=[],base=[],files=new Map(),identity,approvedRules=new Set(),event='pull_request'}={}){
 const validIdentity=identity&&SHA.test(identity.baseSha??'')&&SHA.test(identity.headSha??'')&&identity.baseSha!==identity.headSha&&DIGEST.test(identity.baseEnvironment??'')&&identity.baseEnvironment===identity.headEnvironment&&identity.complete===true;
 const remaining=new Set(base.map((_,i)=>i));const blocking=[],legacy=[],warnings=[];
 for(const d of head){
  if(d?.severity===1&&!d.fatal){warnings.push(d);continue;}
  if(!validIdentity||!validDiag(d)||d.fatal||d.severity!==2||!(event==='pull_request'||(event==='push'&&identity.pushDiffVerified===true))||!approvedRules.has(d.ruleId)){blocking.push(d);continue;}
  const f=files.get(d.path);if(!f||f.kind!=='modified'||f.contextVerified!==true){blocking.push(d);continue;}
  let map;try{map=unchangedLines(f.baseText,f.headText,f.diff);}catch{blocking.push(d);continue;}
  const baseScopeStart=map.get(d.scopeStart);let exact=Number.isInteger(baseScopeStart);
  for(let l=d.scopeStart;exact&&l<=d.scopeEnd;l++)exact=map.get(l)===baseScopeStart+l-d.scopeStart;
  if(!exact){blocking.push(d);continue;}
  const actualScope=f.headText.split('\n').slice(d.scopeStart-1,d.scopeEnd).join('\n');
  if(sha256(actualScope)!==d.contextHash){blocking.push(d);continue;}
  const index=[...remaining].find(i=>{const o=base[i];return validDiag(o)&&!o.fatal&&matchDiag(o,d)&&o.line===map.get(d.line)&&o.endLine===map.get(d.endLine)&&o.scopeStart===baseScopeStart&&o.scopeEnd===map.get(d.scopeEnd);});
  if(index===undefined){blocking.push(d);continue;}
  remaining.delete(index);legacy.push(d);
 }
 return {blocking,legacy,warnings,exitCode:blocking.length?1:0};
}

// Advisory selector only. Union base and head graphs, and keep every unresolved test.
// No test is omitted by the actual CI while graph completeness is unproven.
export function selectTests({changed=[],allTests=[],baseGraph,headGraph,evidence,mandatory=[]}={}){
 const all=[...new Set(allTests)].sort();
 const full=reason=>({mode:'FULL',reason,tests:all});
 if(!all.length||!evidence?.completeInventory||!evidence?.verifiedDiff||!evidence?.verifiedGraphs||!baseGraph||!headGraph)return full('UNVERIFIED');
 if(changed.some(c=>!validPath(c.path)||c.kind!=='modified'||c.global===true))return full('GLOBAL_OR_UNCERTAIN_CHANGE');
 if(mandatory.some(t=>!all.includes(t)))return full('MISSING_MANDATORY_TEST');
 const union=new Map();
 for(const g of [baseGraph,headGraph])for(const [file,deps] of g){if(!validPath(file)||!Array.isArray(deps)||deps.some(d=>!validPath(d)))return full('INVALID_GRAPH');union.set(file,new Set([...(union.get(file)??[]),...deps]));}
 if(all.some(t=>!baseGraph.has(t)||!headGraph.has(t)))return full('UNMAPPED_TEST');
 const known=new Set([...union.keys(),...[...union.values()].flatMap(s=>[...s])]);
 if(changed.some(c=>!known.has(c.path)))return full('UNMAPPED_CHANGE');
 const reverse=new Map();for(const [from,deps] of union)for(const dep of deps){if(!reverse.has(dep))reverse.set(dep,new Set());reverse.get(dep).add(from);}
 const impact=new Set(changed.map(c=>c.path)), queue=[...impact];while(queue.length){for(const dep of reverse.get(queue.shift())??[])if(!impact.has(dep)){impact.add(dep);queue.push(dep);}}
 const tests=all.filter(t=>impact.has(t)||mandatory.includes(t)||evidence.opaqueTests?.includes(t));
 return tests.length?{mode:'SHADOW_SELECTED',tests}:full('EMPTY_UNPROVEN');
}

// Execution policy: explicit prerequisites, no suppression of required failures.
export function eligible({cancelled=false,status={},requires=[]}={}){return !cancelled&&requires.every(k=>status[k]==='success');}
export function evidenceDecision(required, outcomes){
 return required.length>0&&required.every(k=>outcomes[k]==='success')?'SUCCESS':'NOT_VERIFIED';
}
