// Single implementation lives inside the Controller's closed import graph.
// Writer B keeps this stable path so existing consumers/tests remain unchanged.
export {insertionAnchorIndices,validateInsertions,applyApprovedInsertions,materializeApprovedWriterFile,materializePreparedWriterFile} from '../controller/insert-only-patch.mjs';
