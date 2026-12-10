export async function verifyRegisteredPublicAController({host,readLocal,readJson}={}){
 const {createHash}=await import('node:crypto');
 const need=(v,c)=>{if(!v)throw Object.assign(Error(c),{code:c});};
 const sha=v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v),digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const pathOk=p=>/^(controller\/[a-z][a-z0-9-]*\.mjs|config\/operations\.json)$/.test(p);
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const blob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
 need(host?.schema==='ZGMINI_PC_HOST_V1'&&sha(host.controllerSourceSha)&&host.controllerFiles&&typeof host.controllerFiles==='object'&&!Array.isArray(host.controllerFiles),'PUBLIC_TREE_HOST_INVALID');
 const files=Object.keys(host.controllerFiles);need(files.length>=5&&files.length<=512&&files.every(p=>pathOk(p)&&digest(host.controllerFiles[p]))&&typeof readLocal==='function'&&typeof readJson==='function','PUBLIC_TREE_HOST_FILES_INVALID');
 const source=host.controllerSourceSha;
 const contents=async p=>{const v=await readJson('contents/'+p+'?ref=main');need(v?.type==='file'&&v.path===p&&v.encoding==='base64'&&sha(v.sha)&&typeof v.content==='string'&&v.content.length<=180000,'PUBLIC_TREE_SPEC_BLOB_INVALID');const b=Buffer.from(v.content,'base64');need(blob(b)===v.sha,'PUBLIC_TREE_SPEC_BLOB_INVALID');return JSON.parse(b.toString('utf8'));};
 const m=await contents('approvals/controller-updates/'+source+'.json');
 need(m?.schema==='ZGMINI_PC_UPDATE_V1'&&m.targetSha===source&&sha(m.installedSha)&&m.installedSha!==source&&m.controllerOnlyInstall===true&&((m.purpose==='pc-controller-maintenance'&&m.approval?.scope==='PC_CONTROL_CONTROLLER_UPDATE')||(m.purpose==='pc-controller-heavy-readonly'&&m.approval?.scope==='PC_CONTROL_HEAVY_READONLY_UPDATE'))&&m.approval?.grade==='B'&&typeof m.approval.ref==='string'&&/^https:\/\/github\.com\/ansqhd5774-Choi\/zgmini-pc-control\/(?:pull\/[1-9]\d*|commit\/[a-f0-9]{40})$/.test(m.approval.ref),'PUBLIC_TREE_SPEC_SCOPE_INVALID');
 need(Array.isArray(m.allowFiles)&&m.allowFiles.length>0&&m.allowFiles.length<=32&&new Set(m.allowFiles.map(f=>f?.path)).size===m.allowFiles.length&&m.allowFiles.every(f=>f&&pathOk(f.path)&&digest(f.sha256)&&host.controllerFiles[f.path]===f.sha256),'PUBLIC_TREE_EFFECT_FILES_INVALID');
 const fileFingerprint=rows=>hash(Buffer.from(JSON.stringify(rows.map(f=>({path:f.path,sha256:f.sha256})).sort((a,b)=>a.path.localeCompare(b.path)))));const fingerprint=fileFingerprint(m.allowFiles);
 need(m.checks?.status==='PASS'&&m.checks.targetSha===source&&m.checks.manifestSha256===fingerprint&&m.backup?.strategy==='VERSIONED_SNAPSHOT'&&m.backup.rollback?.kind==='RESTORE_INSTALLED_SHA'&&m.backup.rollback.sha===m.installedSha,'PUBLIC_TREE_SPEC_CHECKS_INVALID');
 if(m.selectiveSource){const x=m.selectiveSource;need(x.schema==='ZGMINI_CONTROLLER_SELECTIVE_SOURCE_V1'&&sha(x.mainSha)&&typeof x.branch==='string'&&Array.isArray(x.customPaths)&&new Set(x.customPaths).size===x.customPaths.length&&x.customPaths.every(p=>pathOk(p)&&m.allowFiles.some(f=>f.path===p)),'PUBLIC_TREE_SELECTIVE_SOURCE_INVALID');const p=await contents('approvals/controller-selective-targets/'+source+'.json');need(p.schema==='ZGMINI_CONTROLLER_SELECTIVE_PIN_V1'&&p.targetSha===source&&p.installedSha===m.installedSha&&p.sourceMainSha===x.mainSha&&p.targetBranch===x.branch&&p.approvalRef===m.approval.ref&&Array.isArray(p.customPaths)&&Array.isArray(p.allowFiles)&&JSON.stringify([...p.customPaths].sort())===JSON.stringify([...x.customPaths].sort())&&fileFingerprint(p.allowFiles)===fingerprint,'PUBLIC_TREE_SELECTIVE_PIN_INVALID');const ancestry=await readJson('compare/'+x.mainSha+'...main');need(['ahead','identical'].includes(ancestry?.status)&&ancestry.base_commit?.sha===x.mainSha&&ancestry.merge_base_commit?.sha===x.mainSha&&ancestry.behind_by===0,'PUBLIC_TREE_SOURCE_NOT_ON_MAIN');}
 else{const ancestry=await readJson('compare/'+source+'...main');need(['ahead','identical'].includes(ancestry?.status)&&ancestry.base_commit?.sha===source&&ancestry.merge_base_commit?.sha===source&&ancestry.behind_by===0,'PUBLIC_TREE_SOURCE_NOT_ON_MAIN');}
 const commit=await readJson('git/commits/'+source);need(commit?.sha===source&&sha(commit.tree?.sha),'PUBLIC_TREE_COMMIT_INVALID');
 const root=await readJson('git/trees/'+commit.tree.sha);need(root?.sha===commit.tree.sha&&root.truncated===false&&Array.isArray(root.tree),'PUBLIC_TREE_ROOT_INVALID');
 const directory=name=>{const rows=root.tree.filter(x=>x.path===name&&x.type==='tree'&&sha(x.sha));need(rows.length===1,'PUBLIC_TREE_DIRECTORY_INVALID');return rows[0].sha;};
 const [controllers,config]=await Promise.all([readJson('git/trees/'+directory('controller')),readJson('git/trees/'+directory('config'))]);
 for(const t of [controllers,config])need(t&&t.truncated===false&&Array.isArray(t.tree),'PUBLIC_TREE_TRUNCATED');
 need(controllers.sha===directory('controller')&&config.sha===directory('config'),'PUBLIC_TREE_SUBTREE_INVALID');
 const rows=[...controllers.tree.map(v=>({...v,path:'controller/'+v.path})),...config.tree.map(v=>({...v,path:'config/'+v.path}))].filter(v=>pathOk(v.path));
 need(rows.length===files.length&&new Set(rows.map(r=>r.path)).size===rows.length&&rows.every(r=>r.type==='blob'&&['100644','100755'].includes(r.mode)&&sha(r.sha)&&files.includes(r.path)),'PUBLIC_TREE_FILE_SET_INVALID');
 for(const r of rows){const b=await readLocal(r.path);need(Buffer.isBuffer(b)&&hash(b)===host.controllerFiles[r.path]&&blob(b)===r.sha,'PUBLIC_TREE_INSTALLED_BYTES_MISMATCH');}
 return Object.freeze({status:'PASS',code:'REGISTERED_PUBLIC_A_CONTROLLER_TREE_VERIFIED',controllerSourceSha:source,treeSha:commit.tree.sha,fileCount:files.length,operationalWrites:0,executionAuthorized:false});
}
