// Per-process, privacy-safe GitHub REST request accounting for handoff runners.
// Records actual HTTP attempts; never retains URLs, query values, tokens or bodies.
const routeOf = resource => {
  const path=String(resource??'').split('?')[0].replace(/^\/+|\/+$/g,'');
  if(/^actions\/runs$/.test(path))return 'actions.runs.list';
  if(/^actions\/runs\/\d+$/.test(path))return 'actions.runs.read';
  if(/^actions\/runs\/\d+\/attempts\/\d+\/jobs$/.test(path))return 'actions.jobs.list';
  if(/^actions\/jobs\/\d+\/logs$/.test(path))return 'actions.jobs.logs';
  if(/^actions\/workflows(?:\/\d+)?$/.test(path))return 'actions.workflows';
  if(/^issues\/\d+\/comments$/.test(path))return 'issues.comments';
  if(/^issues\/\d+$/.test(path))return 'issues.read';
  if(/^issues$/.test(path))return 'issues.list';
  if(/^search\/issues$/.test(path))return 'issues.search';
  if(/^pulls\/\d+$/.test(path))return 'pulls.read';
  if(/^commits\/main$/.test(path)||/^commits\/[a-f0-9]{40}$/.test(path))return 'commits.read';
  if(/^compare\//.test(path))return 'compare';
  return 'other';
};
export function createGithubApiMetrics({now=()=>Date.now()}={}){
  if(typeof now!=='function')throw Error('GITHUB_API_METRICS_CLOCK_INVALID');
  let requests=0,completed=0,transportFailures=0,totalDurationMs=0,maxDurationMs=0;
  const byRoute=Object.create(null),byMethod=Object.create(null),byStatus=Object.create(null),pages=Object.create(null);
  const begin=(resource,method='GET')=>{
    const route=routeOf(resource),verb=String(method).toUpperCase(),started=now();
    if(!Number.isFinite(started))throw Error('GITHUB_API_METRICS_CLOCK_INVALID');
    requests++;
    const row=byRoute[route]??(byRoute[route]={requests:0,completed:0,failures:0,durationMs:0,maxDurationMs:0});
    row.requests++;
    byMethod[verb]=(byMethod[verb]||0)+1;
    const query=String(resource??'').split('?')[1]||'';
    const page=Number(new URLSearchParams(query).get('page')||'');
    if(Number.isSafeInteger(page)&&page>0)pages[route]=(pages[route]||0)+1;
    return Object.freeze({route,started});
  };
  const finish=(ticket,status)=>{
    if(!ticket||!Number.isFinite(ticket.started)||!Number.isInteger(status)||status<100||status>599)
      throw Error('GITHUB_API_METRICS_COMPLETION_INVALID');
    const elapsed=Math.max(0,now()-ticket.started),row=byRoute[ticket.route];
    completed++;row.completed++;row.durationMs+=elapsed;row.maxDurationMs=Math.max(row.maxDurationMs,elapsed);
    totalDurationMs+=elapsed;maxDurationMs=Math.max(maxDurationMs,elapsed);
    const bucket=String(Math.floor(status/100))+'xx';byStatus[bucket]=(byStatus[bucket]||0)+1;
  };
  const fail=ticket=>{
    if(!ticket||!Number.isFinite(ticket.started))throw Error('GITHUB_API_METRICS_FAILURE_INVALID');
    const elapsed=Math.max(0,now()-ticket.started),row=byRoute[ticket.route];
    transportFailures++;row.failures++;totalDurationMs+=elapsed;maxDurationMs=Math.max(maxDurationMs,elapsed);
    row.durationMs+=elapsed;row.maxDurationMs=Math.max(row.maxDurationMs,elapsed);
  };
  const snapshot=()=>Object.freeze({schema:'ZGMINI_GITHUB_API_USAGE_V1',requests,completed,
    transportFailures,uncompleted:requests-completed-transportFailures,totalDurationMs,
    maxDurationMs,byMethod:{...byMethod},byStatus:{...byStatus},pages:{...pages},
    byRoute:Object.fromEntries(Object.entries(byRoute).map(([k,v])=>[k,{...v}]))});
  return Object.freeze({begin,finish,fail,snapshot});
}
export const githubApiRoute=routeOf;
