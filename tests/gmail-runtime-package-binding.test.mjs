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
test('missing descriptor rejected',()=>assert.throws(()=>readRuntimeZip(zip([{path:'a',flags:8}])),/ZIP_DESCRIPTOR/));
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

function zip64(){
 const b=zip([{path:'a'}]),end=b.length-22,old=b.subarray(end),record=Buffer.alloc(56),locator=Buffer.alloc(20),e=Buffer.from(old);
 record.writeUInt32LE(0x06064b50);record.writeBigUInt64LE(44n,4);record.writeBigUInt64LE(1n,24);record.writeBigUInt64LE(1n,32);record.writeBigUInt64LE(BigInt(old.readUInt32LE(12)),40);record.writeBigUInt64LE(BigInt(old.readUInt32LE(16)),48);
 locator.writeUInt32LE(0x07064b50);locator.writeBigUInt64LE(BigInt(end),8);locator.writeUInt32LE(1,16);
 e.writeUInt16LE(65535,8);e.writeUInt16LE(65535,10);e.writeUInt32LE(0xffffffff,12);e.writeUInt32LE(0xffffffff,16);
 return Buffer.concat([b.subarray(0,end),record,locator,e]);
}
test('ZIP64 directory accepted',()=>assert.equal(readRuntimeZip(zip64())[0].bytes.toString(),'abc'));
test('ZIP64 locator missing',()=>{const b=zip64();b.writeUInt32LE(0,b.length-42);assert.throws(()=>readRuntimeZip(b),/ZIP64_LOCATOR/);});
test('ZIP64 record offset out of range',()=>{const b=zip64();b.writeBigUInt64LE(2n**63n,b.length-34);assert.throws(()=>readRuntimeZip(b),/ZIP64_RANGE/);});
test('ZIP64 multi disk rejected',()=>{const b=zip64();b.writeUInt32LE(2,b.length-26);assert.throws(()=>readRuntimeZip(b),/ZIP64_LOCATOR/);});
test('ZIP64 count conflict',()=>{const b=zip64();b.writeBigUInt64LE(2n,b.length-98+24);assert.throws(()=>readRuntimeZip(b),/ZIP64_CONFLICT/);});
test('ZIP64 missing entry extra',()=>{const b=zip([{path:'a'}]);const p=b.readUInt32LE(b.length-6);b.writeUInt32LE(0xffffffff,p+24);assert.throws(()=>readRuntimeZip(b),/ZIP64_EXTRA_LENGTH/);});
function entry64(){
 const b=zip([{path:'a'}]),p=b.readUInt32LE(b.length-6),l=Buffer.from(b.subarray(0,31)),c=Buffer.from(b.subarray(p,b.length-22)),e=Buffer.from(b.subarray(b.length-22));
 const lx=Buffer.alloc(20),cx=Buffer.alloc(28);
 lx.writeUInt16LE(1);lx.writeUInt16LE(16,2);lx.writeBigUInt64LE(3n,4);lx.writeBigUInt64LE(3n,12);
 cx.writeUInt16LE(1);cx.writeUInt16LE(24,2);cx.writeBigUInt64LE(3n,4);cx.writeBigUInt64LE(3n,12);cx.writeBigUInt64LE(0n,20);
 l.writeUInt32LE(0xffffffff,18);l.writeUInt32LE(0xffffffff,22);l.writeUInt16LE(20,28);
 c.writeUInt32LE(0xffffffff,20);c.writeUInt32LE(0xffffffff,24);c.writeUInt32LE(0xffffffff,42);c.writeUInt16LE(28,30);
 e.writeUInt32LE(c.length+cx.length,12);e.writeUInt32LE(p+lx.length,16);
 return Buffer.concat([l,lx,b.subarray(31,p),c,cx,e]);
}
test('ZIP64 entry sizes and offset accepted',()=>assert.equal(readRuntimeZip(entry64())[0].bytes.toString(),'abc'));
test('ZIP64 local size mismatch',()=>{const b=entry64();b.writeBigUInt64LE(4n,35);assert.throws(()=>readRuntimeZip(b),/ZIP_LOCAL_MISMATCH/);});
test('ZIP64 entry range rejected',()=>{const b=entry64();b.writeBigUInt64LE(2n**63n,35);assert.throws(()=>readRuntimeZip(b),/ZIP64_RANGE/);});

