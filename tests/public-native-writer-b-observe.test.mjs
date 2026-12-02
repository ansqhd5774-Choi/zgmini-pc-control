import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {observePublicNativeWriterB} from '../agent-handoff/public-native-writer-b-observe.mjs';
import {createPublicNativeWriterBReadPorts,observePublicNativeWriterBWithGithub} from '../agent-handoff/public-native-writer-b-observe-read-ports.mjs';

const repo={id:1442936296,full_name:'ansqhd5774-Choi/zgmini-pc-control',private:false,owner:{id:327938088,login:'ansqhd5774-Choi'}};
const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(b){let c=0xffffffff;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function zip(files){
 const locals=[],centrals=[];let offset=0;
 for(const f of files){const name=Buffer.from(f.name),data=Buffer.from(f.content),compressed=deflateRawSync(data),crc=crc32(data);
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x808,6);h.writeUInt16LE(8,8);h.writeUInt32LE(crc,14);h.writeUInt32LE(compressed.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
  const descriptor=Buffer.alloc(16);descriptor.writeUInt32LE(0x08074b50,0);descriptor.writeUInt32LE(crc,4);descriptor.writeUInt32LE(compressed.length,8);descriptor.writeUInt32LE(data.length,12);locals.push(h,name,compressed,descriptor);
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE((3<<8)|20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x808,8);c.writeUInt16LE(8,10);c.writeUInt32LE(crc,16);c.writeUInt32LE(compressed.length,20);c.writeUInt32LE(data.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(0x80000000,38);c.writeUInt32LE(offset,42);
  centrals.push(c,name);offset+=h.length+name.length+compressed.length+descriptor.length;
 }
 const central=Buffer.concat(centrals),local=Buffer.concat(locals),end=Buffer.alloc(22);
 end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(local.length,16);
 return Buffer.concat([local,central,end]);
}
function receiptFiles(runId){
 const requestId='310c8035-7cbb-4158-afde-f759a95c852b';
 const record={schema:'ZGMINI_PC_WRITER_SOURCE_B_RESULT_V1',runId:String(runId),attempt:1,requestId,
  status:'WRITER_B_PREFLIGHT_STOP',code:'WRITER_B_CANDIDATE_DRIFT_STOP',
  sourceSha:'1'.repeat(40),mode:null,localOnly:null,baseHead:'2'.repeat(40),
  candidateSourceSha:'3'.repeat(40),manifestSha256:'a'.repeat(64),
  baseTreeOid:'4'.repeat(40),preparedTreeOid:'5'.repeat(40),provenanceSha256:'b'.repeat(64),
  retry:'READ_ONLY_RECONCILE_NO_REEXECUTE'};
 const text='REQUEST_ID='+requestId+'\nRUN_ID='+runId+'\nSTATUS='+record.status+'\nCODE='+record.code+
  '\nMANIFEST_SHA256='+record.manifestSha256+'\nSOURCE_SHA='+record.sourceSha+
  '\nLOCAL_ONLY=UNKNOWN\nRETRY=NO_REEXECUTE\n';
 const prefix='zgmini-ci-native-writer-b-'+runId+'-'+requestId;
 return [{name:prefix+'.json',content:JSON.stringify(record)},{name:prefix+'.txt',content:text}];
}
const archive=zip(receiptFiles(991));
const digest='sha256:'+createHash('sha256').update(archive).digest('hex');
const fixture=()=>{
 const run={id:991,workflow_id:777,name:'ZGMINI CI Native Writer B Receiver Admission',path:'.github/workflows/ci-approved-writer-b-once.yml',event:'workflow_dispatch',status:'completed',conclusion:'failure',run_attempt:1,head_sha:'a'.repeat(40),head_branch:'main',actor:{id:41898282,login:'github-actions[bot]'},repository:structuredClone(repo),head_repository:structuredClone(repo)};
 return {event:{action:'completed',repository:structuredClone(repo),workflow_run:structuredClone(run)},
  env:{GITHUB_REPOSITORY:repo.full_name,GITHUB_EVENT_NAME:'workflow_run',GITHUB_REF:'refs/heads/main',ZGMINI_OBSERVER_RUNNER_ENV:'github-hosted'},
  getWorkflow:async()=>({id:777,path:run.path,name:run.name,state:'active'}),getRun:async()=>structuredClone(run),
  getJobs:async()=>[{name:'verify-native-receiver',conclusion:'failure'}],
  getArtifacts:async()=>({total_count:1,artifacts:[{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:archive.length,digest,expired:false,created_at:'2026-11-29T12:00:00Z'}]}),
  getArtifactZip:async()=>new Uint8Array(archive)};
};
test('exact public receiver run downloads ZIP and verifies digest plus receipt pair',async()=>{const r=await observePublicNativeWriterB(fixture());assert.equal(r.state,'ARTIFACT_CONTENT_VERIFIED_DIAGNOSTIC_ONLY');assert.equal(r.artifactId,555);assert.equal(r.artifactState,'CONTENT_READ_AND_DIGEST_CHECKED');assert.equal(r.archiveDigestVerified,true);assert.equal(r.artifactContentVerified,true);assert.equal(r.receiptState,'PAIR_CONSISTENT_DIAGNOSTICS_BOUNDED');assert.equal(r.installationVerified,false);assert.equal(r.incidentAuthorized,false);assert.equal(r.pcOperationalWrites,0);});
test('missing artifact remains distinct from a failed receiver job',async()=>{const x=fixture();x.getArtifacts=async()=>({total_count:0,artifacts:[]});const r=await observePublicNativeWriterB(x);assert.equal(r.state,'RUN_OBSERVED_ARTIFACT_MISSING');assert.equal(r.jobConclusion,'failure');assert.equal(r.artifactState,'MISSING');});
test('skipped receiver job is distinguished with and without an artifact',async()=>{const x=fixture();x.getJobs=async()=>[{name:'verify-native-receiver',conclusion:'skipped'}];assert.equal((await observePublicNativeWriterB({...x,getArtifacts:async()=>({total_count:0,artifacts:[]})})).state,'RECEIVER_JOB_SKIPPED');assert.equal((await observePublicNativeWriterB(x)).state,'ARTIFACT_CONTENT_VERIFIED_DIAGNOSTIC_ONLY');});
test('artifact inventory digest, name, expiry and size are exact and fail closed',async()=>{for(const artifact of [{id:555,name:'other',size_in_bytes:archive.length,digest,expired:false,created_at:'2026-11-29T12:00:00Z'},{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:archive.length,digest,expired:true,created_at:'2026-11-29T12:00:00Z'},{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:0,digest,expired:false,created_at:'2026-11-29T12:00:00Z'}]){const x=fixture();x.getArtifacts=async()=>({total_count:1,artifacts:[artifact]});assert.equal((await observePublicNativeWriterB(x)).state,'EVIDENCE_UNVERIFIED');}const wrongDigest=fixture();wrongDigest.getArtifacts=async()=>({total_count:1,artifacts:[{id:555,name:'zgmini-ci-native-writer-b-991-1',size_in_bytes:archive.length,digest:'sha256:'+'0'.repeat(64),expired:false,created_at:'2026-11-29T12:00:00Z'}]});assert.equal((await observePublicNativeWriterB(wrongDigest)).state,'ARTIFACT_CONTENT_INCONSISTENT');});
test('wrong event, actor, workflow or environment fails closed before reads',async()=>{for(const mutate of [x=>x.event.workflow_run.event='issues',x=>x.event.workflow_run.actor.id=327938088,x=>x.event.workflow_run.path='other.yml',x=>x.env.ZGMINI_OBSERVER_RUNNER_ENV='self-hosted',x=>x.event.repository.private=true]){const x=fixture();mutate(x);let reads=0;const r=await observePublicNativeWriterB({...x,getWorkflow:async()=>{reads++;return x.getWorkflow();}});assert.equal(r.state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0);}});
test('independent live run mismatch fails closed',async()=>{const x=fixture();assert.equal((await observePublicNativeWriterB({...x,getRun:async()=>({...await x.getRun(),head_sha:'b'.repeat(40)})})).state,'EVIDENCE_UNVERIFIED');});
test('adapter is GET-only and downloads only exact artifact ID with a strict byte ceiling',async()=>{
 const x=fixture(),calls=[];
 const r=await observePublicNativeWriterBWithGithub({event:x.event,env:{...x.env,GITHUB_TOKEN:'fixture'},fetchImpl:async(url,o)=>{
  calls.push({url,method:o.method,redirect:o.redirect});
  if(url.endsWith('/zip'))return {ok:true,headers:{get:()=>String(archive.length)},body:(async function*(){yield archive;})()};
  return {ok:true,json:async()=>url.endsWith('ci-approved-writer-b-once.yml')?await x.getWorkflow():url.endsWith('/jobs?per_page=100')?{total_count:1,jobs:await x.getJobs()}:url.endsWith('/artifacts?per_page=100')?await x.getArtifacts():await x.getRun()};
 }});
 assert.equal(r.state,'ARTIFACT_CONTENT_VERIFIED_DIAGNOSTIC_ONLY');assert.equal(calls.length,5);
 assert.ok(calls[4].url.endsWith('/actions/artifacts/555/zip'));assert.equal(calls.every(c=>c.method==='GET'),true);
 assert.equal(calls[4].redirect,'follow');
 const p=createPublicNativeWriterBReadPorts({token:'x',fetchImpl:async()=>({ok:true,json:async()=>({total_count:2,jobs:[]})})});
 await assert.rejects(p.getJobs(991,1),/JOBS_INCOMPLETE/);assert.throws(()=>p.getRun(991,2),/RUN_SCOPE_DENIED/);
 await assert.rejects(p.getArtifactZip(555,1048577),/ARTIFACT_DOWNLOAD_SCOPE_DENIED/);
});
test('oversized download is rejected before accepting bytes',async()=>{const p=createPublicNativeWriterBReadPorts({token:'x',fetchImpl:async()=>({ok:true,headers:{get:()=>String(1048577)}})});await assert.rejects(p.getArtifactZip(555,1048576),/ARTIFACT_DOWNLOAD_TOO_LARGE/);});

test('wrong event, actor, repository, branch, attempt, workflow or environment fails closed before reads',async()=>{for(const mutate of [x=>x.event.workflow_run.event='issues',x=>x.event.workflow_run.actor.id=327938088,x=>x.event.workflow_run.actor.login='attacker',x=>x.event.workflow_run.head_repository.id++,x=>x.event.workflow_run.head_repository.full_name='attacker/fork',x=>x.event.workflow_run.head_repository.private=true,x=>x.event.workflow_run.head_repository.owner.login='attacker',x=>x.event.workflow_run.repository.owner.login='attacker',x=>x.event.workflow_run.head_branch='feature',x=>x.event.workflow_run.run_attempt=2,x=>x.event.workflow_run.path='other.yml',x=>x.env.ZGMINI_OBSERVER_RUNNER_ENV='self-hosted',x=>x.event.repository.private=true]){const x=fixture();mutate(x);let reads=0;const r=await observePublicNativeWriterB({...x,getWorkflow:async()=>{reads++;return x.getWorkflow();}});assert.equal(r.state,'EVIDENCE_UNVERIFIED');assert.equal(reads,0)}});

test('independent live run mismatch fails closed',async()=>{for(const change of [r=>{r.head_sha='b'.repeat(40)},r=>{r.head_branch='feature'},r=>{r.actor.login='attacker'},r=>{r.head_repository.private=true},r=>{r.head_repository.full_name='attacker/fork'}]){const x=fixture(),run=await x.getRun();change(run);assert.equal((await observePublicNativeWriterB({...x,getRun:async()=>run})).state,'EVIDENCE_UNVERIFIED')}});

test('Native Writer B workflow_run gate requires exact public repository, bot, branch and first attempt',()=>{const yml=readFileSync(new URL('../.github/workflows/public-native-writer-b-run-observation.yml',import.meta.url),'utf8');for(const required of ['github.event.workflow_run.actor.login == \'github-actions[bot]\'','github.event.workflow_run.repository.id == 1442936296','github.event.workflow_run.repository.full_name == github.repository','github.event.workflow_run.repository.private == false','github.event.workflow_run.head_repository.full_name == github.repository','github.event.workflow_run.head_repository.private == false'])assert.ok(yml.includes(required),required);assert.doesNotMatch(yml,/contents: write|issues: write|self-hosted|workflow_dispatch:/);});

test('artifact download rejects non-streaming responses and oversized chunks',async()=>{
 const port=response=>createPublicNativeWriterBReadPorts({token:'fixture',fetchImpl:async()=>response});
 await assert.rejects(port({ok:true,headers:{get:()=>null},arrayBuffer:async()=>{throw Error('MUST_NOT_BUFFER');}}).getArtifactZip(555,8),/ARTIFACT_DOWNLOAD_STREAM_REQUIRED/);
 await assert.rejects(port({ok:true,headers:{get:()=>null},body:(async function*(){yield Buffer.alloc(9);})()}).getArtifactZip(555,8),/ARTIFACT_DOWNLOAD_TOO_LARGE/);
});

test('read-only workflow_run observer uses immutable Node24 Actions without new authority',()=>{
 const yaml=readFileSync(new URL('../.github/workflows/public-native-writer-b-run-observation.yml',import.meta.url),'utf8');
 for(const required of [
  'workflow_run:',
  'types: [completed]',
  'runs-on: ubuntu-24.04',
  'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444',
  'persist-credentials: false',
  "node-version: '22'",
  'package-manager-cache: false',
  'github.event.workflow_run.run_attempt == 1',
  'github.event.workflow_run.head_branch == \'main\''
 ])assert.ok(yaml.includes(required),'required contract: '+required);
 for(const forbidden of [
  'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020',
  'self-hosted','contents: write','actions: write','issues: write'
 ])assert.ok(!yaml.includes(forbidden),'forbidden contract: '+forbidden);
});
