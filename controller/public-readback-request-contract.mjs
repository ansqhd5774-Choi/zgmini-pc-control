// Syntax and binding only; never grants execution authority.
// eventSha must originate from the existing authenticated Controller event.
const paths=Object.freeze({
 consumption:'specs/data/public-readback/consumption-v1.json',
 employment:'specs/data/public-readback/employment-v1.json',
 marketRegime:'specs/data/public-readback/market-regime-v1.json',
 rates:'specs/data/public-readback/rates-v1.json'
});
export const PUBLIC_READBACK_OPERATION='public-market-spec-readback-readonly';
export const PUBLIC_READBACK_EXTRA=Object.freeze(['readbackTarget','readbackSpecPath','readbackSpecSha256']);
const sha=(v,n)=>typeof v==='string'&&new RegExp('^[a-f0-9]{'+n+'}$').test(v);
export function validPublicReadbackScope(request){
 return request?.operation===PUBLIC_READBACK_OPERATION&&
  typeof request.readbackTarget==='string'&&Object.hasOwn(paths,request.readbackTarget)&&
  request.readbackSpecPath===paths[request.readbackTarget]&&sha(request.readbackSpecSha256,64);
}
export function bindPublicReadbackScope(request,eventSha){
 if(!validPublicReadbackScope(request)||!sha(eventSha,40))return null;
 return Object.freeze({target:request.readbackTarget,path:request.readbackSpecPath,
  specSha256:request.readbackSpecSha256,sourceSha:eventSha});
}

 // Shared installed-source requirements; the outer immutable host gate must
 // authenticate these bytes before either entrypoint is loaded.
export const COMMON_READBACK_SOURCE_FILES=Object.freeze([
 'controller/common.mjs','controller/public-readback-request-contract.mjs',
 'controller/public-readback-registry.mjs',
 'controller/core-source-context.mjs','controller/core-native-readonly.mjs',
 'controller/fixed-readonly-bytes.mjs','controller/native-release-inventory-readonly.mjs',
 'controller/cline-development-isolated-verify.mjs',
 'controller/cline-development-isolated-publish.mjs',
 'controller/cline-development-request-contract.mjs','controller/cline-development-patch-validator.mjs'
]);
export const PUBLIC_READBACK_SOURCE_FILES=Object.freeze([...new Set([
 ...COMMON_READBACK_SOURCE_FILES,
 'config/operations.json','controller/preimage-manifest-stager.mjs',
 'controller/public-readback-stage.mjs','controller/public-readback-spec.mjs',
 'controller/public-readback-adapter.mjs','controller/public-readback-spec-loader.mjs',
 'controller/market-regime-storage-comparator.mjs','controller/writer-publication-evidence-readonly.mjs',
 'controller/market-calendar-er1-dec31-evidence-readonly.mjs',
 'controller/company-sec-evidence-projection.mjs','controller/cnn-public-d1-api-readback-readonly.mjs',
 'controller/fear-greed-archive-readonly.mjs',
 'controller/public-readback-engine.mjs','controller/public-readback-registry.mjs',
 'controller/consumption-r5-d1-api-readback-readonly.mjs',
 'controller/consumption-r5-d1-api-comparator.mjs','controller/employment-r6-d1-readback-readonly.mjs'
])]);
export function hasAttestedReadbackSources(host,required=PUBLIC_READBACK_SOURCE_FILES){
 return !!host?.controllerFiles&&required.every(rel=>Object.hasOwn(host.controllerFiles,rel)&&sha(host.controllerFiles[rel],64));
}
