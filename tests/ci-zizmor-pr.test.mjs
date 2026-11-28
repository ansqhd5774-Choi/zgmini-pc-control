import test from 'node:test';
import assert from 'node:assert/strict';
import {ZIZMOR_ZIP_SHA256,ZIZMOR_LINUX_SHA256,selectZizmorRelease,selectChangedActionFiles,verifyZizmorArchive,summarizeZizmorRuleIds,summarizeZizmorFindings,summarizeZizmorJsonRuleIds,summarizeZizmorSarifRuleIds}
  from '../tools/ci-zizmor-pr.mjs';

test('audit only valid changed workflow or local action paths',()=>{
 const existing=p=>p!=='.github/workflows/deleted.yml';
 assert.deepEqual(selectChangedActionFiles([
  '.github/workflows/ci.yml','.github/workflows/ci.yml',
  '.github/workflows/scan.yaml','.github/actions/security/action.yml',
  '.github/workflows/deleted.yml','.github/workflows/../private.yml',
  'tools/maintenance-agent.mjs','.github/workflows/secrets.txt',
  'C:/escape.yml','../outside.yml'
 ],existing),[
  '.github/actions/security/action.yml',
  '.github/workflows/ci.yml','.github/workflows/scan.yaml'
 ]);
});
test('missing PR compare proof cannot be interpreted as a clean security audit',()=>{
 assert.throws(()=>selectChangedActionFiles(null),
   /ZIZMOR_CHANGED_SCOPE_UNVERIFIED/);
});
test('tampered external release hash is rejected before execution',()=>{
 assert.match(ZIZMOR_ZIP_SHA256,/^[0-9a-f]{64}$/);
 assert.throws(()=>verifyZizmorArchive(Buffer.from('tampered')),
   /ZIZMOR_ARCHIVE_SHA256_MISMATCH/);
});

test('failed audit exposes only fixed-form rule IDs, never paths or source excerpts',()=>{
 const noisy="error[template-injection]: location private-path\n"+
  "   showing private snippet\nwarning[excessive-permissions]: other-path\n"+
  "error[template-injection]: repeated";
 assert.deepEqual(summarizeZizmorRuleIds(noisy,''),[
  'excessive-permissions','template-injection'
 ]);
 const metadata=summarizeZizmorRuleIds(noisy,'').join(',');
 assert.doesNotMatch(metadata,/private|location|snippet|other-path/);
});

test('zizmor findings expose only validated rule identity and repository line locations',()=>{
 const input=[{ident:'excessive-permissions',desc:'PRIVATE SNIPPET MUST NOT APPEAR',
  locations:[{symbolic:{kind:'Hidden',key:{Local:{verbatim_path:'./.github/workflows/hidden.yml'}}},concrete:{location:{start_point:{row:1,column:0}}}},
  {symbolic:{kind:'Primary',key:{Local:{verbatim_path:'./.github/workflows/ci.yml'}}},
   concrete:{location:{start_point:{row:18,column:3}}},feature:'PRIVATE YAML'}]}];
 const output=summarizeZizmorFindings(JSON.stringify(input));
 assert.deepEqual(output,[{ruleId:'excessive-permissions',file:'.github/workflows/ci.yml',line:19}]);
 assert.doesNotMatch(JSON.stringify(output),/PRIVATE|SNIPPET|YAML/);
 for(const bad of [
  [{ident:'excessive-permissions',locations:[{symbolic:{kind:'Primary',key:{Local:{verbatim_path:'../outside.yml'}}},concrete:{location:{start_point:{row:1}}}}]}],
  [{ident:'excessive-permissions',locations:[{symbolic:{kind:'Primary',key:{Local:{verbatim_path:'C:/secret.yml'}}},concrete:{location:{start_point:{row:1}}}}]}],
  [{ident:'invalid id',locations:[]}],
  {not:'an array'}
 ])assert.throws(()=>summarizeZizmorFindings(JSON.stringify(bad)),/ZIZMOR_FINDING_METADATA_UNSAFE/);
 assert.throws(()=>summarizeZizmorFindings('not json'),/ZIZMOR_FINDING_METADATA_UNSAFE/);
});

test('plain diagnostics recover only case-insensitive fixed-form rule IDs',()=>{
 const ids=summarizeZizmorRuleIds('ERROR[Excessive_Permissions] unsafe content\nWarning[template.injection] private snippet','');
 assert.deepEqual(ids,['Excessive_Permissions','template.injection']);
 assert.doesNotMatch(JSON.stringify(ids),/unsafe content|private snippet/);
});

