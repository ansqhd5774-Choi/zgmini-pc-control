// Historical evidence identity; does not grant execution authority.
export const LEGACY_SOURCE_CI=Object.freeze({id:416355595,path:'.github/workflows/controller-maintenance-source-tests.yml'});
export function matchesLegacySourceCI(run,headSha){
 return typeof headSha==='string'&&/^[a-f0-9]{40}$/.test(headSha)&&Number.isSafeInteger(run?.id)&&run.id>0&&run.workflow_id===LEGACY_SOURCE_CI.id&&run.path===LEGACY_SOURCE_CI.path&&run.event==='pull_request'&&run.status==='completed'&&run.conclusion==='success'&&run.repository?.id===1442936296&&run.repository?.full_name==='ansqhd5774-Choi/zgmini-pc-control'&&run.head_repository?.id===1442936296&&run.head_sha===headSha;
}
