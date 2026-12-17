import {inspectTaxonomyParity} from './calendar-taxonomy-readback-contract.mjs';
// Deliberately not registered as a Controller operation. The caller must
// supply a separately authorized, pinned read-only session.
export async function inspectAuthorizedTaxonomy({openAuthorizedSession,localRows}={}){
 const unknown=code=>({status:'STATE_UNKNOWN',code,results:[]});
 if(typeof openAuthorizedSession!=='function'||!Array.isArray(localRows))return unknown('TAXONOMY_SESSION_UNAVAILABLE');
 try{
  const session=await openAuthorizedSession();
  if(typeof session?.verify!=='function'||typeof session?.query!=='function')return unknown('TAXONOMY_SESSION_INVALID');
  if(await session.verify()!==true)return unknown('TAXONOMY_PIN_UNVERIFIED');
  const result=await inspectTaxonomyParity({localRows,query:async(sql,params)=>{
   if(await session.verify()!==true)throw Error('TAXONOMY_PIN_CHANGED');
   return session.query(sql,params);
  }});
  if(await session.verify()!==true)return unknown('TAXONOMY_PIN_CHANGED');
  return result;
 }catch{return unknown('TAXONOMY_SESSION_FAILED');}
}
