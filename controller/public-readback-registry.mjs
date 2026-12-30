// Fixed public projections; no caller-controlled paths or expressions.
const day = v => typeof v === 'string' && /^20\d{2}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v + 'T00:00:00Z')) &&
  new Date(v + 'T00:00:00Z').toISOString().slice(0,10) === v;
const score = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
const iso = v => typeof v === 'string' && Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString() === v;
const oneOf = (...values) => v => values.includes(v);
const scalar = (read, valid) => Object.freeze({ operator: 'equal', read, valid });
const METHOD = 'EMPLOYMENT_R54_STORED_4FACTOR_R1';
const EVENT = 'R54_STORED_CALCULATION_EVENT_R1';
const common = {
  asOfDate: scalar(b => b.asOfDate, day),
  score: scalar((b,d) => d.score, score),
};
const registry = Object.freeze({
  rates: Object.freeze({
    ...common,
    status: scalar((b,d) => d.status, oneOf('READY')),
    modelVersion: scalar((b,d) => d.modelVersion, oneOf('RATE_R3')),
    trend: Object.freeze({
      operator: 'ordered-series-digest',
      read: (b,d) => {
        if (d.trend == null) return d.trend;
        if (!Array.isArray(d.trend) || d.trend.length > 520) return false;
        return d.trend.map(p => ({date:p?.label ?? p?.date,value:p?.value,
          conflictingDate:p?.label != null && p?.date != null && p.label !== p.date}));
      },
      valid: (v,b) => Array.isArray(v) && v.length > 0 && v.length <= 520 &&
        v.every((p,i) => !p.conflictingDate && day(p.date) && score(p.value) &&
          p.date <= b.asOfDate && (i === 0 || v[i-1].date < p.date)),
    }),
    trendLastDate: scalar((b,d) => Array.isArray(d.trend) ? (d.trend.at(-1)?.label ?? d.trend.at(-1)?.date) : undefined, day),
    trendLastScore: scalar((b,d) => Array.isArray(d.trend) ? d.trend.at(-1)?.value : undefined, score),
    ...Object.fromEntries(['week','month','threeMonth','sixMonth','year'].map(id =>
      [id,scalar((b,d) => d.scoreComparisons?.[id],v => Number.isFinite(v) && v >= -100 && v <= 100)])),
  }),
  marketRegime: Object.freeze({
    asOfDate: scalar(b => b.asOfDate, day),
    status: scalar((b,d) => d.status, oneOf('READY')),
    currentDate: scalar((b,d) => d.current?.date, day),
    displayState: scalar((b,d) => d.current?.displayState, v => Number.isInteger(v) && v >= 1 && v <= 16),
    provisional: scalar((b,d) => d.current?.provisional, v => typeof v === 'boolean'),
    points: Object.freeze({
      operator: 'ordered-series-digest',
      read: (b,d) => d.points,
      valid: (v,b) => Array.isArray(v) && v.length >= 11 && v.length <= 370 &&
        v.every((p,i) => day(p?.date) && ['leading','lagging','q1','q3'].every(k => score(p[k])) &&
          p.q1 <= p.q3 && (i === 0 || v[i-1].date < p.date)) &&
        v.at(-1).date === b.asOfDate,
    }),
  }),
  rates: Object.freeze({
    ...common,
    status: scalar((b,d) => d.status, oneOf('READY')),
    modelVersion: scalar((b,d) => d.modelVersion, oneOf('RATE_R3')),
    trend: Object.freeze({
      operator: 'ordered-series-digest',
      read: (b,d) => {
        if (d.trend == null) return d.trend;
        if (!Array.isArray(d.trend) || d.trend.length > 520) return false;
        return d.trend.map(p => ({date:p?.label ?? p?.date,value:p?.value,
          conflictingDate:p?.label != null && p?.date != null && p.label !== p.date}));
      },
      valid: (v,b) => Array.isArray(v) && v.length > 0 && v.length <= 520 &&
        v.every((p,i) => !p.conflictingDate && day(p.date) && score(p.value) &&
          p.date <= b.asOfDate && (i === 0 || v[i-1].date < p.date)),
    }),
    trendLastDate: scalar((b,d) => Array.isArray(d.trend) ? (d.trend.at(-1)?.label ?? d.trend.at(-1)?.date) : undefined, day),
    trendLastScore: scalar((b,d) => Array.isArray(d.trend) ? d.trend.at(-1)?.value : undefined, score),
    ...Object.fromEntries(['week','month','threeMonth','sixMonth','year'].map(id =>
      [id,scalar((b,d) => d.scoreComparisons?.[id],v => Number.isFinite(v) && v >= -100 && v <= 100)])),
  }),
  consumption: Object.freeze({
    ...common,
    status: scalar((b,d) => d.status, oneOf('READY','PARTIAL')),
    methodologyVersion: scalar((b,d) => d.methodologyVersion, oneOf('CONSUMPTION_R65')),
    historyMode: scalar((b,d) => d.historyMode, oneOf('STORED_DAILY_R65')),
    observationDate: scalar((b,d) => d.observationDate ?? d.consumptionDisplay?.observationDate ?? d.updatedAt, day),
    updatedAt: scalar((b,d) => d.updatedAt, day),
    trend: Object.freeze({
      operator: 'ordered-series-digest',
      read: (b,d) => {
        if (d.trend == null) return d.trend;
        if (!Array.isArray(d.trend) || d.trend.length > 370) return false;
        return d.trend.map(p => ({ date: p?.date, value: p?.value }));
      },
      valid: (v,b) => Array.isArray(v) && v.length > 0 && v.length <= 370 &&
        v.every((p,i) => day(p.date) && score(p.value) && p.date <= b.asOfDate &&
          (i === 0 || v[i-1].date < p.date)),
    }),
  }),
  employment: Object.freeze({
    ...common,
    status: scalar((b,d) => d.status, oneOf('READY')),
    methodologyVersion: scalar((b,d) => d.methodologyVersion, oneOf(METHOD)),
    calculatedAt: scalar((b,d) => d.lastCalculationEvent?.calculatedAt, iso),
    trend: Object.freeze({
      operator: 'ordered-series-digest',
      read: (b,d) => {
        if (d.trend == null) return d.trend;
        if (!Array.isArray(d.trend) || d.trend.length > 370) return false;
        return d.trend.map(p => ({
          date: p?.label ?? p?.date,
          value: p?.value,
          pointKind: p?.pointKind,
          calculatedAt: p?.calculatedAt,
          conflictingDate: p?.label != null && p?.date != null && p.label !== p.date,
        }));
      },
      valid: (v,b) => Array.isArray(v) && v.length > 0 && v.length <= 370 &&
        v.every((p,i) => !p.conflictingDate && day(p.date) && score(p.value) &&
          p.date <= b.asOfDate && (i === 0 || v[i-1].date < p.date) &&
          ((p.pointKind === undefined && p.calculatedAt === undefined) ||
            (p.pointKind === EVENT && iso(p.calculatedAt) &&
              p.calculatedAt.slice(0,10) === p.date))) &&
        v.at(-1).date === b.asOfDate &&
        v.at(-1).pointKind === EVENT &&
        v.at(-1).value === selectPublicReadbackDomain(b,'employment')?.score &&
        v.at(-1).calculatedAt === selectPublicReadbackDomain(b,'employment')?.lastCalculationEvent?.calculatedAt,
    }),
    trendLastDate: scalar((b,d) => Array.isArray(d.trend) ? d.trend.at(-1)?.label : undefined, day),
    trendLastScore: scalar((b,d) => Array.isArray(d.trend) ? d.trend.at(-1)?.value : undefined, score),
    trendLastKind: scalar((b,d) => Array.isArray(d.trend) ? d.trend.at(-1)?.pointKind : undefined, oneOf(EVENT)),
    trendLastCalculatedAt: scalar((b,d) => Array.isArray(d.trend) ? d.trend.at(-1)?.calculatedAt : undefined, iso),
  }),
});
export function getPublicReadbackField(target, id) {
  if (!Object.hasOwn(registry,target)) return null;
  const fields = registry[target];
  return Object.hasOwn(fields,id) ? fields[id] : null;
}
export function selectPublicReadbackDomain(body, target) {
  if (!Object.hasOwn(registry,target) || body?.status !== 'SUCCESS' ||
      !day(body.asOfDate)) return null;
  if (target === 'marketRegime') {
    const d = body.marketRegime;
    return d && typeof d === 'object' && !Array.isArray(d) &&
      d.current?.date === body.asOfDate ? d : null;
  }
  if (!Array.isArray(body.domains)) return null;
  const matches = body.domains.filter(d => d?.id === target);
  return matches.length === 1 ? matches[0] : null;
}

