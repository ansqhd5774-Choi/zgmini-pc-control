import {parentPort,workerData} from 'node:worker_threads';
import {claimIndependentCasReceipt} from '../../tools/independent-cas-receipt-store.mjs';
parentPort.postMessage(claimIndependentCasReceipt(workerData));
