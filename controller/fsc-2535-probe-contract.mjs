// Fixed-source, bounded FSC probe contract. No generic command or credential input.
export const FSC_PROBE_SOURCE='8760dca18ca7ce143f62776fd41c445290736c5c';
export const FSC_PROBE_OPERATION='fsc-2535-isolated-probe';
const dateOk=s=>{
 if(typeof s!=='string'||!/^\d{8}$/.test(s))return false;
 const d=new Date(s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8)+'T00:00:00Z');
 return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10).replaceAll('-','')===s;
};
export function bindFscProbe(input){
 if(!input||Object.keys(input).some(k=>!['sourceSha','date','history'].includes(k))||input.sourceSha!==FSC_PROBE_SOURCE||!dateOk(input.date))throw Error('FSC_PROBE_CONTRACT');
 const args=['--fsc-probe',input.date];
 if(input.history!==undefined){
  const h=input.history;
  if(!h||Object.keys(h).some(k=>!['kind','idxNm','beginBasDt','endBasDt'].includes(k))||!['stock','bond','derivative','extended','long-options'].includes(h.kind)||typeof h.idxNm!=='string'||!h.idxNm.trim()||h.idxNm.length>100||/[\x00-\x1f]/.test(h.idxNm)||!dateOk(h.beginBasDt)||!dateOk(h.endBasDt)||h.beginBasDt>=h.endBasDt)throw Error('FSC_PROBE_CONTRACT');
  if(h.kind==='extended'&&(h.idxNm!=='equities-options'||(Date.parse(h.endBasDt.slice(0,4)+'-'+h.endBasDt.slice(4,6)+'-'+h.endBasDt.slice(6,8))-Date.parse(h.beginBasDt.slice(0,4)+'-'+h.beginBasDt.slice(4,6)+'-'+h.beginBasDt.slice(6,8)))/86400000>28))throw Error('FSC_PROBE_CONTRACT');
  if(h.kind==='long-options'){
   const days=(Date.parse(h.endBasDt.slice(0,4)+'-'+h.endBasDt.slice(4,6)+'-'+h.endBasDt.slice(6,8))-Date.parse(h.beginBasDt.slice(0,4)+'-'+h.beginBasDt.slice(4,6)+'-'+h.beginBasDt.slice(6,8)))/86400000;
   if(!/^[1-9]\d{0,3}$/.test(h.idxNm)||Number(h.idxNm)>2000||days>1600||h.endBasDt>input.date)throw Error('FSC_PROBE_CONTRACT');
   args.push(h.kind,h.beginBasDt,h.endBasDt,h.idxNm);
  }else args.push(h.kind,h.idxNm,h.beginBasDt,h.endBasDt);
 }
 return {sourceSha:FSC_PROBE_SOURCE,entry:'scripts/pc-writer/fsc-2535-cli.mjs',args,timeoutSeconds:input.history?.kind==='long-options'?1800:180,publicationAllowed:false};
}
// Runner must be supplied by the approved isolated-source execution adapter.
export async function executeFscProbe(input,{runVerifiedSource}={}){
 const spec=bindFscProbe(input);
 if(typeof runVerifiedSource!=='function')throw Error('FSC_PROBE_RUNNER_NOT_BOUND');
 const result=await runVerifiedSource(spec);
 if(result?.status!=='PASS'||result.operationalWrites!==0||result.publicationAllowed!==false||result.result?.publicationAllowed!==false)throw Error('FSC_PROBE_RESULT_REJECTED');
 return result;
}
