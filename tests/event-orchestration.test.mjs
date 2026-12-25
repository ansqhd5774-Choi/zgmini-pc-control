import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collectChangedFiles,verifyRelativeClosure} from '../orchestration/dependency-and-effect-builder.mjs';
test('A/M raw hashes preserve original bytes',()=>{
 const base='1'.repeat(40),target='2'.repeat(40);
 const gitBuffer=([cmd,...args])=>{
 if(cmd==='diff')return Buffer.from('A\0lib/a.mjs\0M\0lib/b.mjs\0');
 if(cmd==='ls-tree')return Buffer.from('100644 blob '+'3'.repeat(40)+'\t'+args[3]+'\0');
 if(cmd==='show')return Buffer.from(args[0].startsWith(base)?'old\r\n':'new\n');
 throw Error('unexpected git');
 };
 const rows=collectChangedFiles({base,target,gitBuffer});
 const h=s=>createHash('sha256').update(s).digest('hex');
 assert.deepEqual(rows,[{path:'lib/a.mjs',change:'A',beforeSha256:null,afterSha256:h('new\n')},{path:'lib/b.mjs',change:'M',beforeSha256:h('old\r\n'),afterSha256:h('new\n')}]);
});
const check=files=>verifyRelativeClosure({files:[{path:'lib/a.mjs'}],readTarget:p=>Object.hasOwn(files,p)?Buffer.from(files[p]):null});
test('valid circular imports and builtin exports link without evaluation',async()=>{
 const r=await check({'lib/a.mjs':"import {b} from './b.mjs'; import {createHash} from 'node:crypto'; export const a=1; throw Error('never evaluate');",'lib/b.mjs':"import {a} from './a.mjs'; export const b=2;"});
 assert.equal(r.checkedModules,2);assert.equal(r.executionAuthorized,false);
});
test('missing relative module fails',async()=>{await assert.rejects(check({'lib/a.mjs':"import './missing.mjs';"}),/IMPORT_MISSING/);});
test('missing named export fails',async()=>{await assert.rejects(check({'lib/a.mjs':"import {missing} from './b.mjs';",'lib/b.mjs':'export const b=1;'}),/export/);});
test('unknown external package fails closed',async()=>{await assert.rejects(check({'lib/a.mjs':"import 'unverified-package';"}),/EXTERNAL_IMPORT_UNVERIFIED/);});
