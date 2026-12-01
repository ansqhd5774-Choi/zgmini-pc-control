import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {runFixedPowerShell} from '../controller/process-inventory-readonly.mjs';

function fixture(killThrows=false){
 const child=new EventEmitter();
 child.stdout=new PassThrough();
 child.kill=()=>{if(killThrows)throw new Error('kill failed');return false;};
 child.unref=()=>{throw new Error('must not detach unverified child');};
 let opts;
 return {child,options:{platform:'win32',systemRoot:'C:/Windows',timeoutMs:10,spawnImpl:(_exe,_args,o)=>{opts=o;return child;}},getOptions:()=>opts};
}
test('timeout settles without close even if kill throws',{timeout:1000},async()=>{
 const f=fixture(true);
 assert.deepEqual(await runFixedPowerShell('test',f.options),{status:'STATE_UNKNOWN',code:'POWERSHELL_TIMEOUT'});
 assert.equal(f.child.stdout.destroyed,true);
 assert.equal(f.getOptions().stdio[2],'ignore');
});
test('overflow settles without close',{timeout:1000},async()=>{
 const f=fixture();
 const result=runFixedPowerShell('test',{...f.options,maxOutputBytes:1024});
 f.child.stdout.write(Buffer.alloc(1025));
 assert.deepEqual(await result,{status:'STATE_UNKNOWN',code:'POWERSHELL_OUTPUT_LIMIT'});
});
test('normal close preserves output',async()=>{
 const f=fixture();
 const result=runFixedPowerShell('test',f.options);
 f.child.stdout.write('ok');
 f.child.emit('close',0,null);
 assert.deepEqual(await result,{status:'PASS',stdout:'ok'});
});
