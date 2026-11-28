// Bind Public scanners to the GitHub-created PR merge tree, never a stale head checkout.
// The inspected commit range remains original event base..head.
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
 const reason=!sha.test(merge)||merge!==env.GITHUB_SHA?'CHECKOUT_SHA':
  merge===base||merge===head?'NOT_MERGE_COMMIT':
  parents.length!==3||parents[0]!==merge?'PARENT_SHAPE':
  parents[2]!==head?'HEAD_PARENT':
  parents[1]!==base?'BASE_PARENT':null;
 if(reason){
  const safe=value=>sha.test(value??'')?value:'INVALID';
  throw Error('PUBLIC_CI_MERGE_TREE_MISMATCH '+reason+
   ' eventBase='+safe(base)+' mergeBase='+safe(parents[1])+
   ' eventHead='+safe(head)+' mergeHead='+safe(parents[2])+
   ' expectedMerge='+safe(env.GITHUB_SHA)+' checkout='+safe(merge));
 }
 return {base,head};
}
export function verifyPublicMergeCheckout(event,env){
 return verifiedPublicMergeRange(event,env,args=>execFileSync('git',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim());
}
