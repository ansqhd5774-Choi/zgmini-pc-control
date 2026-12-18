// Pure comparison adapter: caller must authenticate the repository and pin both refs.
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const count=x=>Number.isSafeInteger(x)&&x>=0;
export function normalizeComparison({repository,main,installed,comparable,response,filesComplete=false}={}){
 const unknown={identity:'UNKNOWN',lineage:'UNKNOWN',pendingCommits:null,changedFiles:null};
 if(typeof repository!=='string'||!repository||comparable!==true||!sha(main)||!sha(installed))return unknown;
 if(main===installed)return {identity:'MATCH',lineage:'IDENTICAL',pendingCommits:0,changedFiles:[]};
 const out={...unknown,identity:'DIFFERENT'};
 const x=response;
 if(!x||x.base_commit?.sha!==installed||!sha(x.merge_base_commit?.sha)||!count(x.ahead_by)||!count(x.behind_by))return out;
 const a=x.ahead_by,b=x.behind_by;
 if(x.status==='ahead'&&a>0&&b===0&&x.merge_base_commit.sha===installed){
  out.lineage='MAIN_AHEAD';out.pendingCommits=a;
  if(filesComplete===true&&Array.isArray(x.files)&&x.files.length<300&&x.files.every(f=>typeof f.filename==='string'&&f.filename.length>0)&&new Set(x.files.map(f=>f.filename)).size===x.files.length)out.changedFiles=x.files.map(f=>f.filename).sort();
 }else if(x.status==='behind'&&a===0&&b>0&&x.merge_base_commit.sha===main){out.lineage='INSTALLED_AHEAD';out.pendingCommits=0;}
 else if(x.status==='diverged'&&a>0&&b>0&&x.merge_base_commit.sha!==main&&x.merge_base_commit.sha!==installed){out.lineage='DIVERGED';}
 return out;
}
