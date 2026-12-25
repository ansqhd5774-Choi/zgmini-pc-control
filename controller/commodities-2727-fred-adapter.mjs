// Fixed FRED-only adapter. Host must supply its verified existing quota runtime.
import {bindCommoditiesProbe} from './commodities-2727-probe-contract.mjs';
const IDS=Object.freeze('DCOILWTICO DCOILBRENTEU DHHNGSP PCOALAUUSDM PCOPPUSDM PALUMUSDM PIORECRUSDM PZINCUSDM PNICKUSDM PTINUSDM PLEADUSDM PWHEAMTUSDM PMAIZMTUSDM PSOYBUSDM PRICENPQUSDM PBEEFUSDM PPORKUSDM PPOULTUSDM PSUGAISAUSDM PCOFFOTMUSDM WPU081 PCOTTINDUSDM PRUBBUSDM'.split(' '));
export function commoditiesPartition(index){
 if(index===12)return ['PPOULTUSDM','PCOTTINDUSDM'];
 if(!Number.isInteger(index)||index<0||index>=12)throw Error('COMMODITIES_PARTITION');
 return IDS.slice(index*2,index*2+2);
}
export async function executeCommoditiesFred(input,{collectFred,createQuotaFetch,base,fredApiKey,originalFetch,partition,asOf=new Date().toISOString().slice(0,10)}={}){
 const spec=bindCommoditiesProbe(input);
 if(typeof collectFred!=='function'||typeof createQuotaFetch!=='function'||typeof originalFetch!=='function'||typeof base!=='string'||typeof fredApiKey!=='string'||!fredApiKey.trim())throw Error('COMMODITIES_FRED_RUNTIME');
 const quota=createQuotaFetch({base,originalFetch,mode:'enforce'});
 if(typeof quota?.fetch!=='function')throw Error('COMMODITIES_FRED_QUOTA');
 const selected=commoditiesPartition(partition);
 const seen=new Set(),errors=new Map();
 const quotaFetch=async(url,init)=>{
  const u=new URL(url),id=u.searchParams.get('series_id');
  if(u.origin!=='https://api.stlouisfed.org'||u.pathname!=='/fred/series/observations'||u.username||u.password||!selected.includes(id)||seen.has(id)||u.searchParams.get('api_key')!==fredApiKey||init?.redirect!=='error'||(init?.method??'GET')!=='GET')throw Error('COMMODITIES_FRED_SCOPE');
  seen.add(id);try{return await quota.fetch(url,init);}catch(e){errors.set(id,['TimeoutError','AbortError','TypeError'].includes(e?.name)?e.name:'REQUEST_ERROR');throw e;}
 };
 const r=await collectFred({quotaFetch,fredApiKey,asOf,seriesIds:selected});
 const coverage={};
 for(const id of selected){
  const c=r?.coverage?.[id];
  if(!c||!Number.isSafeInteger(c.validCount)||c.validCount<0)throw Error('COMMODITIES_FRED_RESULT');
  const date=v=>v===null||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);
  if(!date(c.firstDate)||!date(c.lastDate)||!date(c.observedLatest))throw Error('COMMODITIES_FRED_RESULT');
  coverage[id]={requestError:errors.get(id)??null,validCount:c.validCount,firstDate:c.firstDate,lastDate:c.lastDate,observedLatest:c.observedLatest,httpStatus:Number.isInteger(c.httpStatus)?c.httpStatus:null,recentWithin90Days:c.recentWithin90Days===true,windowReady:c.windowReady===true,stale_flag:c.stale_flag===true,status:['COLLECTED','STALE_SOURCE_PRESERVE','FAILED_PRESERVE_EXISTING'].includes(c.status)?c.status:'INVALID'};
 }
 const verifiedFreshCount=Object.values(coverage).filter(c=>c.status==='COLLECTED'&&c.httpStatus===200&&c.recentWithin90Days&&c.validCount>0).length;
 const complete=verifiedFreshCount===selected.length&&seen.size===selected.length&&Object.values(coverage).every(c=>c.windowReady&&!c.stale_flag);
 return {status:complete?'PASS':'FAIL',code:complete?'COMMODITIES_FRED_PARTITION_VERIFIED':'COMMODITIES_FRED_PARTITION_INCOMPLETE',sourceSha:spec.sourceSha,partition,asOf,coverage,verifiedFreshCount,providerAttempts:seen.size,publicationAllowed:false};
}
