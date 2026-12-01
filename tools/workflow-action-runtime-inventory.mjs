// Audit all active Action refs against exact upstream action.yml runs.using proofs; unknown remote refs fail closed.
// Verified Node24 manifests: checkout blob 5b0524f730db83f9513c18ab31a6c086c7239076;
// setup-node blob fbc851b6e56c64db8ad81b50878c5cfe4531505d;
// upload-artifact blob 28f04cc696830ad0609506e0888d8b3b83d5d616.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export const OBSOLETE_NODE20_ACTION_REFS = Object.freeze({
  'actions/checkout': '11d5960a326750d5838078e36cf38b85af677262',
  'actions/setup-node': '49933ea5288caeca8642d1e84afbd3f7d6820020',
  'actions/upload-artifact': 'ea165f8d65b6e75b540449e92b4886f43607fa02',
});
// The upstream checkout action.yml at this immutable commit declares runs.using: node20.
export const ADDITIONAL_NODE20_ACTION_REFS = Object.freeze({
  'actions/checkout': '11bd71901bbe5b1630ceea73d27597364c9af683',
});
export const REVIEWED_NODE24_ACTION_REFS = Object.freeze({
  'actions/checkout': '3d3c42e5aac5ba805825da76410c181273ba90b1',
  'actions/setup-node': 'a0853c24544627f65ddf259abe73b1d18a591444',
  'actions/upload-artifact': 'b7c566a772e6b6bfb58ed0dc250532a479d7789f',
});
const SHA40 = /^[0-9a-f]{40}$/i;
const USES = /^\s*-\s*uses:\s*(['"]?)([^\s#'"]+)\1(?:\s+#.*)?\s*$/;
const JOB_USES = /^\s*uses:\s*(['"]?)([^\s#'"]+)\1(?:\s+#.*)?\s*$/;

export function classifyActionReference(reference) {
  if (reference.startsWith('./') || reference.startsWith('docker://'))
    return {kind:'local-or-docker', status:'NOT_JAVASCRIPT_ACTION_MANIFEST_VERIFIED'};
  if (reference.includes('$'+'{{'))
    return {kind:'expression', status:'DYNAMIC_REF_REVIEW_REQUIRED'};
  const at = reference.lastIndexOf('@');
  if (at < 1) return {kind:'unknown',status:'UNRESOLVED_ACTION_REFERENCE'};
  const name = reference.slice(0,at);
  const pin = reference.slice(at+1);
  const immutable = SHA40.test(pin);
  if (OBSOLETE_NODE20_ACTION_REFS[name] === pin || ADDITIONAL_NODE20_ACTION_REFS[name] === pin)
    return {kind:'remote',name,pin,immutable,status:'BLOCKED_KNOWN_NODE20_PIN'};
  if (REVIEWED_NODE24_ACTION_REFS[name] === pin)
    return {kind:'remote',name,pin,immutable,status:'REVIEWED_NODE24_PIN'};
  return {kind:'remote',name,pin,immutable,status:
    immutable?'RUNTIME_METADATA_UNVERIFIED':'MUTABLE_PIN_AND_RUNTIME_UNVERIFIED'};
}

export function scanWorkflowActionReferences(source,file) {
  return source.replace(/\r\n/g,'\n').split('\n').flatMap((line,i)=>{
    if (/^\s*#/.test(line)) return [];
    const match = line.match(USES)||line.match(JOB_USES);
    if (!match) {
      if (/^\s*(?:-\s*)?uses:/.test(line))
        return [{file,line:i+1,reference:null,status:'UNPARSEABLE_USES_REVIEW_REQUIRED',kind:'unresolved'}];
      return [];
    }
    return [{file,line:i+1,reference:match[2],...classifyActionReference(match[2])}];
  });
}

export function inventoryWorkflowActions(directory=new URL('../.github/workflows/',import.meta.url)) {
  const names=fs.readdirSync(directory).filter(x=>/\.ya?ml$/i.test(x)).sort();
  const rows=names.flatMap(name=>
    scanWorkflowActionReferences(fs.readFileSync(new URL(name,directory),'utf8'),name));
  return {files:names.length, references:rows.length, rows,
    blocked:rows.filter(x=>x.status==='BLOCKED_KNOWN_NODE20_PIN'),
    unsafe:rows.filter(x=>['BLOCKED_KNOWN_NODE20_PIN','UNPARSEABLE_USES_REVIEW_REQUIRED','DYNAMIC_REF_REVIEW_REQUIRED','UNRESOLVED_ACTION_REFERENCE'].includes(x.status)),
    needsReview:rows.filter(x=>!['REVIEWED_NODE24_PIN','NOT_JAVASCRIPT_ACTION_MANIFEST_VERIFIED'].includes(x.status))};
}

if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=inventoryWorkflowActions();
  process.stdout.write(JSON.stringify(result)+'\n');
  if (result.needsReview.length) process.exitCode=1;
}
