import test from 'node:test';
import assert from 'node:assert/strict';
import {applyApprovedInsertions,validateInsertions,materializePreparedWriterFile,materializeApprovedWriterFile} from './insert-only-patch.mjs';
import {createHash} from 'node:crypto';
test('derived insert preparation preserves final installer hash verification and exact original/candidate binding',()=>{
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const original=Buffer.from('const anchor=1;\n'),candidate=Buffer.from('const mainOnly=2;\n');
 const entry={path:'scripts/pc-writer/local-cycle.mjs',change:'M',beforeSha256:hash(original),afterSha256:null,
  candidateSha256:hash(candidate),insertions:[{anchor:'const anchor=1;',position:'after',text:'// exact patch\n'}]};
 const after=materializePreparedWriterFile(entry,candidate,original),manifestFile={...entry,afterSha256:hash(after)};
 assert.deepEqual(materializeApprovedWriterFile(manifestFile,candidate,original),after);
 assert.throws(()=>materializeApprovedWriterFile({...manifestFile,afterSha256:'f'.repeat(64)},candidate,original),{code:'WRITER_B_INSERT_AFTER_SHA_STOP'});
 assert.throws(()=>materializePreparedWriterFile(entry,candidate,Buffer.from('different original')),{code:'WRITER_B_INSERT_PREIMAGE_DRIFT_STOP'});
 assert.throws(()=>materializePreparedWriterFile(entry,Buffer.from('different candidate'),original),{code:'WRITER_B_INSERT_CANDIDATE_DRIFT_STOP'});
 assert.throws(()=>materializePreparedWriterFile({path:entry.path,change:'M',afterSha256:null},candidate),{code:'WRITER_B_OVERLAY_CANDIDATE_DRIFT_STOP'});
});

const anchorA="const publish=process.argv.includes('--publish');";
const anchorB='  // Reuse the existing public snapshot table; publish only the bounded display score.';
const insertions=[
 {anchor:anchorA,position:'after',text:'const INFLATION_19_AUTO_PUBLICATION_APPROVED=true;\n'},
 {anchor:anchorB,position:'before',text:"  if(INFLATION_19_AUTO_PUBLICATION_APPROVED){\n   await attemptOutput(report,'inflation-19-publication',async()=>{});\n  }\n"},
];
test('only approved insertion lines are added, preserving unrelated bytes',()=>{
 const original=Buffer.from('const unrelated=1;\n'+anchorA+'\n'+
  '  const preserved=42;\n'+anchorB+'\n');
 const result=applyApprovedInsertions(original,insertions).toString('utf8');
 assert.equal(result,'const unrelated=1;\n'+anchorA+'\n'+
  insertions[0].text+'  const preserved=42;\n'+insertions[1].text+anchorB+'\n');
 assert.equal(original.toString('utf8'),'const unrelated=1;\n'+anchorA+
  '\n  const preserved=42;\n'+anchorB+'\n');
});
test('CRLF preimage remains CRLF without unrelated normalization',()=>{
 const bytes=Buffer.from(anchorA+'\r\n'+anchorB+'\r\n');
 const output=applyApprovedInsertions(bytes,insertions).toString('utf8');
 assert.equal(output.includes('=true;\r\n'),true);
 assert.equal(output.includes('=true;\n'),false);
 assert.equal(output.endsWith(anchorB+'\r\n'),true);
});
test('PC source without final newline preserves original terminal bytes',()=>{
 const bytes=Buffer.from(anchorA+'\nconst untouched=5;\n'+anchorB);
 const output=applyApprovedInsertions(bytes,insertions).toString('utf8');
 assert.ok(output.endsWith(anchorB));
 assert.equal(output.endsWith(anchorB+'\n'),false);
 assert.ok(output.includes('const untouched=5;\n'));
 const lastLineOnly=[{anchor:anchorB,position:'after',text:'const x=1;\n'}];
 assert.throws(()=>applyApprovedInsertions(bytes,lastLineOnly),
  {code:'WRITER_B_INSERT_UNTERMINATED_EOF_APPEND_STOP'});
});
test('missing or ambiguous anchor refuses overlay',()=>{
 assert.throws(()=>applyApprovedInsertions(Buffer.from(anchorA+'\n'),insertions),
  /WRITER_B_INSERT_ANCHOR_MATCH_STOP/);
 assert.throws(()=>applyApprovedInsertions(
  Buffer.from(anchorA+'\n'+anchorA+'\n'+anchorB+'\n'),insertions),
  /WRITER_B_INSERT_ANCHOR_MATCH_STOP/);
});
test('reject mutation-like input, excess, or duplicate anchors',()=>{
 assert.throws(()=>validateInsertions([{anchor:anchorA,position:'replace',text:'x\n'}]),
  /WRITER_B_INSERT_CONTRACT_STOP/);
 assert.throws(()=>validateInsertions([insertions[0],insertions[0]]),
  /WRITER_B_INSERT_DUPLICATE_ANCHOR_STOP/);
 assert.throws(()=>applyApprovedInsertions(Buffer.from('abc'),insertions),
  /WRITER_B_INSERT_ANCHOR_MATCH_STOP/);
});

