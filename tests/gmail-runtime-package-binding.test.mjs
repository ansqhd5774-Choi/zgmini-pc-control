import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {readRuntimeZip,bindOfficialRuntime} from '../tools/gmail-runtime-package-binding.mjs';
import {planRuntimeInventory} from '../tools/gmail-runtime-build-contract.mjs';
function zip(entries){
 const locals=[],centrals=[];let offset=0;
 for(const e of entries){
  const name=Buffer.from(e.path),data=Buffer.from(e.data??'abc'),method=e.method??0,packed=method===8?deflateRawSync(data):data;
  let crc=0xffffffff;for(const v of data){crc^=v;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^0xffffffff)>>>0;
  const l=Buffer.alloc(30),c=Buffer.alloc(46);
  l.writeUInt32LE(0x04034b50);l.writeUInt16LE(20,4);l.writeUInt16LE(e.flags??0,6);l.writeUInt16LE(method,8);l.writeUInt32LE(crc,14);l.writeUInt32LE(packed.length,18);l.writeUInt32LE(data.length,22);l.writeUInt16LE(name.length,26);
  c.writeUInt32LE(0x02014b50);c.writeUInt16LE(20,6);c.writeUInt16LE(e.flags??0,8);c.writeUInt16LE(method,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(e.attr??0,38);c.writeUInt32LE(offset,42);
  locals.push(l,name,packed);centrals.push(c,name);offset+=l.length+name.length+packed.length;
 }
 const central=Buffer.concat(centrals),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16);
 return Buffer.concat([...locals,central,end]);
}
test('stored and deflated files',()=>assert.deepEqual(readRuntimeZip(zip([{path:'a'},{path:'b',method:8}])).map(e=>e.bytes.toString()),['abc','abc']));
test('empty directory',()=>assert.equal(readRuntimeZip(zip([{path:'dir/',data:''},{path:'dir/a'}])).length,1));
for(const path of ['../x','/x','C:/x','a\\b','NUL.txt','a.','a//b'])test('reject path '+path,()=>assert.throws(()=>readRuntimeZip(zip([{path}])),/RUNTIME_PATH/));
test('case duplicate',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a'},{path:'A'}])),/ZIP_DUPLICATE/));
test('symlink',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a',attr:0xa0000000}])),/ZIP_LINK/));
test('reparse',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a',attr:0x400}])),/ZIP_LINK/));
test('encrypted',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a',flags:1}])),/ZIP_FEATURE/));
test('descriptor unsupported',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a',flags:8}])),/ZIP_FEATURE/));
test('CRC corruption',()=>{const b=zip([{path:'a'}]);b[31]^=1;assert.throws(()=>readRuntimeZip(b),/ZIP_CRC/);});
test('local name mismatch',()=>{const b=zip([{path:'a'}]);b[30]=98;assert.throws(()=>readRuntimeZip(b),/ZIP_LOCAL_MISMATCH/);});
test('truncated archive',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a'}]).subarray(0,-1)),/ZIP_END/));
test('untrusted package rejected',()=>assert.throws(()=>bindOfficialRuntime(zip([{path:'a'}])),/RUNTIME_PACKAGE_DIGEST/));
test('inventory deterministic and unauthorized',()=>{const entries=['python.exe','python315.dll','Lib/encodings/__init__.py',...Array.from({length:2300},(_,i)=>'Lib/f'+i+'.py')].map(path=>({path,kind:'file',bytes:Buffer.from('x')}));const a=planRuntimeInventory(entries),b=planRuntimeInventory(entries.reverse());assert.equal(a.manifestSha256,b.manifestSha256);assert.equal(a.packageBindingVerified,false);assert.equal(a.installationAuthorized,false);});

test('overlapping local records rejected',()=>{const b=zip([{path:'a'},{path:'b'}]);const end=b.length-22,central=b.readUInt32LE(end+16);b.writeUInt32LE(0,central+47+42);assert.throws(()=>readRuntimeZip(b),/ZIP_LOCAL_MISMATCH|ZIP_OVERLAP/);});
test('expansion limit rejected before inflation',()=>{const b=zip([{path:'a',method:8}]);const central=b.readUInt32LE(b.length-22+16);b.writeUInt32LE(128*1024*1024+1,22);b.writeUInt32LE(128*1024*1024+1,central+24);assert.throws(()=>readRuntimeZip(b),/ZIP_EXPANSION/);});
test('directory data rejected',()=>assert.throws(()=>readRuntimeZip(zip([{path:'dir/'}])),/ZIP_DIRECTORY_DATA/));
test('unsupported compression rejected',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a',method:99}])),/ZIP_FEATURE/));
test('multi disk rejected',()=>{const b=zip([{path:'a'}]);b.writeUInt16LE(1,b.length-22+4);assert.throws(()=>readRuntimeZip(b),/ZIP_DIRECTORY/);});
test('inventory path collision rejected',()=>{const entries=['python.exe','python315.dll','Lib/encodings/__init__.py','Lib',...Array.from({length:2299},(_,i)=>'Lib/f'+i+'.py')].map(path=>({path,kind:'file',bytes:Buffer.from('x')}));assert.throws(()=>planRuntimeInventory(entries),/RUNTIME_PATH_COLLISION/);});
test('inventory cache rejected',()=>{const entries=['python.exe','python315.dll','Lib/encodings/__init__.py','Lib/__pycache__/x.pyc',...Array.from({length:2299},(_,i)=>'Lib/f'+i+'.py')].map(path=>({path,kind:'file',bytes:Buffer.from('x')}));assert.throws(()=>planRuntimeInventory(entries),/RUNTIME_CACHE/);});
