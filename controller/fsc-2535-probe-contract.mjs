// Fixed-source, bounded FSC probe contract. No generic command or credential input.
export const FSC_PROBE_SOURCE='4effb416ba590078fe46ffcad2935676520e9e97';
export const FSC_KONEX_SOURCE='27a70094e85590be49e9188e3196a5d23577457e';
export const FSC_KONEX_REPLAY_SOURCE='069678a88604b894e1389c36c95a17ff20f35f14';
export const FSC_KONEX_STAGED_SOURCE='e762085d9fd80b1d923727d401dce66c1fdadaa4';
export function fscApprovedBranch(sourceSha){
 if(sourceSha===FSC_KONEX_STAGED_SOURCE)return 'feat/2535-kr-fear-greed-commercial-data-20261222';
 if(sourceSha===FSC_KONEX_REPLAY_SOURCE)return 'feat/2535-kr-fear-greed-commercial-data-20261222';
 if(sourceSha===FSC_PROBE_SOURCE)return 'feat/2535-kr-fear-greed-commercial-data-20261222';
 if(sourceSha===FSC_KONEX_SOURCE)return 'feat/2535-konex-sample-20261225';
 return null;
}
export const FSC_PROBE_OPERATION='fsc-2535-isolated-probe';
const dateOk=s=>{
 if(typeof s!=='string'||!/^\d{8}$/.test(s))return false;
 const d=new Date(s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8)+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10).replaceAll('-','')===s;
};
export function bindFscProbe(input){
 if(!input||Object.keys(input).some(k=>!['sourceSha','date','history'].includes(k))||!fscApprovedBranch(input.sourceSha)||!dateOk(input.date))throw Error('FSC_PROBE_CONTRACT');
 if(input.sourceSha===FSC_KONEX_STAGED_SOURCE){
  if(input.history!==undefined||input.date!=='20261223')throw Error('FSC_PROBE_CONTRACT');
  return {sourceSha:input.sourceSha,entry:'scripts/pc-writer/fsc-2535-cli.mjs',args:['--konex-staged-replay-readonly'],timeoutSeconds:180,publicationAllowed:false};
 }
 if(input.sourceSha===FSC_KONEX_REPLAY_SOURCE){
  if(input.history!==undefined)throw Error('FSC_PROBE_CONTRACT');
  return {sourceSha:input.sourceSha,entry:'scripts/pc-writer/fsc-2535-cli.mjs',args:['--konex-replay-readonly'],timeoutSeconds:180,publicationAllowed:false};
 }
 const args=['--fsc-probe',input.date];
 if(input.history!==undefined){
  const h=input.history;
  if(!h||Object.keys(h).some(k=>!['kind','idxNm','beginBasDt','endBasDt'].includes(k))||!['stock','bond','derivative','extended'].includes(h.kind)||typeof h.idxNm!=='string'||!h.idxNm.trim()||h.idxNm.length>100||/[\x00-\x1f]/.test(h.idxNm)||!dateOk(h.beginBasDt)||!dateOk(h.endBasDt)||h.beginBasDt>=h.endBasDt)throw Error('FSC_PROBE_CONTRACT');
  if(h.kind==='extended'&&(h.idxNm!=='equities-options'||(Date.parse(h.endBasDt.slice(0,4)+'-'+h.endBasDt.slice(4,6)+'-'+h.endBasDt.slice(6,8))-Date.parse(h.beginBasDt.slice(0,4)+'-'+h.beginBasDt.slice(4,6)+'-'+h.beginBasDt.slice(6,8)))/86400000>28))throw Error('FSC_PROBE_CONTRACT');
  args.push(h.kind,h.idxNm,h.beginBasDt,h.endBasDt);
 }
 return {sourceSha:input.sourceSha,entry:'scripts/pc-writer/fsc-2535-cli.mjs',args,timeoutSeconds:180,publicationAllowed:false};
}
// Runner must be supplied by the approved isolated-source execution adapter.
export async function executeFscProbe(input,{runVerifiedSource}={}){
 const spec=bindFscProbe(input);
 if(typeof runVerifiedSource!=='function')throw Error('FSC_PROBE_RUNNER_NOT_BOUND');
 const result=await runVerifiedSource(spec);
 if(result?.status!=='PASS'||result.operationalWrites!==0||result.publicationAllowed!==false||result.result?.publicationAllowed!==false)throw Error('FSC_PROBE_RESULT_REJECTED');
 return result;
}
