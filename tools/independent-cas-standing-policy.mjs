// Separates the fixed runtime bundle refresh scope from installer/bootstrap trust.
// This is a classification contract only: it does not grant approval or execution authority.
import {independentCasFiles} from './independent-cas-bundle-verifier.mjs';

export const standingPolicySchema='ZGMINI_INDEPENDENT_CAS_STANDING_POLICY_V1';
export const standingPolicyRepository='ansqhd5774-Choi/zgmini-pc-control';

// Approval scope is intentionally independent of the deployment inventory.
export const runtimeBundlePaths=Object.freeze([
 'tools/independent-cas-bundle-verifier.mjs',
 'tools/independent-cas-contract.mjs',
 'tools/independent-cas-installed-bytes.mjs',
 'tools/independent-cas-projection.mjs',
 'tools/independent-cas-watchdog-runtime.mjs',
 'tools/independent-cas-intake.mjs',
 'tools/independent-cas-watchdog-adapter.mjs',
 'tools/independent-cas-receipt-store.mjs',
 'tools/independent-cas-local-observation.mjs',
 'tools/independent-cas-readonly-dispatch.mjs',
 'tools/independent-controller-b-observation.mjs',
 'tools/independent-cas-writer-observation.mjs',
 'tools/independent-writer/writer-install-preimage-readonly.mjs',
 'tools/independent-writer/pc-source-readonly.mjs',
 'tools/independent-writer/fixed-readonly-bytes.mjs',
 'tools/independent-writer/preimage-manifest-contract.mjs'
]);
export const deploymentPaths=independentCasFiles;

// These paths are part of the installer source approval set, but are not runtime
// payload paths. Changing any of them changes the mechanism that establishes,
// authorizes, installs, protects, or attests a runtime update.
export const protectedBootstrapPaths=Object.freeze([
 'tools/runner-watchdog.mjs',
 'tools/independent-cas-install.mjs',
 'tools/independent-cas-remote-refresh-contract.mjs',
 'watchdog-b/guardian-rotate.vbs',
 'tools/maintenance-lock.mjs',
 'tools/install-runner-watchdog.mjs',
 'watchdog-b/upgrade.mjs',
 'watchdog-b/contract.mjs',
 'watchdog-b/standby-r4-contract.mjs',
 'watchdog-b/standby-r5-contract.mjs',
 'watchdog-b/standby-r6-contract.mjs',
 'tools/independent-cas-refresh-preflight-report.mjs',
 '.github/workflows/pc-independent-cas-refresh-preflight.yml',
 'tools/independent-cas-standing-policy.mjs','tools/independent-cas-candidate.mjs',
 'tools/independent-cas-candidate-preflight.mjs','tools/independent-cas-candidate-preflight-gate.mjs',
 'tools/independent-cas-candidate-preflight-runner.mjs','tools/independent-cas-candidate-preflight-publish.mjs',
 '.github/workflows/independent-cas-main-candidate-preflight.yml'
]);

// Canonical source inventory shared by pure preflight and the installer.
export const installSourceFiles=Object.freeze([...new Set([...deploymentPaths,...protectedBootstrapPaths])]);

const runtimeSet=new Set(runtimeBundlePaths);
const protectedSet=new Set(protectedBootstrapPaths);
// Only exact companion tests of changed runtime modules are non-deployed.
const companionTest=p=>'tests/'+p.split('/').at(-1).replace(/\.mjs$/,'.test.mjs');
const safePath=value=>typeof value==='string'&&value.length>0&&
 !value.startsWith('/')&&!value.includes('\\')&&
 !value.split('/').some(part=>part===''||part==='.'||part==='..');

if(runtimeSet.size!==runtimeBundlePaths.length||
 protectedSet.size!==protectedBootstrapPaths.length||
 runtimeBundlePaths.some(p=>protectedSet.has(p))){
 throw new Error('STANDING_POLICY_PATH_INVENTORY_INVALID');
}

export const standingPolicyTemplate=Object.freeze({
 schema:standingPolicySchema,
 version:1,
 repository:standingPolicyRepository,
 repositoryId:1442936296,
 ownerId:327938088,
 operation:'UPGRADE_16_TO_16_WRITER_A',
 runtimeBundlePaths,
 protectedBootstrapPaths,
 approvalState:'NOT_APPROVED',
 policyApprovalRequired:true,
 executionAuthorized:false,
 installationAuthorized:false
});

/**
 * Classifies changed repository paths against the fixed 16-module update scope.
 * WITHIN_STANDING_POLICY_SCOPE means only that the path set is eligible for later
 * candidate/evidence checks. It is deliberately NOT an approval or install grant.
 */
export function classifyStandingPolicyChange(changedPaths){
 const review=(reason,extra={})=>({
  classification:'REVIEW_REQUIRED',reason,
  runtimePaths:[],protectedPaths:[],outOfScopePaths:[],
  authorizationGranted:false,executionAuthorized:false,...extra
 });
 if(!Array.isArray(changedPaths)||changedPaths.some(p=>!safePath(p)))
  return review('INVALID_CHANGED_PATH_SET');
 if(new Set(changedPaths).size!==changedPaths.length)
  return review('DUPLICATE_CHANGED_PATH');
 if(changedPaths.length===0)return {
  classification:'NO_CHANGE',reason:'NO_CHANGED_PATHS',
  runtimePaths:[],protectedPaths:[],outOfScopePaths:[],
  authorizationGranted:false,executionAuthorized:false
 };
 const runtimePaths=changedPaths.filter(p=>runtimeSet.has(p)).sort();
 const protectedPaths=changedPaths.filter(p=>protectedSet.has(p)).sort();
 const companionTests=new Set(runtimePaths.map(companionTest));
 const outOfScopePaths=changedPaths.filter(p=>!runtimeSet.has(p)&&!protectedSet.has(p)&&!companionTests.has(p)).sort();
 if(protectedPaths.length||outOfScopePaths.length){
  const reason=protectedPaths.length&&outOfScopePaths.length?'MIXED_PROTECTED_AND_OUT_OF_SCOPE':
   protectedPaths.length?'PROTECTED_BOOTSTRAP_CHANGE':'OUT_OF_SCOPE_PATH_CHANGE';
  return review(reason,{runtimePaths,protectedPaths,outOfScopePaths});
 }
 return {
  classification:'WITHIN_STANDING_POLICY_SCOPE',
  reason:'FIXED_RUNTIME_BUNDLE_PATHS_ONLY',
  runtimePaths,protectedPaths:[],outOfScopePaths:[],
  authorizationGranted:false,
  executionAuthorized:false
 };
}
