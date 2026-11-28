// Bind Public scanners to the GitHub-created PR merge tree, never a stale head checkout.
// Preserve original event base..head; a verified forward base also scans the actual merge delta.
import {execFileSync} from 'node:child_process';
import {assessPublicSourceCi} from './public-source-ci-guard.mjs';
const sha=/^[a-f0-9]{40}$/;
export function verifiedPublicMergeRange(event,env,git){
 if(assessPublicSourceCi({event,env}).status!=='PASS')throw Error('PUBLIC_CI_MERGE_ORIGIN_UNTRUSTED');
 const base=event.pull_request.base.sha,head=event.pull_request.head.sha;
 const merge=git(['rev-parse','HEAD']).trim();
 const parents=git(['rev-list','--parents','-n','1','HEAD']).trim().split(/\s+/);
 // Keep the exact trust gate; distinguish base advancement from a wrong
 // checkout or head. Only validated commit IDs may leave the scanner.
 let reason=!sha.test(merge)||merge!==env.GITHUB_SHA?'CHECKOUT_SHA':
  merge===base||merge===head?'NOT_MERGE_COMMIT':
  parents.length!==3||parents[0]!==merge?'PARENT_SHAPE':
  parents[2]!==head?'HEAD_PARENT':
  parents[1]!==base?'BASE_PARENT':null;
 // GitHub may create the exact event merge commit after main advances.
 // Never accept a different head, a different checkout, a rewind or an
 // unrelated base. Full local history must prove the old base is an ancestor.
 let advanced=false;
 if(reason==='BASE_PARENT'&&sha.test(parents[1])&&parents[1]!==head&&parents[1]!==merge){
  try{
   advanced=git(['merge-base',base,parents[1]]).trim()===base;
  }catch{/* incomplete history remains a hard failure */}
  if(advanced)reason=null;
 }
 if(reason){
  const safe=value=>sha.test(value??'')?value:'INVALID';
  throw Error('PUBLIC_CI_MERGE_TREE_MISMATCH '+reason+
   ' eventBase='+safe(base)+' mergeBase='+safe(parents[1])+
   ' eventHead='+safe(head)+' mergeHead='+safe(parents[2])+
   ' expectedMerge='+safe(env.GITHUB_SHA)+' checkout='+safe(merge));
 }
 return advanced?{base,head,mergeBase:parents[1],merge}:{base,head};
}
export function verifyPublicMergeCheckout(event,env){
 return verifiedPublicMergeRange(event,env,args=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim());
}

// Retain every original PR path plus every change introduced in the actual merge.
// A failed or incomplete scope read must never turn into an empty scan.
export function publicMergeChangedPaths(range,original,git= args=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:16*1024*1024})){
 if(!Array.isArray(original)||original.some(p=>typeof p!=='string'))throw Error('PUBLIC_CI_ORIGINAL_SCOPE_UNVERIFIED');
 if(!range.mergeBase)return original;
 if(!sha.test(range.mergeBase)||!sha.test(range.merge))throw Error('PUBLIC_CI_MERGE_SCOPE_UNVERIFIED');
 let raw;
 try{raw=git(['diff','--name-only','-z','--no-renames',range.mergeBase,range.merge,'--']);}
 catch{throw Error('PUBLIC_CI_MERGE_SCOPE_UNVERIFIED');}
 if(typeof raw!=='string'||(raw!==''&&!raw.endsWith('\0')))throw Error('PUBLIC_CI_MERGE_SCOPE_UNVERIFIED');
 return [...new Set([...original,...raw.split('\0').filter(Boolean)])];
}
// Do not shrink the original PR history, even when intervening main commits
// already contain part of that history. Inspect the exact merge patch as well.
export function publicMergeLogOptions(range){
 const original=range.base+'..'+range.head;
 return range.mergeBase?[original,'--diff-merges=first-parent -1 '+range.merge]:[original];
}
