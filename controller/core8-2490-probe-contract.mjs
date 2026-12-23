export const CORE8_PROBE_SOURCE='d545a9c6ee4f29d93059d8ac0a372c7b2acd2d3f';
export const CORE8_PROBE_OPERATION='core8-2490-isolated-probe';
export function bindCore8Probe(input){
 if(!input||Object.keys(input).length!==1||input.sourceSha!==CORE8_PROBE_SOURCE)throw Object.assign(new Error('CORE8_PROBE_CONTRACT'),{code:'CORE8_PROBE_CONTRACT'});
 return {sourceSha:CORE8_PROBE_SOURCE,entry:'scripts/pc-writer/fund-flow-core8-cli.mjs',args:['--funding-probe'],timeoutSeconds:180,publicationAllowed:false};
}
export async function executeCore8Probe(input,{runVerifiedSource}={}){
 const spec=bindCore8Probe(input);
 if(typeof runVerifiedSource!=='function')throw Object.assign(new Error('CORE8_PROBE_RUNNER_NOT_BOUND'),{code:'CORE8_PROBE_RUNNER_NOT_BOUND'});
 const r=await runVerifiedSource(spec);
 if(r?.status!=='PASS'||r.operationalWrites!==0||r.publicationAllowed!==false||r.result?.publicationAllowed!==false||r.result?.sqliteReopened!==true||r.result?.receipts?.length!==4||Object.keys(r.result?.series??{}).length!==4||! /^[a-f0-9]{64}$/.test(r.result?.batchSha256??''))throw Object.assign(new Error('CORE8_PROBE_RESULT_REJECTED'),{code:'CORE8_PROBE_RESULT_REJECTED'});
 return r;
}