test('invalid finding locations still expose only independently validated JSON rule IDs',()=>{
 const input=[{ident:'excessive-permissions',desc:'PRIVATE WORKFLOW SNIPPET',
  locations:[{symbolic:{kind:'Primary',key:{Local:{verbatim_path:'../outside.yml'}}},
   concrete:{location:{start_point:{row:1,column:0}}},feature:'PRIVATE YAML'}]},
  {ident:'template-injection',desc:'ANOTHER SECRET SNIPPET',locations:[]}];
 const output=summarizeZizmorJsonRuleIds(JSON.stringify(input));
 assert.deepEqual(output,['excessive-permissions','template-injection']);
 assert.doesNotMatch(JSON.stringify(output),/PRIVATE|SNIPPET|YAML|outside/);
 assert.throws(()=>summarizeZizmorJsonRuleIds(JSON.stringify([{ident:'INVALID ID'}])),/ZIZMOR_FINDING_METADATA_UNSAFE/);
 assert.throws(()=>summarizeZizmorJsonRuleIds('not json'),/ZIZMOR_FINDING_METADATA_UNSAFE/);
});

test('JSON v1 rule IDs can be recovered from stderr when stdout has no JSON',()=>{
 const rows=[{ident:'excessive-permissions'},{ident:'rule_42.v1'}];
 assert.deepEqual(summarizeZizmorJsonRuleIds('no JSON here',JSON.stringify(rows)),['excessive-permissions','rule_42.v1']);
 assert.throws(()=>summarizeZizmorJsonRuleIds('no JSON','still no JSON'),/ZIZMOR_FINDING_METADATA_UNSAFE/);
});

test('SARIF fallback exposes validated rule IDs and never messages or locations',()=>{
 const input={version:'2.1.0',runs:[{tool:{driver:{rules:[{id:'excessive-permissions'}]}},
  results:[{ruleId:'excessive-permissions',message:{text:'PRIVATE WORKFLOW SNIPPET'},
   locations:[{physicalLocation:{artifactLocation:{uri:'../outside.yml'}}}]}]}]};
 const ids=summarizeZizmorSarifRuleIds(JSON.stringify(input));
 assert.deepEqual(ids,['excessive-permissions']);
 assert.doesNotMatch(JSON.stringify(ids),/PRIVATE|SNIPPET|outside/);
 assert.throws(()=>summarizeZizmorSarifRuleIds(JSON.stringify({version:'2.1.0',runs:[{results:[{ruleId:'INVALID RULE'}]}]})),/ZIZMOR_FINDING_METADATA_UNSAFE/);
 assert.throws(()=>summarizeZizmorSarifRuleIds('not json'),/ZIZMOR_FINDING_METADATA_UNSAFE/);
});

test('malformed or oversized audit output never exposes unsafe content',()=>{
 assert.deepEqual(summarizeZizmorRuleIds('error[not valid]',''),[]);
 assert.deepEqual(summarizeZizmorRuleIds('error[valid]','x'.repeat(8*1024*1024+1)),[]);
 assert.deepEqual(summarizeZizmorRuleIds('',''),[]);
});

 test('Public Linux zizmor requires exact owner PR on hosted x64 and pinned release',()=>{
 const repo='ansqhd5774-Choi/zgmini-pc-control',id=1442936296,owner='ansqhd5774-Choi',ownerId=327938088;
 const env={GITHUB_EVENT_NAME:'pull_request',GITHUB_REPOSITORY:repo,RUNNER_ENVIRONMENT:'github-hosted',GITHUB_SHA:'c'.repeat(40),RUNNER_OS:'Linux',RUNNER_ARCH:'X64'};
 const event={action:'opened',number:42,repository:{id,full_name:repo,private:false,visibility:'public',owner:{id:ownerId,login:owner}},pull_request:{number:42,user:{id:ownerId,login:owner},head:{sha:'b'.repeat(40),repo:{id,full_name:repo}},base:{ref:'main',sha:'a'.repeat(40),repo:{id,full_name:repo}}}};
 assert.equal(selectZizmorRelease(env,event,'linux','x64').sha256,ZIZMOR_LINUX_SHA256);
 assert.equal(selectZizmorRelease({RUNNER_OS:'Windows'},null,'win32','x64').sha256,ZIZMOR_ZIP_SHA256);
 for(const patch of [{RUNNER_ENVIRONMENT:'self-hosted'},{RUNNER_ARCH:'ARM64'},{GITHUB_EVENT_NAME:'issues'}])
  assert.throws(()=>selectZizmorRelease({...env,...patch},event,'linux','x64'),/ZIZMOR_ISOLATED_PR_REQUIRED/);
 const foreign=structuredClone(event);foreign.pull_request.user.id=1;
 assert.throws(()=>selectZizmorRelease(env,foreign,'linux','x64'),/ZIZMOR_ISOLATED_PR_REQUIRED/);
 assert.throws(()=>selectZizmorRelease(env,event,'win32','x64'),/ZIZMOR_ISOLATED_PR_REQUIRED/);
});
