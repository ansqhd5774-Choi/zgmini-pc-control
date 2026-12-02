// Historical two-PC receipt/source regression only. Live topology has separate tests.
const retired=new Set(["ci-approval-controller-b.yml","ci-native-auto-publish.yml","cnn-sidecar-b-source-ci.yml","w04-r6-dol-manual-source-tests.yml","w05-publication-source-ci.yml","w06-task-create-b-source-ci.yml","pc-host-inventory-readonly.yml","pc-process-inventory-readonly.yml"]);
export const historicalWorkflowUrl=name=>new URL(retired.has(name)?'../fixtures/retired-two-pc/workflows/'+name:'../../.github/workflows/'+name,import.meta.url);
