import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {claimIndependentCasReceipt,finalizeIndependentCasReceipt,ensureTrustedIndependentCasDirectory} from '../tools/independent-cas-receipt-store.mjs';
const valid='12345678-1234-4234-8234-123456789abc';
function setup(t,id=valid){const directory=fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()),'receipt-id-'));t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));return {directory,request:{requestId:id},issueNumber:9,at:'2026-11-29T00:00:00.000Z'};}
test('reject path traversal request id',t=>{const x=setup(t,'../../outside');assert.equal(claimIndependentCasReceipt(x).status,'BLOCKED');});
test('reject malformed request id on finalize',t=>{const x=setup(t,'../bad');assert.equal(finalizeIndependentCasReceipt({...x,status:'PASS',code:'OK'}).status,'BLOCKED');});
test('reject symlink running receipt',t=>{const x=setup(t);const target=path.join(x.directory,'target');fs.writeFileSync(target,'{}');fs.symlinkSync(target,path.join(x.directory,valid+'.json'));assert.equal(finalizeIndependentCasReceipt({...x,status:'PASS',code:'OK'}).status,'BLOCKED');});

test('reject symlinked ancestor and do not create receipts through it',t=>{
 const x=setup(t),parent=path.dirname(x.directory),base=path.basename(x.directory);
 const alias=path.join(parent,base+'-alias');
 fs.symlinkSync(parent,alias,'junction');
 const redirected=path.join(alias,base,'nested');
 assert.throws(()=>ensureTrustedIndependentCasDirectory(redirected,parent),/RECEIPT_DIRECTORY_UNTRUSTED/);
 assert.equal(fs.existsSync(path.join(x.directory,'nested')),false);
});
test('create missing receipt directory one verified component at a time',t=>{
 const x=setup(t),target=path.join(x.directory,'nested','receipts');
 assert.equal(ensureTrustedIndependentCasDirectory(target,x.directory),target);
 assert.equal(fs.lstatSync(target).isDirectory(),true);
});
