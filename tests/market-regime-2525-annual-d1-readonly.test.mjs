import test from 'node:test';
import assert from 'node:assert/strict';
import {compareAnnualRows,inspectMarketRegimeAnnualD1} from '../controller/market-regime-2525-annual-d1-readonly.mjs';
const row=(snapshot_key,body='{}',stored_at=1)=>({snapshot_key,body,stored_at});
test('annual comparison separates exact, missing and mismatched rows',()=>{
 const a=[row('2026-01-01'),row('2026-01-02'),row('2026-01-03')];
 const b=[row('2026-01-01'),row('2026-01-02','{"changed":true}'),row('2026-01-04')];
 assert.deepEqual(compareAnnualRows(a,b),{localCount:3,d1Count:3,matchedDates:['2026-01-01'],localOnly:['2026-01-03'],d1Only:['2026-01-04'],mismatch:['2026-01-02']});
 assert.throws(()=>compareAnnualRows([a[0],a[0]],b),/DUPLICATE_SNAPSHOT/);
});
test('relative data root is rejected without reads',async()=>{const r=await inspectMarketRegimeAnnualD1('relative');assert.equal(r.code,'INVALID_DATA_ROOT');assert.equal(r.d1Writes,0);});
