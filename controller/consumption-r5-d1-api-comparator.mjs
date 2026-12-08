// #2028: fixed, side-effect-free comparison of D1 current snapshot and public GET.
// This module never opens D1, calls HTTP, or mutates a runtime.
import {createHash} from 'node:crypto';

const MAX_BODY_BYTES=2_000_000;
const DAY=/^20\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/;
const FACTORS=Object.freeze(['employment','payroll']);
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
const extract=value=>{
 if(!value||value.status!=='SUCCESS'||!validDate(value.asOfDate)||
    !Array.isArray(value.domains))return null;
 const domains=value.domains.filter(x=>x?.id==='consumption');
 if(domains.length!==1)return null;
 const d=domains[0];
 if(!['READY','PARTIAL'].includes(d.status))return null;
 const date=d.observationDate??d.asOfDate;
 if(!validDate(date))return null;
 const missing=d.missingFactors;
 if(!Array.isArray(missing)||missing.some(x=>typeof x!=='string')||
    new Set(missing).size!==missing.length)return null;
 if(d.status==='READY'&&missing.length)return null;
 if(d.status==='PARTIAL'&&missing.length===0)return null;
 if(missing.some(x=>!FACTORS.includes(x)))return null;
 return {asOfDate:value.asOfDate,status:d.status,
  observationDate:date,missingFactors:[...missing].sort()};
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
 const equal=digest(d1)===digest(api);
 out.bodySha256Matched=equal;
 if(!equal)return {...out,code:'CONSUMPTION_D1_API_BODY_MISMATCH'};
 if(a.asOfDate!==b.asOfDate||a.status!==b.status||
    a.observationDate!==b.observationDate||
    JSON.stringify(a.missingFactors)!==JSON.stringify(b.missingFactors))
  return {...out,code:'CONSUMPTION_D1_API_SEMANTIC_MISMATCH'};
 return {...out,status:'PASS',code:'CONSUMPTION_D1_API_CURRENT_MATCHED',
  consumptionStatus:a.status,observationDate:a.observationDate,
  missingFactors:a.missingFactors};
}
