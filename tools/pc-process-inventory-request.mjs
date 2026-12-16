// Safe request-body generator for the existing process inventory issue intake.
// Does not open an issue, schedule a job, or read/change operating PC resources.
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const ALLOWED_PROBES=new Set(['w06-cnn-task-cadence-readonly']);
export function makeProcessInventoryRequest({role='operating',probe='w06-cnn-task-cadence-readonly',uuid=randomUUID}={}){
 if(role!=='operating'||!ALLOWED_PROBES.has(probe))
  throw Error('REQUEST_SCOPE_INVALID');
 const requestId=uuid();
 if(typeof requestId!=='string'||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(requestId))
  throw Error('REQUEST_ID_INVALID');
 return {schema:'ZGMINI_PC_PROCESS_INVENTORY_REQUEST_V1',
  operation:'process-inventory-readonly',requestId,role,probe};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==2){console.error('REQUEST_SCOPE_INVALID');process.exitCode=2;}
 else console.log(JSON.stringify(makeProcessInventoryRequest()));
}
