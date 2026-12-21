import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const yaml=readFileSync(new URL('../.github/workflows/pc-job.yml',import.meta.url),'utf8').replace(/\r\n/g,'\n');
const privateCondition="if: contains(github.event.issue.body, 'preimageManifestPath') || contains(github.event.issue.body, 'readbackSpecPath')";
const publicCondition="if: steps.installed_controller.outcome == 'success' && (contains(github.event.issue.body, 'preimageManifestPath') || contains(github.event.issue.body, 'developmentManifestPath') || contains(github.event.issue.body, 'readbackSpecPath'))";
const jobs=yaml.split('\n  approved-pc-job:\n')[1];
const privateJob=jobs.split('\n  public-approved-a:\n')[0];
const publicJob=jobs.split('\n  public-approved-a:\n')[1].split('\n  public-readonly-intake:\n')[0];
test('private and public A stage conditions include readback without dropping legacy routes',()=>{
 assert.ok(privateJob.includes(privateCondition));
 assert.ok(publicJob.includes(publicCondition));
 assert.equal(yaml.split("contains(github.event.issue.body, 'readbackSpecPath')").length,3);
});
test('all other workflow bytes remain equivalent to reviewed baseline',()=>{
 const restored=yaml.replace(privateCondition,"if: contains(github.event.issue.body, 'preimageManifestPath')").replace(publicCondition,"if: steps.installed_controller.outcome == 'success' && (contains(github.event.issue.body, 'preimageManifestPath') || contains(github.event.issue.body, 'developmentManifestPath'))");
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(restored)+'\\0'.replace('\\0','\0')).update(restored).digest('hex'),'6524e01db462c2e80f90961910817c10326382f8');
});
test('public staging follows immutable gate and token stays outside entry',()=>{
 const gate=publicJob.indexOf('id: installed_controller'),stage=publicJob.indexOf('name: Stage approved read-only preimage scope'),entry=publicJob.indexOf('name: Execute fixed host allowlist entry'),upload=publicJob.indexOf('name: Upload sanitized TXT JSON and issue result');
 assert.ok(gate>=0&&gate<stage&&stage<entry&&entry<upload);
 assert.match(publicJob.slice(stage,entry),/continue-on-error: true/);
 assert.match(publicJob.slice(stage,entry),/GITHUB_TOKEN:/);
 assert.doesNotMatch(publicJob.slice(entry,upload),/GITHUB_TOKEN:/);
 assert.match(publicJob.slice(entry,upload),/if: steps.installed_controller.outcome == 'success'/);
 assert.match(publicJob.slice(upload),/if: always\(\) && steps.installed_controller.outcome == 'success'/);
});
