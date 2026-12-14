import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectPinnedControllerFileEvidence} from '../controller/operations.mjs';

const root='E:/ZGmini/automation/pc-control';
const paths=['controller/common.mjs','controller/engine.mjs'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

function fixture(){
 const entries=new Map(),bytes=new Map();
 for(const [index,relative] of paths.entries()){
  const file=root+'/'+relative.replaceAll('/','\\');
  const parent=file.slice(0,file.lastIndexOf('\\'));
  entries.set(parent,{kind:'directory'});
  const content=Buffer.from('fixed-controller-source-'+index);
  bytes.set(file,content);
  entries.set(file,{kind:'file',size:content.length,mtimeMs:1000+index,ino:200+index,dev:3,nlink:1});
 }
 const filesystem={
  lstatSync(file){
   const entry=entries.get(file);
   if(!entry)throw Object.assign(Error('missing'),{code:'ENOENT'});
   return {isDirectory:()=>entry.kind==='directory',isFile:()=>entry.kind==='file',
    isSymbolicLink:()=>entry.kind==='symlink',size:entry.size,mtimeMs:entry.mtimeMs,
    ino:entry.ino,dev:entry.dev,nlink:entry.nlink};
  },
  readFileSync(file){
   const value=bytes.get(file);
   if(!value)throw Error('unreadable');
   return value;
  }
 };
 const controllerFiles={};
 for(const relative of paths){
  const file=root+'/'+relative.replaceAll('/','\\');
  controllerFiles[relative]=hash(bytes.get(file));
 }
 return {entries,bytes,filesystem,host:{controllerFiles}};
}

test('fixed Controller files match their trusted host.json SHA-256 pins',()=>{
 const f=fixture();
 const result=inspectPinnedControllerFileEvidence({filesystem:f.filesystem,controlRoot:root,host:f.host});
 assert.equal(result.status,'VERIFIED');
 for(const relative of paths){
  assert.equal(result.files[relative].status,'VERIFIED');
  assert.equal(result.files[relative].matchesPin,true);
  assert.equal(result.files[relative].actualSha256,f.host.controllerFiles[relative]);
 }
});

test('source drift is reported without returning source bytes',()=>{
 const f=fixture(),relative=paths[0],file=root+'/'+relative.replaceAll('/','\\');
 f.bytes.set(file,Buffer.from('different source'));
 const result=inspectPinnedControllerFileEvidence({filesystem:f.filesystem,controlRoot:root,host:f.host});
 assert.equal(result.status,'UNVERIFIED');
 assert.equal(result.files[relative].status,'PIN_MISMATCH');
 assert.equal(result.files[relative].matchesPin,false);
 assert.doesNotMatch(JSON.stringify(result),/fixed-controller-source|different source/);
});

test('missing pins, links and mid-read file changes fail closed',()=>{
 const f=fixture();
 delete f.host.controllerFiles[paths[0]];
 let result=inspectPinnedControllerFileEvidence({filesystem:f.filesystem,controlRoot:root,host:f.host});
 assert.equal(result.files[paths[0]].status,'PIN_UNAVAILABLE');
 const relative=paths[1],file=root+'/'+relative.replaceAll('/','\\');
 f.entries.set(file,{kind:'symlink',size:25,mtimeMs:1001,ino:201,dev:3,nlink:1});
 result=inspectPinnedControllerFileEvidence({filesystem:f.filesystem,controlRoot:root,host:f.host});
 assert.equal(result.files[relative].status,'FILE_UNSAFE');
 const g=fixture(),target=root+'/'+paths[0].replaceAll('/','\\');
 const original=g.filesystem.readFileSync;
 g.filesystem.readFileSync=filePath=>{
  const value=original(filePath);
  const entry=g.entries.get(filePath);entry.mtimeMs++;
  return value;
 };
 result=inspectPinnedControllerFileEvidence({filesystem:g.filesystem,controlRoot:root,host:g.host});
 assert.equal(result.files[paths[0]].status,'READBACK_CHANGED');
});
