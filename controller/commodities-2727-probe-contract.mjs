export const COMMODITIES_PROBE_OPERATION='commodities-2727-isolated-probe';
export const COMMODITIES_PROBE_SOURCE='f3f58179e2f71aab28408857a409e2558c76e729';
export const COMMODITIES_PROBE_BRANCH='feat/2727-commodities-v11-redesign-20261225';
export const COMMODITIES_PROBE_MANIFEST='d23f6485ad23700f318a2205cf6ae887f0437f3b9577b60d6915855d552257fa';
export const COMMODITIES_PROBE_ENTRY='scripts/pc-writer/commodities-v11-isolated-probe.mjs';
export function bindCommoditiesProbe(input){
 if(!input||Object.keys(input).length!==1||input.sourceSha!==COMMODITIES_PROBE_SOURCE)throw Error('COMMODITIES_PROBE_CONTRACT');
 return {sourceSha:COMMODITIES_PROBE_SOURCE,sourceBranch:COMMODITIES_PROBE_BRANCH,manifestSha256:COMMODITIES_PROBE_MANIFEST,entrypoint:COMMODITIES_PROBE_ENTRY,publicationAllowed:false};
}
