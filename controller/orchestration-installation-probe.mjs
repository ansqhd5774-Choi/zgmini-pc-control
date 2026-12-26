// Pure, non-executing Controller installation acceptance descriptor.
// No task, network, database or publication operation is introduced.
export function orchestrationInstallationProbe(){
  return Object.freeze({schema:'ZGMINI_ORCHESTRATION_PROBE_V1',businessIssue:8656,operationalWrites:0});
}
