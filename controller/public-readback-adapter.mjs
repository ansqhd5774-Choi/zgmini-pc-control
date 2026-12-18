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
  queryFixedCurrent,fetchFixedPublic} = {}) {
  const loaded = await loadPublicReadbackSpec({request,approvedSource,readApprovedBlob});
  if (!loaded.ok) return unknown(loaded.code);
  const checked = validatePublicReadbackSpec(loaded.bytes,loaded.sha256);
  if (!checked.ok) return unknown(checked.code);
  if (checked.spec.fields.some(f =>
    getPublicReadbackField(checked.spec.target,f.id)?.operator !== f.operator))
    return unknown('FIELD_NOT_APPROVED');
  if (typeof queryFixedCurrent !== 'function' || typeof fetchFixedPublic !== 'function')
    return unknown('FIXED_READBACK_UNAVAILABLE');
  let row, api;
  try { row = await queryFixedCurrent(); }
  catch { return unknown('D1_READ_UNVERIFIED'); }
  if (!row) return unknown('D1_CURRENT_MISSING');
  try { api = await fetchFixedPublic(); }
  catch { return unknown('API_UNAVAILABLE'); }
  return comparePublicReadback({specBytes:loaded.bytes,expectedSha256:loaded.sha256,
    d1Row:row,apiResponse:api});
}

 // Production composition boundary: dataRoot and approval are trusted controller
 // context. Request properties cannot override either fixed I/O function.
export async function inspectFixedMarketPublicReadback({dataRoot,request,approvedSource,readApprovedBlob} = {}) {
  const {queryFixedMarketCurrent,fetchFixedMarketPublic} =
    await import('./consumption-r5-d1-api-readback-readonly.mjs');
  return inspectPublicReadback({request,approvedSource,readApprovedBlob,
    queryFixedCurrent:()=>queryFixedMarketCurrent(dataRoot),
    fetchFixedPublic:()=>fetchFixedMarketPublic()});
}
