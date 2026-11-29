const SENSITIVE=/(^|\/)(auth|authorization|approval|approvals|secrets?|permissions?|branch-protection|rulesets?)(\/|\.|$)|(^|\/)(controller|receiver|writer-b|pc-install|rollback|signing|provenance)(-|\.|\/)/i;
const AUTH_FILES=new Set(['.github/CODEOWNERS','.github/dependabot.yml']);

export function classifyPullRequestRisk(files, options={}) {
  // Independent review is opt-in only when an active repository rule or a
  // named, pre-existing policy explicitly requires it for this exact PR.
  const independentReviewRequired=options?.existingIndependentReviewRequired===true;
  if(!Array.isArray(files)||files.length===0||files.length>500||
     files.some(f=>typeof f!=='string'||!f||f.startsWith('/')||f.split('/').includes('..'))) {
    return {
      valid:false,risk:'UNKNOWN',ownerDecisionRequired:true,
      independentReviewRequired,reason:'DIFF_CONTEXT_INVALID'
    };
  }
  const normalized=files.map(f=>f.split(String.fromCharCode(92)).join('/'));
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
