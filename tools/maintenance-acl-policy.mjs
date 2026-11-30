import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const baselineBytes=fs.readFileSync(new URL('../approvals/maintenance-acl-baseline/pc-c06-v1.json',import.meta.url));
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const PINNED_BASELINE_SHA256='caa76cd50c692148a97bdd1d82a9be3ef16fbb0a51abf2c9596d59d41eaf9cc3';
const baselineText=baselineBytes.toString('utf8');
if(!Buffer.from(baselineText,'utf8').equals(baselineBytes)||/\r(?!\n)/.test(baselineText))
 throw Error('ACL_BASELINE_EOL_INVALID');
const baselineHasCrlf=/\r\n/.test(baselineText);
if(baselineHasCrlf&&baselineText.replace(/\r\n/g,'').includes('\n'))
 throw Error('ACL_BASELINE_EOL_INVALID');
const canonicalBaselineBytes=Buffer.from(baselineText.replace(/\r\n/g,'\n'),'utf8');
if(sha256(canonicalBaselineBytes)!==PINNED_BASELINE_SHA256)throw Error('ACL_BASELINE_PIN_MISMATCH');
const baseline=JSON.parse(canonicalBaselineBytes.toString('utf8'));
const OWNER_SID_HELPER_PATH=fileURLToPath(new URL('./maintenance-owner-sid.vbs',import.meta.url));
const PINNED_OWNER_SID_HELPER_SHA256='8a3d573121c50a483b79952b2c45b7b76f9c3b01063f9c4716df0c6cde6afc63';
if(baseline.schema!=='ZGMINI_MAINTENANCE_ACL_BASELINE_V1'||baseline.approved!==true
  ||baseline.ownerScope?.ownerSid!==baseline.approvedBySid||!Array.isArray(baseline.ownerScope?.maintenancePaths))
 throw Error('ACL_BASELINE_SCHEMA_INVALID');

const result=(status,reason,extra={})=>({status,reason,aclVerified:false,...extra});
const normalize=p=>path.normalize(p).replace(/[\\/]+$/,'').toLowerCase();
const uniqueSorted=values=>[...values].sort((a,b)=>a.localeCompare(b,'en'));
const principalNames=Object.values(baseline.principals).sort((a,b)=>b.length-a.length);
const principalPattern=principalNames.map(value=>value.replace(/\\/g,'\\\\')).join('|');
const aceLinePattern=new RegExp('(?:^|\\s+)('+principalPattern+'):((?:\\([^)]+\\))+)\\s*$');

function enumerateTree(rootPath,io){
 const root=path.resolve(rootPath),stack=[root],objects=[],seen=new Set();
 while(stack.length){
  const current=stack.pop(),key=normalize(current);
  if(seen.has(key))throw Error('ACL_TREE_DUPLICATE_PATH');
  seen.add(key);
  const st=io.lstatSync(current);
  if(st.isSymbolicLink()||(!st.isDirectory()&&!st.isFile()))throw Error('ACL_TREE_REPARSE_OR_SPECIAL_FILE');
  if(!Number.isFinite(st.dev)||!Number.isFinite(st.ino)||st.ino<=0
   ||!Number.isFinite(st.mode)||!Number.isFinite(st.size)
   ||!Number.isFinite(st.mtimeMs)||!Number.isFinite(st.birthtimeMs))
   throw Error('ACL_FILE_ID_UNAVAILABLE');
  const identity={dev:st.dev,ino:st.ino,mode:st.mode,size:st.size,
   mtimeMs:st.mtimeMs,birthtimeMs:st.birthtimeMs};
  objects.push({nativePath:current,outputPath:path.resolve(current),directory:st.isDirectory(),identity});
  if(st.isDirectory()){
   const names=io.readdirSync(current).slice().sort((a,b)=>String(a).localeCompare(String(b),'en'));
   for(let i=names.length-1;i>=0;i--)stack.push(path.join(current,names[i]));
  }
 }
 return objects.sort((a,b)=>normalize(a.outputPath).localeCompare(normalize(b.outputPath),'en'));
}

