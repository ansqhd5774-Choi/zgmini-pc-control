const SENSITIVE=/(^|\/)(auth|authorization|approval|approvals|secrets?|permissions?|branch-protection|rulesets?)(\/|\.|$)|(^|\/)(controller|receiver|writer-b|pc-install|rollback|signing|provenance)(-|\.|\/)/i;
const AUTH_FILES=new Set(['.github/CODEOWNERS','.github/dependabot.yml']);

export function classifyPullRequestRisk(files, options={}) {
  // Independent review is opt-in only when an active repository rule or a
  // named, pre-existing policy explicitly requires it for this exact PR.
  const independentReviewRequired=options?.existingIndependentReviewRequired===true;
  const normalized=Array.isArray(files)?files.map(f=>typeof f==='string'?f.split(String.fromCharCode(92)).join('/'):f):null;
  if(!Array.isArray(normalized)||files.length===0||files.length>500||
     normalized.some(f=>typeof f!=='string'||!f||f.startsWith('/')||/^[a-z]:/i.test(f)||f.split('/').some(p=>p===''||p==='.'||p==='..')||/[\x00-\x1f\x7f]/.test(f))) {
    return {
      valid:false,risk:'UNKNOWN',ownerDecisionRequired:true,
      independentReviewRequired,reason:'DIFF_CONTEXT_INVALID'
    };
  }
  const sensitive=normalized.some(f=>
    (!/^ci-approval\/(?:README\.md|docs\/[a-zA-Z0-9_-]+\.md)$/.test(f)&&SENSITIVE.test(f))||AUTH_FILES.has(f)||(f.startsWith('ci-approval/')&& !/^ci-approval\/(?:README\.md|docs\/[a-zA-Z0-9_-]+\.md)$/.test(f))||
    f.startsWith('approvals/')||f.startsWith('controller/')||
    f.startsWith('sidecar-b/')||
    (f.startsWith('.github/workflows/')&&/(approval|deploy|release|writer|pc-job|controller)/i.test(f))
  );
  return {
    valid:true,
    risk:sensitive?'SENSITIVE':'ROUTINE',
    ownerDecisionRequired:sensitive,
    independentReviewRequired,
    reason:sensitive?'OWNER_DECISION_OR_TRUST_BOUNDARY_CHANGE':'NO_AUTHORITY_EXPANSION_DETECTED'
  };
}

// Compare evidence must be complete and bound to the exact expected base and head.
// A stale or truncated comparison cannot grant a routine classification.
export function classifyComparedPullRequestRisk(evidence, expected, options={}) {
  const sha=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);
  if(!sha(expected?.baseSha)||!sha(expected?.headSha)||
     evidence?.baseSha!==expected.baseSha||evidence?.headSha!==expected.headSha||
     evidence?.complete!==true||evidence?.behindBy!==0||
     !Array.isArray(evidence.files)||evidence.fileCount!==evidence.files.length)
    return classifyPullRequestRisk(null,options);
  return classifyPullRequestRisk(evidence.files,options);
}
