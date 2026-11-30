import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
export function inventory(root=new URL('../.github/workflows/',import.meta.url)){
 const files=fs.readdirSync(root).filter(n=>/\.ya?ml$/i.test(n)).sort();
 const texts=files.map(name=>({name,source:fs.readFileSync(new URL(name,root),'utf8').replaceAll('\r\n','\n')}));
 const jobs=texts.flatMap(x=>parseJobBlocks(x.source,x.name));
 const digest=createHash('sha256').update(texts.map(x=>x.name+'\0'+x.source).join('\0')).digest('hex');
 return {files:files.length,jobs:jobs.length,digest,rows:jobs};
}
export function updateDocuments(){
 const v=inventory();
 const root=new URL('../docs/operations/',import.meta.url);
 const matrix=new URL('DEVELOPMENT_ADMISSION_JOB_INVENTORY.md',root);
 let text=fs.readFileSync(matrix,'utf8');
 const rows=v.rows.map(r=>{
  const privacy=r.privacyClass==='private-guard-only'?'true-only':r.privacyClass==='private-plus-public-branch'?'mixed':r.privacyClass==='public-guard'?'false-only':'none';
  return `| \`${r.file}\` | \`${r.job}\` | \`${r.runner}\` | ${privacy} | ${r.fixedRepo||r.fixedOwner||r.actorId?'marker present':'see validator/dependency'} | ${r.selfHosted?'effect-specific operating scope':'D hosted/source or GitHub metadata'} | Runtime/identity guards apply only to the effect; ordinary source CI requires no PC receipt |`;
 });
 const summary={
  privateOnly:v.rows.filter(r=>r.privacyClass==='private-guard-only').length,
  mixed:v.rows.filter(r=>r.privacyClass==='private-plus-public-branch').length,
  publicGuard:v.rows.filter(r=>r.privacyClass==='public-guard').length,
  noPrivatePredicate:v.rows.filter(r=>r.privacyClass==='no-private-predicate').length,
  noPrivateTrue:v.rows.filter(r=>r.privacyClass==='public-guard'||r.privacyClass==='no-private-predicate').length,
  selfHosted:v.rows.filter(r=>r.selfHosted).length
 };
 let inserted=false;text=text.split(/\r?\n/).flatMap(line=>{
  if(!line.startsWith('| `'))return [line];
  if(inserted)return [];inserted=true;return rows;
 }).join('\n');
 text=text.replace(/(?:Baseline Main|Workflow source digest \(SHA256\)): `[^`]+`[ ]*/,'Workflow source digest (SHA256): `'+v.digest+'`');
 text=text.replace(/Recursive Git tree: \d+ active/,`Recursive Git tree: ${v.files} active`);
 text=text.replace(/The matrix contains \*\*\d+ Job rows across all \d+ current workflow files\*\*\./,
  'The matrix contains **'+v.jobs+' Job rows across all '+v.files+' current workflow files**.');
 text=text.replace(/^\| No `repository\.private` predicate \| \d+ \|/m,
  '| No `repository.private` predicate | '+summary.noPrivatePredicate+' |');
 text=text.replace(/^\| Private-only \| \d+ \|/m,
  '| Private-only | '+summary.privateOnly+' |');
 text=text.replace(/^\| Mixed Private\/Public \| \d+ \|/m,
  '| Mixed Private/Public | '+summary.mixed+' |');
 text=text.replace(/^\| Public guard \| \d+ \|/m,
  '| Public guard | '+summary.publicGuard+' |');
 text=text.replace(/^\| \*\*Total\*\* \| \*\*\d+\*\* \| Canonical Main inventory snapshot; \d+ rows are listed\./m,
  '| **Total** | **'+v.jobs+'** | Canonical Main inventory snapshot; '+v.jobs+' rows are listed.');
 text=text.replace(/- Active Workflow files: \*\*\d+\*\*\./,
  '- Active Workflow files: **'+v.files+'**.');
 text=text.replace(/- Top-level Jobs: \*\*\d+\*\*\./,
  '- Top-level Jobs: **'+v.jobs+'**.');
 text=text.replace(/- Public-guard Jobs: \*\*\d+\*\*\./,
  '- Public-guard Jobs: **'+summary.publicGuard+'**.');
 text=text.replace(/- Jobs with no `repository\.private == true` predicate: \*\*\d+\*\* \([^\n]*\)\./,
  '- Jobs with no `repository.private == true` predicate: **'+summary.noPrivateTrue+'** ('+summary.publicGuard+' Public-guard plus '+summary.noPrivatePredicate+' without either Private predicate).');
 if(!text.includes('Counts and generated rows are an advisory source snapshot.'))
  text=text.replace(/\n## Purpose/,'\n> Counts and generated rows are an advisory source snapshot. New hosted source CI is not blocked by an old count or missing Markdown row. Regenerate with `node tools/development-job-inventory.mjs --write`; operating effects retain their explicit identity and approval contracts.\n\n## Purpose');
 fs.writeFileSync(matrix,text);
 const semantic=new URL('DEVELOPMENT_ADMISSION_SEMANTIC_REVIEW.md',root);
 let s=fs.readFileSync(semantic,'utf8').replace(/(?:Main baseline|Workflow source digest \(SHA256\)): `[^`]+`[ ]*/,'Workflow source digest (SHA256): `'+v.digest+'`');
 s=s.replace(/current \d+-workflow \/ \d+-Job inventory/,`current ${v.files}-workflow / ${v.jobs}-Job inventory`);
 s=s.replace(/- Workflow files \/ top-level Jobs: \*\*\d+ \/ \d+\*\*\./,
  '- Workflow files / top-level Jobs: **'+v.files+' / '+v.jobs+'**.');
 s=s.replace(/- Public-only guard Jobs: \*\*\d+\*\*; Jobs without either Private predicate: \*\*\d+\*\*\./,
  '- Public-only guard Jobs: **'+summary.publicGuard+'**; Jobs without either Private predicate: **'+summary.noPrivatePredicate+'**.');
 s=s.replace(/- Total Jobs without `repository\.private == true`: \*\*\d+\*\*\./,
  '- Total Jobs without `repository.private == true`: **'+summary.noPrivateTrue+'**.');
 s=s.replace(/- Self-hosted Jobs: \*\*\d+\*\*\./,
  '- Self-hosted Jobs: **'+summary.selfHosted+'**.');
 fs.writeFileSync(semantic,s);
 return {workflowFiles:v.files,jobs:v.jobs,sourceDigest:v.digest};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 console.log(JSON.stringify(process.argv.includes('--write')?updateDocuments():inventory()));
}
export function parseJobBlocks(source, file) {
  const lines = source.split(/\r?\n/);
  const jobsIndex = lines.findIndex(line => /^jobs:\s*$/.test(line));
  if (jobsIndex < 0) return [];
  const jobs = [];
  let current = null;
  for (let i = jobsIndex + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^\S/.test(line) && line.trim()) break;
    const match = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if (match) {
      if (current) jobs.push(current);
      current = { file, id: match[1], lines: [] };
      continue;
    }
    if (current) current.lines.push(line);
  }
  if (current) jobs.push(current);
  return jobs.map(job => {
    const block = job.lines.join('\n');
    const privateTrueOccurrences = (block.match(/github\.event\.repository\.private\s*==\s*true/g) ?? []).length;
    const privateTrue = privateTrueOccurrences > 0;
    const publicFalse = /github\.event\.repository\.private\s*==\s*false/.test(block);
    const fixedRepo = /github\.event\.repository\.id\s*==\s*1442936296/.test(block);
    const fixedOwner = /github\.event\.repository\.owner\.id\s*==\s*327938088/.test(block);
    const actorId = /github\.(?:actor_id|event\.sender\.id|event\.issue\.user\.id|event\.workflow_run\.actor\.id)\s*==\s*327938088/.test(block);
    const runner = block.match(/^\s{4}runs-on:\s*(.+)$/m)?.[1]?.trim() ?? 'UNDECLARED';
    const steps = job.lines.filter(line => /^      - /.test(line)).length;
    const privacyClass = privateTrue && publicFalse
      ? 'private-plus-public-branch'
      : privateTrue ? 'private-guard-only'
      : publicFalse ? 'public-guard'
      : 'no-private-predicate';
    return {
      file: job.file,
      job: job.id,
      privacyClass,
      privateTrueOccurrences,
      fixedRepo,
      fixedOwner,
      actorId,
      runner,
      selfHosted: /self-hosted/i.test(runner),
      stepItems: steps
    };
  });
}