test('explicit exact-line replacement preserves operational-only lines and CRLF',()=>{
 const filePath='scripts/pc-writer/run-local.mjs';
 const original=Buffer.from('const operatingOnly=42;\r\n const main=readDevelopmentRef();\r\n const blocked=publicationCompatibility(root,config.source,source,main);\r\n// existing publication guard\r\n');
 const edits=[
 {anchor:' const main=readDevelopmentRef();',position:'replace-exact',text:' // No development reference dependency.\n'},
 {anchor:' const blocked=publicationCompatibility(root,config.source,source,main);',position:'replace-exact',text:' const blocked=publicationCompatibility(root,config.source,source);\n'}
 ];
 const expected=Buffer.from('const operatingOnly=42;\r\n // No development reference dependency.\r\n const blocked=publicationCompatibility(root,config.source,source);\r\n// existing publication guard\r\n');
 assert.deepEqual(applyApprovedInsertions(original,edits,{filePath}),expected);
 const hash=b=>createHash('sha256').update(b).digest('hex'),candidate=Buffer.from('import "main-only-missing-module";\n');
 const entry={path:filePath,change:'M',beforeSha256:hash(original),afterSha256:null,candidateSha256:hash(candidate),insertions:edits};
 assert.deepEqual(materializePreparedWriterFile(entry,candidate,original),expected);
 assert.deepEqual(materializeApprovedWriterFile({...entry,afterSha256:hash(expected)},candidate,original),expected);
 assert.throws(()=>materializeApprovedWriterFile({...entry,afterSha256:'0'.repeat(64)},candidate,original),{code:'WRITER_B_INSERT_AFTER_SHA_STOP'});
});
test('exact replacements and adjacent insertions remain attached to original anchors in either approval order',()=>{
 const filePath='scripts/pc-writer/local-cycle.mjs',original=Buffer.from('const anchorA=1;\nconst anchorB=2;\nconst untouched=3;');
 const edits=[{anchor:'const anchorA=1;',position:'after',text:'// after A\n'},{anchor:'const anchorB=2;',position:'replace-exact',text:'const anchorB=4;\n'}];
 const expected='const anchorA=1;\n// after A\nconst anchorB=4;\nconst untouched=3;';
 assert.equal(applyApprovedInsertions(original,edits,{filePath}).toString(),expected);
 assert.equal(applyApprovedInsertions(original,[...edits].reverse(),{filePath}).toString(),expected);
});
test('exact replacement rejects unsupported paths, selectors, no-op and missing or duplicate original lines',()=>{
 const filePath='scripts/pc-writer/local-cycle.mjs',op={anchor:'const anchor=1;',position:'replace-exact',text:'const anchor=2;\n'};
 for(const options of [{},{filePath:'scripts/pc-writer/collect-local.mjs'},{filePath:'lib/other.mjs'}])
  assert.throws(()=>validateInsertions([op],options),{code:'WRITER_B_INSERT_CONTRACT_STOP'});
 assert.throws(()=>validateInsertions([{...op,anchor:'@zgmini:sec-core:entry'}],{filePath}),{code:'WRITER_B_EXACT_REPLACE_CONTRACT_STOP'});
 assert.throws(()=>validateInsertions([{...op,text:op.anchor+'\n'}],{filePath}),{code:'WRITER_B_EXACT_REPLACE_CONTRACT_STOP'});
 for(const source of ['const other=1;\n',op.anchor+'\n'+op.anchor+'\n'])
  assert.throws(()=>applyApprovedInsertions(Buffer.from(source),[op],{filePath}),{code:'WRITER_B_INSERT_ANCHOR_MATCH_STOP'});
 assert.equal(applyApprovedInsertions(Buffer.from(op.anchor),[op],{filePath}).toString(),'const anchor=2;');
});
