export const COMMODITIES_PROBE_OPERATION='commodities-2727-isolated-probe';
export const COMMODITIES_PROBE_SOURCE='77fdacfbac5e3935d667bb084802f5d2f7fce604';
export const COMMODITIES_PROBE_BRANCH='feat/2727-commodities-v11-redesign-20261225';
export const COMMODITIES_PROBE_MANIFEST='0c8c916a56c24dac9c3eb8aa2176681b040cf61abbee24edf2437b1b858a7c6f';
export const COMMODITIES_PROBE_ENTRY='scripts/pc-writer/commodities-v11-isolated-probe.mjs';
export function bindCommoditiesProbe(input){
 if(!input||Object.keys(input).length!==1||input.sourceSha!==COMMODITIES_PROBE_SOURCE)throw Error('COMMODITIES_PROBE_CONTRACT');
 return {sourceSha:COMMODITIES_PROBE_SOURCE,sourceBranch:COMMODITIES_PROBE_BRANCH,manifestSha256:COMMODITIES_PROBE_MANIFEST,entrypoint:COMMODITIES_PROBE_ENTRY,publicationAllowed:false};
}
