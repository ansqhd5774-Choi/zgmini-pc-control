const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA40=/^[a-f0-9]{40}$/;
const SHA64=/^[a-f0-9]{64}$/;
const CODE=/^WRITER_B_[A-Z0-9_]{1,100}$/;
const FAILURE='ZGMINI_CI_NATIVE_WRITER_B_FAILURE_V1';
const RESULT='ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1';
const RECEIPT='ZGMINI_CI_NATIVE_WRITER_B_RECEIPT_V1';
const RETRY='READ_ONLY_RECONCILE_NO_REEXECUTE';
const bad=reason=>({state:'EVIDENCE_UNVERIFIED',reason,installationVerified:false,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0});

function parseLines(value){
 if(typeof value!=='string'||!value.length||Buffer.byteLength(value)>8192)return null;
 const out=Object.create(null);
 for(const line of value.replace(/\r\n/g,'\n').split('\n')){
  if(!line)continue;
  const match=/^([A-Z][A-Z0-9_]*)=(.*)$/.exec(line);
  if(!match||Object.hasOwn(out,match[1]))return null;
  out[match[1]]=match[2];
 }
 return out;
}
function parseIdentity(runId,files){
 if(!/^[1-9][0-9]{0,18}$/.test(String(runId))||!Array.isArray(files)||files.length!==2)return null;
 const prefix='zgmini-ci-native-writer-b-'+runId+'-';
 const byExt=new Map();
 for(const file of files){
  if(!file||typeof file.name!=='string'||typeof file.content!=='string'||Buffer.byteLength(file.content)>8192)return null;
  const ext=file.name.endsWith('.json')?'json':file.name.endsWith('.txt')?'txt':null;
  if(!ext||byExt.has(ext)||!file.name.startsWith(prefix))return null;
  const stem=file.name.slice(prefix.length,-(ext.length+1));
  if(stem!=='setup-preflight'&&stem!=='setup-execute'&&!UUID.test(stem))return null;
  byExt.set(ext,{stem,content:file.content});
 }
 const json=byExt.get('json'),txt=byExt.get('txt');
 if(!json||!txt||json.stem!==txt.stem)return null;
 let record;
 try{record=JSON.parse(json.content);}catch{return null;}
 const text=parseLines(txt.content);
 if(!record||typeof record!=='object'||Array.isArray(record)||!text)return null;
 return {record,text,stem:json.stem};
}
function hasOnlyKeys(value,allowed){return Object.keys(value).every(key=>allowed.includes(key));}

function verifyFailure(runId,{record,text,stem}){
 if(record.schema!==FAILURE||record.runId!==String(runId)||record.attempt!==1||
  !['preflight','execute'].includes(record.stage)||stem!=='setup-'+record.stage||
  !['WRITER_B_SETUP_STOP','WRITER_B_STATE_UNKNOWN'].includes(record.status)||
  !CODE.test(record.code??'')||record.requestId!==null||
  record.installEffect!==(record.stage==='preflight'?'NOT_STARTED':'UNVERIFIED')||
  record.retry!==RETRY)return bad('FAILURE_RECEIPT_SCHEMA_INVALID');
 const allowed=['RUN_ID','STAGE','STATUS','CODE','REQUEST_ID','INSTALL_EFFECT','RETRY',
  'CANDIDATE_EXPECTED_SHA','CANDIDATE_OBSERVED_SHA','CANDIDATE_ROOT_VALID',
  'CANDIDATE_GIT_TOP_LEVEL_MATCHES','CANDIDATE_HEAD_EXIT_CODE',
  'CANDIDATE_STATUS_EXIT_CODE','CANDIDATE_WORKTREE_CLEAN','CANDIDATE_HEAD_MATCHES'];
 if(!hasOnlyKeys(text,allowed))return bad('JSON_TXT_MISMATCH');
 const expected={RUN_ID:String(runId),STAGE:record.stage,STATUS:record.status,CODE:record.code,
  REQUEST_ID:'UNVERIFIED',INSTALL_EFFECT:record.installEffect,RETRY};
 for(const [key,value] of Object.entries(expected))if(text[key]!==value)return bad('JSON_TXT_MISMATCH');
 const candidate=record.candidateEvidence;
 if(candidate!==undefined){
  if(!candidate||candidate.schema!=='ZGMINI_WRITER_B_CANDIDATE_CHECKOUT_EVIDENCE_V1'||
   !(candidate.expectedSha===null||SHA40.test(candidate.expectedSha))||
   !(candidate.observedSha===null||SHA40.test(candidate.observedSha))||
   typeof candidate.rootValid!=='boolean'||typeof candidate.gitTopLevelMatches!=='boolean'||
   !(candidate.headExitCode===null||Number.isInteger(candidate.headExitCode))||
   !(candidate.statusExitCode===null||Number.isInteger(candidate.statusExitCode))||
   !(candidate.worktreeClean===null||typeof candidate.worktreeClean==='boolean')||
   typeof candidate.headMatches!=='boolean')return bad('CANDIDATE_EVIDENCE_INVALID');
  const values={
   CANDIDATE_EXPECTED_SHA:String(candidate.expectedSha),
   CANDIDATE_OBSERVED_SHA:String(candidate.observedSha),
   CANDIDATE_ROOT_VALID:String(candidate.rootValid),
   CANDIDATE_GIT_TOP_LEVEL_MATCHES:String(candidate.gitTopLevelMatches),
   CANDIDATE_HEAD_EXIT_CODE:String(candidate.headExitCode),
   CANDIDATE_STATUS_EXIT_CODE:String(candidate.statusExitCode),
   CANDIDATE_WORKTREE_CLEAN:String(candidate.worktreeClean),
   CANDIDATE_HEAD_MATCHES:String(candidate.headMatches)
  };
  for(const [key,value] of Object.entries(values))if(text[key]!==value)return bad('JSON_TXT_MISMATCH');
 }else if(Object.keys(text).some(key=>key.startsWith('CANDIDATE_')))return bad('JSON_TXT_MISMATCH');
 return {state:'PAIR_CONSISTENT_DIAGNOSTICS_BOUNDED',schema:record.schema,runId:String(runId),
  attempt:1,stage:record.stage,status:record.status,code:record.code,
  requestCorrelation:'UNAVAILABLE',candidateEvidencePresent:candidate!==undefined,
  installationVerified:false,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0};
}

