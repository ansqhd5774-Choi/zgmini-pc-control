import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readSharedOpsAuthAcl,verifyControllerGitHubSource} from '../runner-watchdog.mjs';
const source='a'.repeat(40),main='b'.repeat(40),raw=Buffer.from('fixture');
const hash=(x,a='sha256')=>createHash(a).update(x).digest('hex');
const files=Object.fromEntries(['entry','supervisor','standby','worker','runner'].map(n=>['controller/'+n+'.mjs',hash(raw)]));
function mock({badIdentity=false,badBlob=false,badContent=false,badAncestry=false,drift=false}={}){
 let reads=0;
 return (exe,args)=>{
  const route=args.at(-1);
  if(route.endsWith('/zgmini-pc-control'))return JSON.stringify({id:badIdentity?0:1442936296,owner:{id:327938088},full_name:'ansqhd5774-Choi/zgmini-pc-control',default_branch:'main'});
  if(route.endsWith('/git/ref/heads/main'))return JSON.stringify({object:{sha:drift&&++reads>1?'c'.repeat(40):main}});
  if(route.includes('/compare/'))return JSON.stringify({status:badAncestry?'diverged':'ahead',merge_base_commit:{sha:source}});
  const rel=route.split('/contents/')[1].split('?')[0];
  return JSON.stringify({type:'file',path:rel,encoding:'base64',size:raw.length,content:(badContent?Buffer.from('altered'):raw).toString('base64'),sha:badBlob?'0'.repeat(40):hash(Buffer.concat([Buffer.from('blob '+raw.length),Buffer.from([0]),raw]),'sha1')});
 };
}
test('pinned repository and original bytes',()=>assert.equal(verifyControllerGitHubSource(source,files,{run:mock()}),true));
for(const key of ['badIdentity','badBlob','badContent','badAncestry','drift'])test(key,()=>assert.equal(verifyControllerGitHubSource(source,files,{run:mock({[key]:true})}),false));
test('ACL path traversal rejected before shell',()=>{let calls=0;assert.equal(readSharedOpsAuthAcl({additionalPaths:['E:/ZGmini/automation/pc-control/../other'],run:()=>{calls++;}}),null);assert.equal(calls,0);});
test('ACL foreign root rejected before shell',()=>{let calls=0;assert.equal(readSharedOpsAuthAcl({additionalPaths:['C:/Windows/system.ini'],run:()=>{calls++;}}),null);assert.equal(calls,0);});
test('ACL protected parent closure',()=>{let script='';const result=readSharedOpsAuthAcl({additionalPaths:['E:/ZGmini/automation/pc-maintenance/ledger/example.json'],run:(exe,args)=>{script=args.at(-1);return '[]';}});assert.equal(result,null);assert.ok(script.includes("'E:/ZGmini/automation/pc-maintenance/ledger'"));assert.ok(script.includes("'E:/ZGmini/automation/pc-maintenance'"));});
test('ACL missing output rejected',()=>assert.equal(readSharedOpsAuthAcl({run:()=>''}),null));
