// Historical non-executable bytes only; no retired workflow is restored.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const fixture=JSON.parse(fs.readFileSync(new URL('../fixtures/legacy-source-workflow-b650.json',import.meta.url),'utf8'));
export const legacySourceWorkflowBytes=Buffer.from(fixture.base64,'base64');
const actual=createHash('sha1').update(Buffer.from('blob '+legacySourceWorkflowBytes.length+'\0')).update(legacySourceWorkflowBytes).digest('hex');
if(actual!=='b6507d1efbd87b44eb1752f4ec6ec43e87260776'||fixture.blobSha!==actual)throw Error('HISTORICAL_SOURCE_BLOB_MISMATCH');