function descriptorZip(signed,wide){
 const b=zip([{path:'a',flags:8}]),p=b.readUInt32LE(b.length-6),l=Buffer.from(b.subarray(0,p)),c=b.subarray(p,b.length-22),e=Buffer.from(b.subarray(b.length-22));
 const d=Buffer.alloc((signed?4:0)+(wide?20:12)),q=signed?4:0;
 if(signed)d.writeUInt32LE(0x08074b50);
 d.writeUInt32LE(l.readUInt32LE(14),q);
 if(wide){d.writeBigUInt64LE(3n,q+4);d.writeBigUInt64LE(3n,q+12);}else{d.writeUInt32LE(3,q+4);d.writeUInt32LE(3,q+8);}
 l.fill(0,14,26);e.writeUInt32LE(p+d.length,16);
 return Buffer.concat([l,d,c,e]);
}
for(const signed of [false,true])for(const wide of [false,true])test('descriptor '+signed+'/'+wide,()=>assert.equal(readRuntimeZip(descriptorZip(signed,wide))[0].bytes.toString(),'abc'));
test('descriptor CRC mismatch',()=>{const b=descriptorZip(true,false);b[38]^=1;assert.throws(()=>readRuntimeZip(b),/ZIP_DESCRIPTOR/);});
test('descriptor size mismatch',()=>{const b=descriptorZip(false,false);b.writeUInt32LE(4,38);assert.throws(()=>readRuntimeZip(b),/ZIP_DESCRIPTOR/);});
test('MSIX exact content types name',()=>assert.equal(readRuntimeZip(zip([{path:'[Content_Types].xml'}]),{msix:true})[0].path,'[Content_Types].xml'));
test('runtime content types name rejected',()=>assert.throws(()=>readRuntimeZip(zip([{path:'[Content_Types].xml'}])),/RUNTIME_PATH/));
test('MSIX arbitrary bracket name rejected',()=>assert.throws(()=>readRuntimeZip(zip([{path:'[other].xml'}]),{msix:true}),/RUNTIME_PATH/));

function emptyDescriptorZip({gap=0,reverse=false}={}){
 const b=zip([{path:'templates/template.py',data:'',method:8,flags:8},{path:'next'}]);
 const p=b.readUInt32LE(b.length-6),firstSize=46+Buffer.byteLength('templates/template.py');
 const c1=Buffer.from(b.subarray(p,p+firstSize)),c2=Buffer.from(b.subarray(p+firstSize,b.length-22));
 const next=c2.readUInt32LE(42),l=Buffer.from(b.subarray(0,next)),e=Buffer.from(b.subarray(b.length-22));
 assert.equal(l.readUInt32LE(18),2);assert.equal(l.readUInt32LE(22),0);
 l.fill(0,14,26);
 const d=Buffer.from('504b07080000000002000000000000000000000000000000','hex');
 c2.writeUInt32LE(next+d.length+gap,42);e.writeUInt32LE(p+d.length+gap,16);
 return Buffer.concat([l,d,Buffer.alloc(gap),b.subarray(next,p),...(reverse?[c2,c1]:[c1,c2]),e]);
}
test('MSIX observed empty deflate descriptor resolves to exact 24 byte boundary',()=>{
 const a=readRuntimeZip(emptyDescriptorZip(),{msix:true});assert.equal(a[0].bytes.length,0);assert.equal(a[1].bytes.toString(),'abc');
});
test('descriptor trailing gap rejected',()=>assert.throws(()=>readRuntimeZip(emptyDescriptorZip({gap:1})),/ZIP_DESCRIPTOR/));
test('descriptor physical boundary independent of central ordering',()=>{
 const a=readRuntimeZip(emptyDescriptorZip({reverse:true}));assert.equal(a[0].path,'next');assert.equal(a[1].bytes.length,0);
});
