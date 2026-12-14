import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readCompanyPublicationLedgers} from '../controller/sec-directory-d1-readback-readonly.mjs';
const sha=value=>createHash('sha256').update(value).digest('hex');
test('fixed local publication ledgers are reduced to bounded hashes and timestamps',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sec-ledger-readonly-'));
 try{
  const home=path.join(root,'pc-writer');fs.mkdirSync(home);
  const storedAt=Date.parse('2026-12-12T12:00:00Z');
  const ionqBody=JSON.stringify({schema:'ZGMINI_COMPANY_SUBMISSIONS_PUBLICATION_V1',ticker:'IONQ',cik:'0001824920',asOf:'2026-12-12',filings:[{accession:'fixture'}]});
  const directoryBody=JSON.stringify({schema:'ZGMINI_COMPANY_PUBLIC_DIRECTORY_V1',asOf:'2026-12-12',entries:[{ticker:'AAA'}]});
  const ionq={schema:'ZGMINI_COMPANY_SUBMISSIONS_PUBLICATION_LEDGER_V1',key:'public:company:ionq:submissions:v1',status:'VERIFIED',sourceSha256:'a'.repeat(64),storedAt,body:ionqBody};
  const directory={schema:'ZGMINI_COMPANY_DIRECTORY_PUBLICATION_LEDGER_V1',key:'public:company:directory:v1',status:'VERIFIED',storedAt,body:directoryBody};
  fs.writeFileSync(path.join(home,'ionq-submissions-publication-ledger.json'),JSON.stringify(ionq));
  fs.writeFileSync(path.join(home,'company-directory-publication-ledger.json'),JSON.stringify(directory));
  const result=readCompanyPublicationLedgers(root);
  assert.equal(result.ionqSubmissions.state,'READY');
  assert.equal(result.ionqSubmissions.bodySha256,sha(ionqBody));
  assert.equal(result.ionqSubmissions.ledgerSha256,sha(Buffer.from(JSON.stringify(ionq))));
  assert.equal(result.ionqSubmissions.storedAt,storedAt);
  assert.equal(result.companyDirectory.state,'READY');
  assert.equal(result.companyDirectory.bodySha256,sha(directoryBody));
  assert.ok(!JSON.stringify(result).includes('fixture'));
  assert.ok(!JSON.stringify(result).includes('IONQ'));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('missing ledgers remain explicit and are not synthesized',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'sec-ledger-missing-'));
 try{
  fs.mkdirSync(path.join(root,'pc-writer'));
  const result=readCompanyPublicationLedgers(root);
  assert.equal(result.ionqSubmissions.state,'NOT_FOUND');
  assert.equal(result.companyDirectory.state,'NOT_FOUND');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
