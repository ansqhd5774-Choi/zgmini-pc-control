import { loadPublicReadbackSpec } from './public-readback-spec-loader.mjs';
import { validatePublicReadbackSpec } from './public-readback-spec.mjs';
import { getPublicReadbackField } from './public-readback-registry.mjs';
import { comparePublicReadback } from './public-readback-engine.mjs';

const unknown = code => ({status:'STATE_UNKNOWN',code,providerCalls:0,d1Writes:0,operationalWrites:0});

// Internal composition only. Dependencies must be supplied by the authenticated
// controller, not deserialized from a request. No operation is registered here.
// queryFixedCurrent and fetchFixedPublic must use the existing fixed market
// snapshot query and GET endpoint, returning bounded serialized JSON.
export async function inspectPublicReadback({request,approvedSource,readApprovedBlob,
  queryFixedCurrent,fetchFixedPublic,readLocal} = {}) {
  const loaded = await loadPublicReadbackSpec({request,approvedSource,readApprovedBlob});
  if (!loaded.ok) return unknown(loaded.code);
  const checked = validatePublicReadbackSpec(loaded.bytes,loaded.sha256);
  if (!checked.ok) return unknown(checked.code);
  if (checked.spec.fields.some(f =>
    getPublicReadbackField(checked.spec.target,f.id)?.operator !== f.operator))
    return unknown('FIELD_NOT_APPROVED');
  if (typeof queryFixedCurrent !== 'function' || typeof fetchFixedPublic !== 'function')
    return unknown('FIXED_READBACK_UNAVAILABLE');
  let row, api, before, after;
  const regime=['marketRegime','rates'].includes(checked.spec.target);
  if(regime){try{before=await readLocal();}catch{return unknown('MARKET_STORAGE_MISSING');}}
  try { row = await queryFixedCurrent(); }
  catch { return unknown('D1_READ_UNVERIFIED'); }
  if (!row) return unknown('D1_CURRENT_MISSING');
  try { api = await fetchFixedPublic(); }
  catch { return unknown('API_UNAVAILABLE'); }
  const result=comparePublicReadback({specBytes:loaded.bytes,expectedSha256:loaded.sha256,
    d1Row:row,apiResponse:api});
  if(!regime)return result;
  try{after=await readLocal();}catch{return unknown('MARKET_STORAGE_MISSING');}
  const {compareMarketRegimeStorage}=await import('./market-regime-storage-comparator.mjs');
  const storage=compareMarketRegimeStorage(before,row,after,checked.spec.target);
  if(storage.status==='STATE_UNKNOWN')return unknown(storage.code);
  return {...result,...(storage.status==='FAIL'?{status:'FAIL',code:storage.code}:{}),storageEvidence:storage};
}

 // Production composition boundary: dataRoot and approval are trusted controller
 // context. Request properties cannot override either fixed I/O function.
export async function inspectFixedMarketPublicReadback({dataRoot,request,approvedSource,readApprovedBlob} = {}) {
  const {queryFixedMarketCurrent,fetchFixedMarketPublic} =
    await import('./consumption-r5-d1-api-readback-readonly.mjs');
  return inspectPublicReadback({request,approvedSource,readApprovedBlob,
    queryFixedCurrent:()=>queryFixedMarketCurrent(dataRoot),
    fetchFixedPublic:()=>fetchFixedMarketPublic(),
    readLocal:async()=>{const {readFixedMarketLocal}=await import('./writer-publication-evidence-readonly.mjs');return readFixedMarketLocal(dataRoot);}});
}