// The same registry governs comparison and the public return boundary.
// Only typed scalars and a bounded chart digest may cross this boundary.
export function projectPublicReadbackResult(value) {
  const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.slice().sort().join('|');
  const hash=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
  const regime=['marketRegime','rates'].includes(value?.target);
  if(!exact(value,['schema','status','code','target','specSha256','d1StoredAt','apiHttpStatus','fields','providerCalls','d1Writes','operationalWrites',...(regime?['storageEvidence']:[])])||
      value.schema!=='ZGMINI_PUBLIC_READBACK_RESULT_V1'||!Object.hasOwn(registry,value.target)||!hash(value.specSha256)||
      !Number.isSafeInteger(value.d1StoredAt)||value.d1StoredAt<=0||value.apiHttpStatus!==200||
      value.providerCalls!==0||value.d1Writes!==0||value.operationalWrites!==0||
      !Array.isArray(value.fields)||value.fields.length<1||value.fields.length>32)return null;
  const ids=new Set(),fields=[];
  const side=(v,field)=>{
    if(exact(v,['status'])&&['MISSING','INVALID'].includes(v.status))return {status:v.status};
    if(!exact(v,['status','value'])||v.status!=='VALID')return null;
    if(field.operator==='ordered-series-digest'){
      const x=v.value;
      if(!exact(x,['count','firstDate','lastDate','sha256'])||!Number.isSafeInteger(x.count)||x.count<1||x.count>(value.target==='rates'?520:370)||!day(x.firstDate)||!day(x.lastDate)||x.firstDate>x.lastDate||!hash(x.sha256))return null;
      return {status:'VALID',value:{count:x.count,firstDate:x.firstDate,lastDate:x.lastDate,sha256:x.sha256}};
    }
    if(!field.valid(v.value))return null;
    return {status:'VALID',value:v.value};
  };
  for(const row of value.fields){
    if(!exact(row,['id','required','status','d1','api'])||typeof row.required!=='boolean'||ids.has(row.id))return null;
    const field=getPublicReadbackField(value.target,row.id);if(!field)return null;ids.add(row.id);
    const d1=side(row.d1,field),api=side(row.api,field);if(!d1||!api)return null;
    const status=d1.status==='INVALID'||api.status==='INVALID'?'INVALID':d1.status==='MISSING'||api.status==='MISSING'?'MISSING':JSON.stringify(d1.value)===JSON.stringify(api.value)?'MATCH':'MISMATCH';
    if(row.status!==status)return null;
    fields.push({id:row.id,required:row.required,status,d1,api});
  }
  const failed=fields.some(f=>['INVALID','MISMATCH'].includes(f.status)||(f.required&&f.status==='MISSING'));
  const partial=fields.some(f=>f.status==='MISSING');
  let storage;
  if(regime){
    const e=value.storageEvidence;
    if(!exact(e,['status','code','storedAt','sqliteSha256','jsonSha256','d1Sha256','providerCalls','d1Writes','operationalWrites'])||
      e.storedAt!==value.d1StoredAt||e.providerCalls!==0||e.d1Writes!==0||e.operationalWrites!==0||
      ![e.sqliteSha256,e.jsonSha256,e.d1Sha256].every(hash))return null;
    const matched=e.sqliteSha256===e.jsonSha256&&e.sqliteSha256===e.d1Sha256;
    if(e.status!==(matched?'PASS':'FAIL')||e.code!==(matched?'MARKET_STORAGE_MATCHED':'MARKET_STORAGE_HASH_MISMATCH'))return null;
    storage={...e};
  }
  const storageFailed=storage?.status==='FAIL';
  const status=failed||storageFailed?'FAIL':partial?'PARTIAL':'PASS',code=storageFailed?'MARKET_STORAGE_HASH_MISMATCH':failed?'PUBLIC_FIELDS_NOT_MATCHED':partial?'PUBLIC_FIELDS_INCOMPLETE':'PUBLIC_FIELDS_MATCHED';
  if(value.status!==status||value.code!==code)return null;
  const out={schema:value.schema,status,code,target:value.target,specSha256:value.specSha256,d1StoredAt:value.d1StoredAt,apiHttpStatus:200,fields,...(regime?{storageEvidence:storage}:{}),providerCalls:0,d1Writes:0,operationalWrites:0};
  return Buffer.byteLength(JSON.stringify(out),'utf8')<=16384?out:null;
}
