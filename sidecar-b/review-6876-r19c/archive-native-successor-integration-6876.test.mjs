import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const archive=fs.readFileSync(path.join(here,'archive-run.mjs'),'utf8');
const launcher=fs.readFileSync(path.join(here,'core-release-launcher.mjs'),'utf8');
const contract=fs.readFileSync(path.join(here,'archive-native-successor-contract-6876.mjs'),'utf8');
const v3=fs.readFileSync(path.join(here,'..','approved','archive-run-w06-v3.mjs'));
const v3Sha=createHash('sha256').update(v3).digest('hex');

function handoff(source){
 const start=source.indexOf('const archiveHandoff6876=(()=>{');
 const end=source.indexOf('\n})();',start);
 assert.ok(start>=0&&end>start,'handoff block missing');
 return source.slice(start,end+6);
}

test('existing V3 approved bytes remain exact and unchanged',()=>{
 assert.equal(v3Sha,'894411dea16462c4ee305f7ec80102d81662063f5f76c8a8384f04977e860ac3');
});

test('producer and consumer transport implementations remain byte-identical',()=>{
 assert.equal(handoff(launcher),handoff(archive));
});

test('successor contract is imported only by review Archive candidate',()=>{
 assert.match(archive,/from '\.\/archive-native-successor-contract-6876\.mjs'/);
 assert.doesNotMatch(launcher,/archive-native-successor-contract-6876/);
});

test('Native duplicate skip is gated by same-outer identity and separated source contract',()=>{
 assert.match(archive,/compareInvocation\(\{\.\.\.r,consumer\}\)\.eligible/);
 assert.match(archive,/evaluateArchiveDuplicateHandoff\(/);
 assert.match(archive,/merge-base','--is-ancestor',LEGACY_APPROVED_BASELINE_6876/);
 assert.match(archive,/nativeSelection:cfg\.coreRelease/);
 assert.match(archive,/writer,\s*publication,/);
 assert.match(archive,/decision\.eligible===true&&decision\.skipDuplicateArchive===true/);
});

test('Native completion, launch receipt, Writer cycle and publication are all bound',()=>{
 const fixed=archive.slice(archive.indexOf('function fixedReceiptMatches'),archive.indexOf('\n }\n function produce',archive.indexOf('function fixedReceiptMatches')));
 for(const text of [
  "actual.status!=='CHILD_EXIT_OBSERVED'",
  'actual.exitCode!==0',
  "local-core-completed-last-run.json",
  "local-writer-last-run.json",
  "local-publication-ledger.json",
  'LEGACY_APPROVED_BASELINE_6876',
  'producerProcessCreatedAt:r.producer.processCreatedMs',
  'consumerProcessCreatedAt:consumer.processCreatedMs',
 ]) assert.ok(fixed.includes(text),'missing binding: '+text);
});

test('Legacy and Native SHA roles are distinct; V3 pin is not rewritten',()=>{
 assert.match(archive,/const APPROVED='c8ed53a3991212dd1778742cda8a86ac133e0796'/);
 assert.match(contract,/LEGACY_APPROVED_BASELINE_6876/);
 assert.match(contract,/nativeSelection\?\.source/);
 assert.match(contract,/completed\?\.coreCheckoutSourceSha/);
 assert.doesNotMatch(contract,/allBusinessDataVerified/);
});

test('failed successor proof falls through to the existing explicit V3 preflight block',()=>{
 const runStart=archive.indexOf('export async function run(');
 const skip=archive.indexOf('archiveHandoff6876.consume()',runStart);
 const preflight=archive.indexOf('const cfg=approvedCheck()',runStart);
 assert.ok(skip>runStart&&preflight>skip);
 assert.match(archive.slice(skip,preflight),/report\.status='RETIRED_NATIVE_DUPLICATE'/);
 assert.match(archive.slice(preflight,preflight+100),/approvedCheck/);
});

test('candidate preserves existing Archive algorithms and performs no schema changes',()=>{
 assert.ok(!archive.includes('DROP TABLE'));
 assert.ok(!archive.includes('CREATE TABLE'));
 assert.match(archive,/cnnGroup\(/);
 assert.match(archive,/cnnMerge\(/);
 assert.match(archive,/compositeSample\(/);
 assert.match(archive,/compositeMerge\(/);
 assert.match(archive,/publishVerifiedChecks\(/);
});
