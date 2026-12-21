// Only the existing owner-authenticated inventory completion may wake the publisher.
export function isInventoryCompletion(event){
 const w=event?.workflow_run;
 return event?.action==='completed'&&event?.repository?.id===1442936296&&event.repository.owner?.id===327938088&&
 w?.repository?.id===1442936296&&w.actor?.id===327938088&&w.triggering_actor?.id===327938088&&
 w.path==='.github/workflows/pc-process-inventory-readonly.yml'&&w.event==='issues'&&w.run_attempt===1&&
 w.status==='completed'&&w.conclusion==='success'&&Number.isSafeInteger(w.id)&&w.id>0;
}

export function isCompatibilityCompletion(event){
 const w=event?.workflow_run;
 return event?.action==='completed'&&event?.repository?.id===1442936296&&event.repository.owner?.id===327938088&&w?.repository?.id===1442936296&&w.actor?.id===327938088&&w.triggering_actor?.id===327938088&&w.path==='.github/workflows/pc-independent-cas-refresh-preflight.yml'&&w.display_title==='pc-independent-cas-refresh-preimage'&&w.event==='issues'&&w.run_attempt===1&&w.status==='completed'&&w.conclusion==='success'&&Number.isSafeInteger(w.id)&&w.id>0;
}
