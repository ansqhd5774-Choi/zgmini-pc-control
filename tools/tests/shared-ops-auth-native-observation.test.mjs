import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {verifySharedAuthNativeObservation as verify} from '../runner-watchdog.mjs';
const bytes=Buffer.from('fixture'),pin=createHash('sha256').update(bytes).digest('hex');
const fixture=()=>({file:'E:\\ZGmini\\file.mjs',pin,result:{bytes:bytes.toString('base64'),rows:['E:\\','E:\\ZGmini','E:\\ZGmini\\file.mjs'].map((path,i)=>({path,filesystem:'NTFS',volumeSerial64:'1'.repeat(16),fileId128:String(i+1).repeat(32),attributes:i===2?0:16,links:1,size:bytes.length,descriptor:Buffer.alloc(20).toString('base64'),sddl:'fixture'}))}});
test('native observation shape and pin',()=>assert.match(verify(fixture()),/^[a-f0-9]{64}$/));
for(const [name,mutate] of [['bytes',f=>f.result.bytes='YQ=='],['duplicate id',f=>f.result.rows[1].fileId128=f.result.rows[0].fileId128],['volume',f=>f.result.rows[1].volumeSerial64='2'.repeat(16)],['reparse',f=>f.result.rows[1].attributes|=1024],['hardlink',f=>f.result.rows[2].links=2],['descriptor',f=>f.result.rows[2].descriptor='YQ=='],['path',f=>f.result.rows[1].path='E:\\Other'],['missing row',f=>f.result.rows.pop()]])test('native observation rejects '+name,()=>{const f=fixture();mutate(f);assert.equal(verify(f),null);});
