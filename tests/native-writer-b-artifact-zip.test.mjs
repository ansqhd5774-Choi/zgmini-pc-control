import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {parseNativeWriterBArtifactZip} from '../agent-handoff/native-writer-b-artifact-zip.mjs';

const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function zip(files){
 const locals=[],centrals=[];let offset=0;
 for(const f of files){const name=Buffer.from(f.name),data=Buffer.from(f.content),compressed=deflateRawSync(data),crc=crc32(data);
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x808,6);h.writeUInt16LE(8,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(compressed.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
  const descriptor=Buffer.alloc(16);descriptor.writeUInt32LE(0x08074b50,0);descriptor.writeUInt32LE(crc,4);descriptor.writeUInt32LE(compressed.length,8);descriptor.writeUInt32LE(data.length,12);locals.push(h,name,compressed,descriptor);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE((3<<8)|20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x808,8);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(compressed.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE((0x8000<<16)>>>0,38);c.writeUInt32LE(offset,42);
  centrals.push(c,name);offset+=h.length+name.length+compressed.length+descriptor.length;
 }
 const central=Buffer.concat(centrals),local=Buffer.concat(locals),end=Buffer.alloc(22);
 end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(local.length,16);
 return Buffer.concat([local,central,end]);
}
const run='46153936719',stem='setup-preflight';
const json={schema:'ZGMINI_CI_NATIVE_WRITER_B_FAILURE_V1',runId:run,attempt:1,stage:'preflight',status:'WRITER_B_SETUP_STOP',code:'WRITER_B_NATIVE_CHECKOUT_APPROVAL_DRIFT_STOP',requestId:null,installEffect:'NOT_STARTED',retry:'READ_ONLY_RECONCILE_NO_REEXECUTE'};
const txt='RUN_ID=46153936719\nSTAGE=preflight\nSTATUS=WRITER_B_SETUP_STOP\nCODE=WRITER_B_NATIVE_CHECKOUT_APPROVAL_DRIFT_STOP\nREQUEST_ID=UNVERIFIED\nINSTALL_EFFECT=NOT_STARTED\nRETRY=READ_ONLY_RECONCILE_NO_REEXECUTE\n';
const files=[{name:'zgmini-ci-native-writer-b-'+run+'-'+stem+'.json',content:JSON.stringify(json)},{name:'zgmini-ci-native-writer-b-'+run+'-'+stem+'.txt',content:txt}];
const archive=zip(files),digest='sha256:'+createHash('sha256').update(archive).digest('hex');
const parse=(overrides={})=>parseNativeWriterBArtifactZip({runId:run,zipBytes:archive,expectedSize:archive.length,expectedDigest:digest,...overrides});
test('valid bounded ZIP verifies digest, two files and JSON/TXT receipt',()=>{const r=parse();assert.equal(r.state,'PAIR_CONSISTENT_DIAGNOSTICS_BOUNDED');assert.equal(r.archiveDigestVerified,true);assert.equal(r.fileCount,2);assert.equal(r.receipt.installationVerified,false);});
test('wrong digest, wrong size and malformed EOCD fail closed',()=>{assert.equal(parse({expectedDigest:'sha256:'+'0'.repeat(64)}).reason,'ARCHIVE_DIGEST_MISMATCH');assert.equal(parse({expectedSize:archive.length+1}).reason,'ARCHIVE_METADATA_INVALID');const broken=Buffer.from(archive);broken[broken.length-22]=0;assert.equal(parse({zipBytes:broken,expectedSize:broken.length}).reason,'ARCHIVE_DIGEST_MISMATCH');});
test('path traversal, extra file and mismatched run filenames fail closed',()=>{for(const f of [[{...files[0],name:'../evil.json'},files[1]],[...files,{name:'extra.txt',content:'x'}],[{...files[0],name:files[0].name.replace(run,'46153936720')},files[1]]]){const b=zip(f),d='sha256:'+createHash('sha256').update(b).digest('hex');assert.equal(parseNativeWriterBArtifactZip({runId:run,zipBytes:b,expectedSize:b.length,expectedDigest:d}).state,'EVIDENCE_UNVERIFIED');}});
test('compressed bomb and corrupt entry checksum are rejected',()=>{const huge=zip([{name:files[0].name,content:'A'.repeat(9000)},files[1]]),d='sha256:'+createHash('sha256').update(huge).digest('hex');assert.equal(parseNativeWriterBArtifactZip({runId:run,zipBytes:huge,expectedSize:huge.length,expectedDigest:d}).reason,'ZIP_ENTRY_LIMIT_OR_FLAGS');const corrupt=Buffer.from(archive);corrupt[35]^=0xff;const cd='sha256:'+createHash('sha256').update(corrupt).digest('hex');assert.equal(parseNativeWriterBArtifactZip({runId:run,zipBytes:corrupt,expectedSize:corrupt.length,expectedDigest:cd}).state,'EVIDENCE_UNVERIFIED');}});
