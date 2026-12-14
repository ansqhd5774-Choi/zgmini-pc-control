// #2292: pure, bounded SEC/directory D1 readback verdict. No IO or credentials.
// Only fixed public snapshot keys are accepted; caller must provide an approved
// read-only query, pinned parsers and optional fixed-path local ledger metadata.
export const SEC_IONQ_KEY='public:company:ionq:submissions:v1';
export const SEC_DIRECTORY_KEY='public:company:directory:v1';
import {createHash} from 'node:crypto';
const sha256=value=>createHash('sha256').update(value,'utf8').digest('hex');
const QUERY='SELECT body,stored_at FROM market_public_snapshots_v1 WHERE snapshot_key=?';
const base=Object.freeze({providerCalls:0,d1Writes:0,operationalWrites:0});
const validTime=(v,now)=>Number.isSafeInteger(v)&&v>0&&v<=now;
const result=(status,code,rows)=>({...base,status,code,keysChecked:2,results:rows});
export async function inspectSecDirectoryRows({query,parseIonq,parseDirectory,localLedgers={},now=Date.now()}={}){
 if(typeof query!=='function'||typeof parseIonq!=='function'||typeof parseDirectory!=='function'||!validTime(now,now))
  return result('STATE_UNKNOWN','SEC_READER_ARGUMENTS_INVALID',[]);
 const asOf=new Date(now).toISOString().slice(0,10),rows=[];
 for(const [slot,key,parse] of [['ionqSubmissions',SEC_IONQ_KEY,parseIonq],['companyDirectory',SEC_DIRECTORY_KEY,parseDirectory]]){
  const item={slot,status:'QUERY_FAILED'};
  try{
   const found=await query(QUERY,[key]);
   if(!Array.isArray(found))item.status='QUERY_FAILED';
   else if(found.length===0)item.status='MISSING';
   else if(found.length!==1)item.status='DUPLICATE';
   else{
    const raw=found[0],storedAt=Number(raw?.stored_at);
    if(!validTime(storedAt,now))item.status='INVALID_STORED_AT';
    else if(typeof raw?.body!=='string'||raw.body.length<2||raw.body.length>2000000)item.status='INVALID_BODY';
    else{
     item.status='INVALID_CONTRACT';
     const body=parse(JSON.parse(raw.body),asOf);
     if(body&&typeof body.asOf==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(body.asOf)&&body.asOf<=new Date(storedAt).toISOString().slice(0,10)){
      const count=slot==='ionqSubmissions'?body.filings?.length:body.entries?.length;
      if(Number.isSafeInteger(count)&&count>=0&&count<=10000&&(slot!=='ionqSubmissions'||count>=1&&count<=20)){
       item.status='VALID';item.storedAt=storedAt;item.asOf=body.asOf;item.entryCount=count;
       item.bodySha256=sha256(raw.body);
       const local=localLedgers?.[slot];
       if(local?.state==='READY'&&local.key===key){
        item.ledgerStatus=local.status??null;
        item.ledgerSha256=local.ledgerSha256??null;
        item.ledgerSourceSha256=local.sourceSha256??null;
        item.ledgerBodySha256=local.bodySha256??null;
        item.ledgerStoredAt=local.storedAt??null;
        item.ledgerParity=local.status==='VERIFIED'&&local.bodySha256===item.bodySha256&&local.storedAt===storedAt?'MATCHED':
         local.status==='VERIFIED'&&local.bodySha256&&local.storedAt?'MISMATCHED':'UNVERIFIABLE';
       }else item.ledgerParity=local?.state==='NOT_FOUND'?'NOT_FOUND':'UNAVAILABLE';
      }
     }
    }
   }
  }catch{/* fail closed; no raw bodies or identifiers in result */}
  rows.push(item);
 }
 const pass=rows.every(x=>x.status==='VALID');
 return result(pass?'PASS':'STATE_UNKNOWN',pass?'SEC_DIRECTORY_D1_CONTRACTS_VERIFIED':'SEC_DIRECTORY_D1_READBACK_INCOMPLETE',rows);
}
