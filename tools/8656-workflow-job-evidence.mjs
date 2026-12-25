// Source evidence extractor, not an authorization engine.
import {parseJobBlocks} from './development-job-inventory.mjs';

export function extractWorkflowEvidence(source, file) {
  const lines = source.split(/\r?\n/);
  const top = key => {
    const start = lines.findIndex(l => new RegExp('^'+key+':(?:\\s|$)').test(l));
    if(start < 0) return null;
    let end=start+1;
    while(end<lines.length && !/^[A-Za-z][\\w-]*:/.test(lines[end])) end++;
    return lines.slice(start,end).join('\n');
  };
  const jobs = top('jobs');
  if (!jobs) throw new Error('MISSING_JOBS');
  const blocks = jobs.split(/\n(?=  [A-Za-z0-9_-]+:\s*(?:\n|$))/);
  const workflowPermissions = top('permissions');
  const eventSource = top('on');
  if (!eventSource) throw new Error('MISSING_EVENTS');
  const rows = parseJobBlocks(source,file).map(row => {
    const block = blocks.find(b=>b.startsWith('  '+row.job+':'));
    if(!block) throw new Error('MISSING_JOB_BLOCK');
    const local = block.match(/^    permissions:[^\n]*(?:\n(?: {6,}[^\n]*|\s*$))*/m)?.[0] ?? null;
    return {...row, eventSource, permissionSource:local ?? workflowPermissions,
      permissionOrigin:local!==null?'job':workflowPermissions!==null?'workflow':'repository-default-unresolved',
      jobSource:block};
  });
  if(!rows.length) throw new Error('NO_JOB_ROWS');
  return {file,eventSource,workflowPermissions,rows};
}
