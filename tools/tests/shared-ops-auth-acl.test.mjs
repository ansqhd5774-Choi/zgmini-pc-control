import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readSharedOpsAuthAcl} from '../runner-watchdog.mjs';
const cases=[['write',2],['append',4],['writeEA',16],['deleteChild',64],['writeAttributes',256],['delete',65536],['writeDacl',262144],['writeOwner',524288],['genericWrite',1073741824],['genericAll',268435456]];
let script,paths;
readSharedOpsAuthAcl({run:(_exe,args)=>{script=args.at(-1);paths=[...script.match(/\$paths=@\(([^\n]+)\)/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);return JSON.stringify(paths.map(path=>({path,sddl:'fixture'})));}});
for(const [name,bit] of cases)test('ACL mask blocks '+name,()=>{const mask=Number(script.match(/AccessMask -band (0x[0-9A-F]+)/)[1]);assert.notEqual(mask&bit,0);});
test('read-only mask allowed',()=>assert.equal(Number(script.match(/AccessMask -band (0x[0-9A-F]+)/)[1])&0x120089,0));
test('missing ACL response denied',()=>assert.equal(readSharedOpsAuthAcl({run:()=> '[]'}),null));
test('ACL read failure denied',()=>assert.equal(readSharedOpsAuthAcl({run:()=>{throw Error('denied');}}),null));
test('reordered ACL paths denied',()=>assert.equal(readSharedOpsAuthAcl({run:()=>JSON.stringify([...paths].reverse().map(path=>({path,sddl:'fixture'})))}),null));
test('ACL change changes digest',()=>{const read=sddl=>readSharedOpsAuthAcl({run:()=>JSON.stringify(paths.map(path=>({path,sddl})))});assert.notEqual(read('first'),read('second'));});
for(const [name,bit] of [...cases,['readOnly',0x120089]])test('Windows DACL fixture '+name,{skip:process.platform!=='win32'},()=>{
 const result=readSharedOpsAuthAcl({run:(exe,args,options)=>{
  const fixture=args.at(-1).replace(/ \$item=Get-Item[^\n]*\n[^\n]*\n \$acl=Get-Acl[^\n]*\n \$raw=[^\n]*/, " $raw=[Security.AccessControl.RawSecurityDescriptor]::new('O:SYG:SYD:(A;;0x"+bit.toString(16)+";;;WD)')");
  assert.notEqual(fixture,args.at(-1));
  return execFileSync(exe,[...args.slice(0,-1),fixture],options);
 }});
 if(name==='readOnly')assert.match(result??'',/^[a-f0-9]{64}$/);else assert.equal(result,null);
});
