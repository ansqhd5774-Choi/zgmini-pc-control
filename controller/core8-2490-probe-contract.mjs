export const CORE8_PROBE_SOURCE='fe8fd93d68d30f02e6022afcf61c2e8f75b3017a';
export const CORE8_PROBE_OPERATION='core8-2490-isolated-probe';
export function bindCore8Probe(input){
 if(!input||Object.keys(input).length!==1||input.sourceSha!==CORE8_PROBE_SOURCE)throw Object.assign(Error('CORE8_PROBE_CONTRACT'),{code:'CORE8_PROBE_CONTRACT'});
 return {sourceSha:CORE8_PROBE_SOURCE,entry:'scripts/pc-writer/fund-flow-core8-cli.mjs',args:['--backtest'],timeoutSeconds:180,publicationAllowed:false};
}
export async function executeCore8Probe(input,{runVerifiedSource}={}){
 const spec=bindCore8Probe(input);
 if(typeof runVerifiedSource!=='function')throw Object.assign(Error('CORE8_PROBE_RUNNER_NOT_BOUND'),{code:'CORE8_PROBE_RUNNER_NOT_BOUND'});
 const r=await runVerifiedSource(spec);
 if(r?.status!=='PASS'||r.operationalWrites!==0||r.publicationAllowed!==false||r.result?.publicationAllowed!==false||r.result?.sqliteReopened!==true||r.result?.receipts?.length!==4||Object.keys(r.result?.series??{}).length!==4||! /^[a-f0-9]{64}$/.test(r.result?.batchSha256??''))throw Object.assign(Error('CORE8_PROBE_RESULT_REJECTED'),{code:'CORE8_PROBE_RESULT_REJECTED'});
 if(!validBacktest(r.result.backtest))throw Object.assign(Error('CORE8_BACKTEST_RESULT_REJECTED'),{code:'CORE8_BACKTEST_RESULT_REJECTED'});
 return r;
}
const windows=[['COVID','2020-03-01','2020-04-30'],['TIGHTENING','2022-01-01','2022-12-31'],['SVB','2023-03-01','2023-04-30'],['QT_END','2025-12-01','2026-12-22']];
export function validBacktest(b){
 if(b?.publicationAllowed!==false||b.vintage!=='CURRENT_VINTAGE_NOT_PIT'||b.releaseDatesVerified!==false||b.fullCore8BacktestComplete!==false||b.windows?.length!==4)return false;
 return windows.every(([id,start,end],i)=>{
  const w=b.windows[i];if(w?.id!==id||w.start!==start||w.end!==end||!Array.isArray(w.evaluations))return false;
  const dates=[];for(let t=Date.parse(start);t<=Date.parse(end);t+=86400000)if(new Date(t).getUTCDay()===3)dates.push(new Date(t).toISOString().slice(0,10));
  return w.evaluations.length===dates.length&&w.evaluations.every((e,j)=>{
   if(e?.asOf!==dates[j]||!(e.score===null||Number.isFinite(e.score)&&e.score>=0&&e.score<=100))return false;
   const rows=Object.values(e.rows??{});if(rows.length!==8)return false;
   return rows.every(r=>r&&Number.isFinite(r.weight_effective)&&r.weight_effective>=0&&r.weight_effective<=1&&!(r.observation_date>e.asOf||r.release_date>e.asOf)&&!(r.data_status==='MISSING'&&r.weight_effective!==0))&&Math.abs(rows.reduce((s,r)=>s+r.weight_effective,0)-(e.score===null?0:1))<1e-9&&(e.asOf>='2021-07-29'||e.rows.C8_SHORT_FUNDING?.weight_effective===0);
  });
 });
}