function parseAclOutput(output,knownObjects){
 if(typeof output!=='string'||!output.length)throw Error('ACL_OUTPUT_EMPTY');
 const entries=new Map();
 let current=null;
 for(const line of output.split(/\r?\n/)){
  if(!line.trim())continue;
  if(!line.includes(':('))continue;
  const match=line.match(aceLinePattern);
  if(!match)throw Error('ACL_UNRECOGNIZED_ACE');
  const before=line.slice(0,match.index).trim();
  if(before){
   const key=normalize(before);
   if(!knownObjects.has(key)||entries.has(key))throw Error('ACL_UNEXPECTED_OR_DUPLICATE_OBJECT');
   current=key;entries.set(key,[]);
  }else if(!current||!entries.has(current)){
   throw Error('ACL_ORPHAN_ACE_LINE');
  }
  entries.get(current).push(match[1]+':'+match[2]);
 }
 return entries;
}
function assertExactAces(actual,expected){
 return Array.isArray(actual)&&uniqueSorted(actual).join('\n')===uniqueSorted(expected).join('\n')
  &&actual.length===expected.length;
}
function identityOf(target,io){
 const absolute=path.resolve(target),st=io.lstatSync(absolute);
 if(st.isSymbolicLink()||(!st.isDirectory()&&!st.isFile()))throw Error('ACL_TARGET_TYPE_INVALID');
 if(!Number.isFinite(st.dev)||!Number.isFinite(st.ino)||st.ino<=0
  ||!Number.isFinite(st.mode)||!Number.isFinite(st.size)
  ||!Number.isFinite(st.mtimeMs)||!Number.isFinite(st.birthtimeMs))
  throw Error('ACL_FILE_ID_UNAVAILABLE');
 return {path:absolute,directory:st.isDirectory(),dev:st.dev,ino:st.ino,mode:st.mode,
  size:st.size,mtimeMs:st.mtimeMs,birthtimeMs:st.birthtimeMs};
}
function sameIdentity(a,b){
 return normalize(a.path)===normalize(b.path)&&a.directory===b.directory
  &&a.dev===b.dev&&a.ino===b.ino&&a.mode===b.mode&&a.size===b.size
  &&a.mtimeMs===b.mtimeMs&&a.birthtimeMs===b.birthtimeMs;
}
function querySingle(target,expected,spawn,io,expectedKind){
 const absolute=path.resolve(target),identity=identityOf(absolute,io);
 if(expectedKind&&identity.directory!==(expectedKind==='directory'))throw Error('ACL_TARGET_TYPE_INVALID');
 const known=new Map([[normalize(absolute),{nativePath:absolute,directory:identity.directory}]]);
 const output=spawn('C:/Windows/System32/icacls.exe',[absolute],{
  encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768
 });
 const rows=parseAclOutput(output,known);
 const actual=rows.get(normalize(absolute));
 if(!actual||!assertExactAces(actual,expected))throw Error('ACL_TARGET_POLICY_MISMATCH');
 return actual;
}
function startupDirectories(startupPath){
 const rows=[];
 let current=path.dirname(startupPath);
 for(let i=0;i<6;i++){
  rows.unshift(current);
  current=path.dirname(current);
 }
 return rows;
}
function parseWhoamiUser(output){
 if(typeof output!=='string')throw Error('CURRENT_USER_OUTPUT_INVALID');
 const candidates=output.split(/\r?\n/).map(line=>line.trim()).filter(line=>
  line.includes('\\')||/S-1-\d/.test(line));
 const rows=candidates.map(line=>line.split(/\s+/));
 if(rows.length!==1||rows[0].length!==2
  ||rows[0][0]!==baseline.approvedBy||rows[0][1]!==baseline.approvedBySid
  ||!/^S-1-\d+(?:-\d+)+$/.test(rows[0][1]))
  throw Error('CURRENT_USER_SID_MISMATCH');
 return {user:rows[0][0],sid:rows[0][1]};
}
function readOwnerSid(target,spawn,io){
 const helperBytes=io.readFileSync(OWNER_SID_HELPER_PATH);
 if(sha256(helperBytes)!==PINNED_OWNER_SID_HELPER_SHA256)
  throw Error('ACL_OWNER_HELPER_PIN_MISMATCH');
 const output=spawn('C:/Windows/System32/cscript.exe',
  ['//NoLogo',OWNER_SID_HELPER_PATH,path.resolve(target)],{
   encoding:'utf8',windowsHide:true,timeout:15000,maxBuffer:32768
  });
 const helperAfter=io.readFileSync(OWNER_SID_HELPER_PATH);
 if(sha256(helperAfter)!==PINNED_OWNER_SID_HELPER_SHA256)
  throw Error('ACL_OWNER_HELPER_CHANGED_DURING_OBSERVATION');
 if(typeof output!=='string')throw Error('ACL_OWNER_SID_OUTPUT_INVALID');
 const lines=output.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
 if(lines.length!==1)throw Error('ACL_OWNER_SID_OUTPUT_INVALID');
 const match=lines[0].match(/^OWNER_SID=(S-1-\d+(?:-\d+)+)$/);
 if(!match)throw Error('ACL_OWNER_SID_OUTPUT_INVALID');
 return match[1];
}
function sameTreeIdentity(first,second){
 return first.length===second.length&&first.every((item,index)=>{
  const other=second[index];
  return normalize(item.outputPath)===normalize(other.outputPath)
   &&item.directory===other.directory
   &&item.identity.dev===other.identity.dev&&item.identity.ino===other.identity.ino
   &&item.identity.mode===other.identity.mode&&item.identity.size===other.identity.size
   &&item.identity.mtimeMs===other.identity.mtimeMs
   &&item.identity.birthtimeMs===other.identity.birthtimeMs;
 });
}
function readTreeAcl(rootPath,objects,spawn){
 const objectMap=new Map(objects.map(x=>[normalize(x.outputPath),x]));
 const output=spawn('C:/Windows/System32/icacls.exe',[path.resolve(rootPath),'/T','/C'],{
  encoding:'utf8',windowsHide:true,timeout:120000,maxBuffer:16*1024*1024
 });
 const parsed=parseAclOutput(output,objectMap);
 if(parsed.size!==objectMap.size)throw Error('MAINTENANCE_TREE_OBJECT_SET_MISMATCH');
 return parsed;
}

