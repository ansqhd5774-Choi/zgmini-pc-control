const URL='https://zgmini.kr/api/sector-rotation';
const LIMIT=1000000;
const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const score=s=>Number.isFinite(s)&&s>=0&&s<=100;
export async function verifyRotationPublicApi({fetchFixed=fetch}={}){
 const base={operationalWrites:0,providerCalls:0,d1Writes:0,sqliteOpened:false,publicationAllowed:false};
 let httpStatus=null,stage='FETCH';
 const fail=code=>({...base,httpStatus,status:'STATE_UNKNOWN',code});
 try{
 const response=await fetchFixed(URL,{method:'GET',redirect:'error',signal:AbortSignal.timeout(12000),headers:{accept:'application/json','cache-control':'no-cache'}});
 httpStatus=response.status;
 if(httpStatus!==200)return fail('ROTATION_API_HTTP_UNAVAILABLE');
 stage='BODY';
 if(Number(response.headers.get('content-length')??0)>LIMIT||!response.body)return fail('ROTATION_API_BODY_LIMIT_OR_MISSING');
 const reader=response.body.getReader();let size=0;const chunks=[];
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>LIMIT)return fail('ROTATION_API_BODY_LIMIT_OR_MISSING');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}
 stage='JSON';
 const x=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 const h=x?.history;
 const valid=x?.version==='SECTOR-ROTATION-R2-ACTIVITY-7-85-15'&&x.status==='READY'&&date(x.observationDate)&&score(x.score)&&Array.isArray(h)&&h.length>=713&&h.every((v,i)=>v&&date(v.date)&&(!i||v.date>h[i-1].date)&&(v.status==='READY'?score(v.score):v.score===null))&&h.at(-1).status==='READY'&&h.at(-1).date===x.observationDate&&h.at(-1).score===x.score;
 if(!valid)return fail('ROTATION_API_CONTRACT_INVALID');
 return {...base,httpStatus,status:'PASS',code:'ROTATION_API_R2_VERIFIED',historyPoints:h.length,observationDate:x.observationDate,score:x.score};
 }catch{return fail('ROTATION_API_'+stage+'_FAILED');}
}
