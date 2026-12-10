// #2028: fixed, side-effect-free comparison of D1 current snapshot and public GET.
// This module never opens D1, calls HTTP, or mutates a runtime.
import {createHash} from 'node:crypto';

const MAX_BODY_BYTES=2_000_000;
const DAY=/^20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const base=code=>({
 status:'STATE_UNKNOWN',code,d1StoredAt:null,apiHttpStatus:null,
 d1AsOfDate:null,apiAsOfDate:null,consumptionStatus:null,
 observationDate:null,missingFactors:[],bodySha256Matched:false,
 providerCalls:0,d1Writes:0,operationalWrites:0
});
const validDate=value=>typeof value==='string'&&DAY.test(value)&&
 !Number.isNaN(Date.parse(value+'T00:00:00Z'))&&
 new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const safeBody=value=>{
 if(typeof value==='string'){
  if(Buffer.byteLength(value,'utf8')>MAX_BODY_BYTES)return null;
  try{return JSON.parse(value);}catch{return null;}
 }
 if(value&&typeof value==='object'&&
  Buffer.byteLength(JSON.stringify(value),'utf8')<=MAX_BODY_BYTES)return value;
 return null;
};
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Only explicitly published consumption values; never return a raw body.
const score=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100?v:null;
const detail=(d,asOfDate)=>{
 const trend=Array.isArray(d.trend)&&d.trend.length<=370?d.trend:null;
 const points=trend?.map(p=>({date:p?.date,value:score(p?.value)}))??null;
 const valid=!!points&&points.every((p,i)=>validDate(p.date)&&p.date<=asOfDate&&
  p.value!==null&&(i===0||points[i-1].date<p.date));
 const last=valid?points.at(-1):null;
 const version=d.methodologyVersion==='CONSUMPTION_R65'?'CONSUMPTION_R65':null;
 const daily=d.historyMode==='STORED_DAILY_R65';
 const updatedAt=validDate(d.updatedAt)?d.updatedAt:null;
 const current=score(d.score);
 return {publishedScore:current,methodologyVersion:version,historyMode:daily?'STORED_DAILY_R65':null,
  updatedAt,dailyPointCount:daily&&valid?points.length:null,
  firstPointDate:daily&&valid?points[0]?.date??null:null,
  lastPointDate:daily?last?.date??null:null,lastPointScore:daily?last?.value??null:null,
  dailyTrendSha256:daily&&valid?digest(points):null,
  dailyHistoryVerified:daily&&version!==null&&d.status==='READY'&&current!==null&&
   !!last&&last.date===updatedAt&&updatedAt===asOfDate&&last.value===current};
};
const extract=value=>{
 if(!value||value.status!=='SUCCESS'||!validDate(value.asOfDate)||
    !Array.isArray(value.domains))return null;
 const domains=value.domains.filter(x=>x?.id==='consumption');
 if(domains.length!==1)return null;
 const d=domains[0];
 if(!['READY','PARTIAL'].includes(d.status))return null;
 const date=d.observationDate??d.consumptionDisplay?.observationDate??d.updatedAt??null;
 if(date!==null&&!validDate(date))return null;
 const missing=d.missingFactors;
 if(!Array.isArray(missing)||missing.some(x=>typeof x!=='string')||
    new Set(missing).size!==missing.length)return null;
 if(d.status==='READY'&&missing.length)return null;
 return {asOfDate:value.asOfDate,status:d.status,
  observationDate:date,missingFactors:[...missing].sort(),detail:detail(d,value.asOfDate)};
};
export function compareConsumptionD1Api({d1Row,apiResponse}={}){
 const out=base('CONSUMPTION_D1_API_NOT_VERIFIED');
 const storedAt=Number(d1Row?.stored_at);
 if(!Number.isSafeInteger(storedAt)||storedAt<=0)
  return {...out,code:'CONSUMPTION_D1_CURRENT_MISSING'};
 out.d1StoredAt=storedAt;
 const d1=safeBody(d1Row?.body);
 const api=safeBody(apiResponse?.body);
 out.apiHttpStatus=Number.isInteger(apiResponse?.httpStatus)?
  apiResponse.httpStatus:null;
 const a=extract(d1),b=extract(api);
 out.d1AsOfDate=a?.asOfDate??null;
 out.apiAsOfDate=b?.asOfDate??null;
 if(!a)return {...out,code:'CONSUMPTION_D1_SHAPE_UNVERIFIED'};
 if(out.apiHttpStatus!==200||!b)
  return {...out,code:'CONSUMPTION_API_UNAVAILABLE_OR_INVALID'};
 // Public GET intentionally masks retired fields and overlays paid breadth.
 // Whole-body hashes are diagnostic only; compare the consumption contract.
 out.bodySha256Matched=digest(d1)===digest(api);
 if(a.asOfDate!==b.asOfDate||a.status!==b.status||
    a.observationDate!==b.observationDate||
    JSON.stringify(a.missingFactors)!==JSON.stringify(b.missingFactors)||
    JSON.stringify(a.detail)!==JSON.stringify(b.detail))
  return {...out,code:'CONSUMPTION_D1_API_SEMANTIC_MISMATCH'};
 return {...out,status:'PASS',code:'CONSUMPTION_D1_API_CURRENT_MATCHED',
  consumptionStatus:a.status,observationDate:a.observationDate,
  missingFactors:a.missingFactors,publicConsumptionEvidence:a.detail};
}