function buildFingerprint(treeRows,extraRows){
 const value={
  baselineId:baseline.baselineId,
  maintenance:treeRows.map(x=>({path:x.path,kind:x.kind,aces:uniqueSorted(x.aces)})),
  boundary:extraRows.boundary,
  startup:extraRows.startup,
  owners:extraRows.owners
 };
 return sha256(Buffer.from(JSON.stringify(value)));
}

export const MAINTENANCE_ACL_EXPECTED_RULES=Object.freeze(baseline.rules);
export const APPROVED_MAINTENANCE_ACL_BASELINE=Object.freeze({
 baselineId:baseline.baselineId,
 approvedBy:baseline.approvedBy,
 approvedBySid:baseline.approvedBySid,
 policySha256:PINNED_BASELINE_SHA256
});

/**
 * Read-only, fail-closed verification of every installed maintenance-tree DACL,
 * the E:\ZGmini inheritance boundary, six Startup ancestors, and the Startup VBS.
 * It does not change ACLs, ownership, files, leases, or policy.
 */
export function inspectApprovedMaintenanceAcl({
 rootPath,startupPath,platform=process.platform,spawn,io=fs
}={}){
 if(platform!=='win32')return result('ACL_QUERY_UNAVAILABLE','WINDOWS_REQUIRED');
 if(typeof rootPath!=='string'||!path.isAbsolute(rootPath)
  ||typeof startupPath!=='string'||!path.isAbsolute(startupPath)
  ||typeof spawn!=='function')return result('ACL_QUERY_UNAVAILABLE','INPUT_INVALID');
 try{
  const who=spawn('C:/Windows/System32/whoami.exe',['/user'],{
   encoding:'utf8',windowsHide:true,timeout:10000,maxBuffer:32768
  });
  parseWhoamiUser(who);

  const firstTree=enumerateTree(rootPath,io);
  if(!firstTree.length)return result('ACL_POLICY_MISMATCH','MAINTENANCE_TREE_EMPTY');
  const objectMap=new Map(firstTree.map(x=>[normalize(x.outputPath),x]));
  const parsed=readTreeAcl(rootPath,firstTree,spawn);
  const treeRows=[];
  let aceCount=0;
  for(const object of firstTree){
   const key=normalize(object.outputPath),aces=parsed.get(key);
   const rule=object.directory?baseline.rules.maintenanceDirectory:baseline.rules.maintenanceFile;
   if(!aces||!assertExactAces(aces,rule.aces))
    return result('ACL_POLICY_MISMATCH','MAINTENANCE_DACL_MISMATCH',{
     relativePath:path.relative(path.resolve(rootPath),object.nativePath)||'.',
     expectedAces:rule.aces.length,observedAces:aces?.length??0
    });
   aceCount+=aces.length;
   treeRows.push({path:path.relative(path.resolve(rootPath),object.nativePath)||'.',
    kind:object.directory?'directory':'file',aces});
  }
  const boundary=path.resolve(rootPath,'..','..');
  const startupPathRows=startupDirectories(startupPath);
  const guardedTargets=[boundary,...startupPathRows,startupPath];
  const guardedIdentities=guardedTargets.map(target=>identityOf(target,io));
  const boundaryAces=querySingle(boundary,baseline.rules.zgminiBoundary.aces,spawn,io,'directory');

  const startupRows=[];
  const ancestorAces=baseline.rules.startupAncestorDirectory.aces;
  for(const dir of startupPathRows){
   const aces=querySingle(dir,ancestorAces,spawn,io,'directory');
   startupRows.push({path:dir,kind:'directory',aces});
  }
  const startupFileAces=querySingle(startupPath,baseline.rules.startupFile.aces,spawn,io,'file');
  startupRows.push({path:startupPath,kind:'file',aces:startupFileAces});

  const ownerTargets=baseline.ownerScope.maintenancePaths.map(rel=>rel==='.'?rootPath:path.join(rootPath,rel));
  ownerTargets.push(startupPath);
  const owners=ownerTargets.map(target=>{
   const stat=io.lstatSync(target);
   if(stat.isSymbolicLink()||(!stat.isDirectory()&&!stat.isFile()))throw Error('ACL_OWNER_TARGET_TYPE_INVALID');
   const ownerSid=readOwnerSid(target,spawn,io);
   if(ownerSid!==baseline.ownerScope.ownerSid)throw Error('ACL_OWNER_POLICY_MISMATCH');
   return {path:path.resolve(target),ownerSid};
  });

  // CAS-style final observation: object identity, exact DACLs and exact owner SIDs
  // must remain unchanged across the complete read-only inspection.
  const secondTree=enumerateTree(rootPath,io);
  if(!sameTreeIdentity(firstTree,secondTree))throw Error('ACL_TREE_CHANGED_DURING_OBSERVATION');
  const finalParsed=readTreeAcl(rootPath,secondTree,spawn);
  for(const object of firstTree){
   const key=normalize(object.outputPath);
   if(!assertExactAces(finalParsed.get(key),parsed.get(key)))
    throw Error('ACL_TREE_DACL_CHANGED_DURING_OBSERVATION');
  }
  const finalBoundaryAces=querySingle(boundary,baseline.rules.zgminiBoundary.aces,spawn,io,'directory');
  if(!assertExactAces(finalBoundaryAces,boundaryAces))
   throw Error('ACL_BOUNDARY_DACL_CHANGED_DURING_OBSERVATION');
  for(const row of startupRows){
   const expected=row.kind==='file'?baseline.rules.startupFile.aces:baseline.rules.startupAncestorDirectory.aces;
   const finalAces=querySingle(row.path,expected,spawn,io,row.kind);
   if(!assertExactAces(finalAces,row.aces))
    throw Error('ACL_STARTUP_DACL_CHANGED_DURING_OBSERVATION');
  }
  const finalOwners=ownerTargets.map(target=>readOwnerSid(target,spawn,io));
  if(finalOwners.some(sid=>sid!==baseline.ownerScope.ownerSid))
   throw Error('ACL_OWNER_POLICY_MISMATCH');
  const finalGuardedIdentities=guardedTargets.map(target=>identityOf(target,io));
  if(guardedIdentities.some((identity,index)=>!sameIdentity(identity,finalGuardedIdentities[index])))
   throw Error('ACL_SINGLE_TARGET_CHANGED_DURING_OBSERVATION');
  const fingerprint=buildFingerprint(treeRows,{
   boundary:baseline.rules.zgminiBoundary.aces,startup:startupRows,owners
  });
  return {
   status:'ACL_POLICY_VERIFIED',aclVerified:true,
   baselineId:baseline.baselineId,baselineSha256:PINNED_BASELINE_SHA256,
   operatorSid:baseline.approvedBySid,objectsVerified:treeRows.length,
   aceEntriesVerified:aceCount+boundaryAces.length+startupRows.reduce((n,x)=>n+x.aces.length,0),
   startupTargetsVerified:startupRows.length,ownerTargetsVerified:owners.length,fingerprint
  };
 }catch(error){
  const code=typeof error?.message==='string'&&/^[A-Z0-9_]{3,80}$/.test(error.message)
   ?error.message:'ACL_QUERY_FAILED';
  return result(code==='ACL_TARGET_POLICY_MISMATCH'||code==='ACL_UNRECOGNIZED_ACE'
   ||code==='ACL_UNEXPECTED_OR_DUPLICATE_OBJECT'||code==='ACL_ORPHAN_ACE_LINE'
   ||code==='ACL_TREE_REPARSE_OR_SPECIAL_FILE'||code==='ACL_TREE_DUPLICATE_PATH'
   ||code==='ACL_TREE_CHANGED_DURING_OBSERVATION'||code==='ACL_SINGLE_TARGET_CHANGED_DURING_OBSERVATION'
   ||code==='ACL_TREE_DACL_CHANGED_DURING_OBSERVATION'
   ||code==='ACL_BOUNDARY_DACL_CHANGED_DURING_OBSERVATION'||code==='ACL_STARTUP_DACL_CHANGED_DURING_OBSERVATION'
   ||code==='ACL_OWNER_POLICY_MISMATCH'||code==='CURRENT_USER_SID_MISMATCH'
   ?'ACL_POLICY_MISMATCH':'ACL_QUERY_UNAVAILABLE',code);
 }
}
