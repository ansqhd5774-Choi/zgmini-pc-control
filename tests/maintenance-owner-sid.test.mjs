import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const helper=fileURLToPath(new URL('../tools/maintenance-owner-sid.vbs',import.meta.url));
const cscript='C:/Windows/System32/cscript.exe';
const whoami='C:/Windows/System32/whoami.exe';

function currentUserSid(){
 const output=execFileSync(whoami,['/user'],{encoding:'utf8',windowsHide:true,timeout:10000});
 const rows=output.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  .map(x=>x.split(/\s+/))
  .filter(parts=>parts.length===2&&/^S-1-\d+(?:-\d+)+$/.test(parts[1]));
 assert.equal(rows.length,1,output);
 return rows[0][1];
}

test('WMI owner SID helper returns the exact owner SID for a local file',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zgmini-owner-sid-'));
 try{
  const file=path.join(dir,'owner-probe.txt');
  fs.writeFileSync(file,'read-only owner SID probe\n');
  const output=execFileSync(cscript,['//NoLogo',helper,file],{
   encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:32768
  });
  const lines=output.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  assert.equal(lines.length,1,output);
  const match=lines[0].match(/^OWNER_SID=(S-1-\d+(?:-\d+)+)$/);
  assert.ok(match,output);
  assert.equal(match[1],currentUserSid());
 }finally{
  fs.rmSync(dir,{recursive:true,force:true});
 }
});