function verifyResult(runId,{record,text,stem}){
 if(![RESULT,RECEIPT].includes(record.schema)||record.runId!==String(runId)||
  record.attempt!==1||!UUID.test(record.requestId??'')||stem!==record.requestId||
  !['WRITER_B_PREFLIGHT_STOP','WRITER_B_INSTALL_STOP_RESTORED','WRITER_B_RECOVERY_REQUIRED',
   'WRITER_B_INSTALLED_VERIFIED','WRITER_B_STATE_UNKNOWN','WRITER_B_SETUP_STOP'].includes(record.status)||
  !CODE.test(record.code??'')||record.retry!==RETRY)return bad('RESULT_RECEIPT_SCHEMA_INVALID');
 const allowed=['REQUEST_ID','RUN_ID','STATUS','CODE','MANIFEST_SHA256','SOURCE_SHA','LOCAL_ONLY','RETRY'];
 if(!hasOnlyKeys(text,allowed))return bad('JSON_TXT_MISMATCH');
 const expected={REQUEST_ID:record.requestId,RUN_ID:String(runId),STATUS:record.status,CODE:record.code,
  MANIFEST_SHA256:record.manifestSha256??'NONE',SOURCE_SHA:record.sourceSha??'NONE',
  LOCAL_ONLY:record.localOnly===true?'true':'UNKNOWN',RETRY:'NO_REEXECUTE'};
 for(const [key,value] of Object.entries(expected))if(text[key]!==value)return bad('JSON_TXT_MISMATCH');
 const missing=[];
 if(!SHA64.test(record.manifestSha256??''))missing.push('manifestSha256');
 if(!SHA40.test(record.sourceSha??''))missing.push('sourceSha');
 for(const key of ['candidateSourceSha','baseHead','baseTreeOid','preparedTreeOid'])
  if(!SHA40.test(record[key]??''))missing.push(key);
 if(!SHA64.test(record.provenanceSha256??''))missing.push('provenanceSha256');
 if(record.status==='WRITER_B_INSTALLED_VERIFIED'&&
  (record.localOnly!==true||record.mode!=='LOCAL_OVERLAY'))missing.push('localOverlayProof');
 return {state:missing.length?'DIAGNOSTIC_FIELDS_MISSING':'PAIR_CONSISTENT_DIAGNOSTICS_BOUNDED',
  schema:record.schema,runId:String(runId),attempt:1,requestId:record.requestId,
  status:record.status,code:record.code,missingFields:missing,
  installationVerified:false,incidentAuthorized:false,pcOperationalWrites:0,automaticPcRetries:0};
}

export function verifyNativeWriterBArtifactPair({runId,attempt=1,files}={}){
 if(attempt!==1)return bad('ATTEMPT_SCOPE_DENIED');
 const parsed=parseIdentity(runId,files);
 if(!parsed)return bad('ARTIFACT_FILE_INVENTORY_INVALID');
 if(parsed.record.schema===FAILURE)return verifyFailure(runId,parsed);
 if([RESULT,RECEIPT].includes(parsed.record.schema))return verifyResult(runId,parsed);
 return bad('ARTIFACT_SCHEMA_UNSUPPORTED');
}
