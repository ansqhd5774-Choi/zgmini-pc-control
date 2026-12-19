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
      !day(body.asOfDate) || !Array.isArray(body.domains)) return null;
  const matches = body.domains.filter(d => d?.id === target);
  return matches.length === 1 ? matches[0] : null;
}
