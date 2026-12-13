// Pure evidence validation; callers must supply observed pagination metadata.
export function monitorCoverage(required,observed){
 const missing=[];
 if(!Array.isArray(required)||!required.length||new Set(required).size!==required.length||!Array.isArray(observed))return {coverageComplete:false,missing:['INVALID_SCOPE']};
 for(const name of required){
  const matches=observed.filter(x=>x?.name===name);
  if(matches.length!==1){missing.push(name+':SCOPE');continue;}
  const x=matches[0],pages=x.pages;
  if(x.ok!==true||!Array.isArray(pages)||!pages.length){missing.push(name+':QUERY');continue;}
  const ids=new Set(),cursors=new Set();let valid=true;
  for(let i=0;i<pages.length;i++){
   const p=pages[i];
   if(!p||!Array.isArray(p.ids)||p.cursor!==(i===0?null:pages[i-1].nextCursor)||cursors.has(p.cursor)){valid=false;break;}
   cursors.add(p.cursor);
   if(i<pages.length-1&&(typeof p.nextCursor!=='string'||!p.nextCursor)){valid=false;break;}
   if(i===pages.length-1&&p.nextCursor!==null){valid=false;break;}
   for(const id of p.ids){if(typeof id!=='string'||!id||ids.has(id))valid=false;ids.add(id);}
  }
  if(!valid||x.terminalVerified!==true)missing.push(name+':PAGINATION');
  if(!Number.isSafeInteger(x.total)||x.total<0||x.total!==ids.size)missing.push(name+':COUNT');
  if(x.evidenceComplete!==true)missing.push(name+':EVIDENCE');
 }
 return {coverageComplete:missing.length===0,missing};
}
