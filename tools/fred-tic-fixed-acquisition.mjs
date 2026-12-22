import {createHash} from 'node:crypto';
export const IDS=Object.freeze(['FORLTEQTYPOS99996','FORTREASPOS99990','FORTREASPOS99991']);
const hash=b=>createHash('sha256').update(b).digest('hex');
const start='2014-01-01';
export async function acquireFredTic({apiKey,fetchImpl,now=new Date()}){
 if(!/^[a-z0-9]{32}$/.test(apiKey??''))throw Error('FRED_KEY_INVALID');
 if(typeof fetchImpl!=='function')throw Error('FRED_TRANSPORT_REQUIRED');
 const asOf=now.toISOString().slice(0,10),series={},originals={};
 let providerCalls=0;
 for(const id of IDS){
  for(const kind of ['series','series/observations']){
   const u=new URL('https://api.stlouisfed.org/fred/'+kind);
   u.search=new URLSearchParams({series_id:id,api_key:apiKey,file_type:'json',...(kind==='series'?{}:{observation_start:start,observation_end:asOf,units:'lin',sort_order:'asc',limit:'1000',offset:'0'})}).toString();
   let raw,data;
   try{
    providerCalls++;
    const r=await fetchImpl(u,{method:'GET',redirect:'error',signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw Error('HTTP');
    const reader=r.body.getReader(),chunks=[];let size=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1048576)throw Error('SIZE');chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
    raw=Buffer.concat(chunks);
    if(raw.includes(apiKey))throw Error('SECRET');
    data=JSON.parse(raw.toString('utf8'));
   }catch{throw Error('FRED_RESPONSE_FAILED');}
   if(kind==='series'){
    const m=data.seriess?.[0];
    if(data.seriess?.length!==1||m.id!==id||m.frequency_short!=='M'||m.units!=='Millions of Dollars'||m.seasonal_adjustment_short!=='NSA')throw Error('FRED_METADATA_INVALID');
   }else{
    if(!Array.isArray(data.observations)||data.count!==data.observations.length||data.offset!==0||data.units!=='lin'||data.count>1000)throw Error('FRED_OBSERVATIONS_INVALID');
    let prev='';const rows=[];
    for(const o of data.observations){
     if(!/^\\d{4}-(0[1-9]|1[0-2])-01$/.test(o.date)||o.date<=prev||o.date<start||o.date>asOf)throw Error('FRED_DATE_INVALID');
     prev=o.date;if(o.value==='.')continue;
     if(typeof o.value!=='string'||!/^\\d+(?:\\.\\d+)?$/.test(o.value)||!Number.isFinite(Number(o.value)))throw Error('FRED_VALUE_INVALID');
     rows.push({observationDate:o.date,value:Number(o.value)});
    }
    if(rows.length<60)throw Error('FRED_HISTORY_INSUFFICIENT');
    series[id]=rows;
   }
   originals[id+':'+kind]={sha256:hash(raw),bytes:raw.length,base64:raw.toString('base64')};
  }
 }
 return {method:'FUND_FLOW_CORE8_R1',frequency:'monthly',unit:'USD_M',asOf,vintageMode:'LATEST_REVISED',series,originals,providerCalls,operationalDbWrites:0,d1Writes:0,publicationAllowed:false};
}
