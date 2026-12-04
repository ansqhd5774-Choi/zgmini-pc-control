// I/O-free, bounded natural-idle waiting policy for an approved Writer B.
// Live Windows probes, clock and sleeps are supplied by the adapter. This
// helper never modifies a Task, lock, source checkout, DB, or config.
export const MAX_CORE_IDLE_WAIT_MS=6*60000;
// A second wait occurs after isolated staging, inside the same 12-minute
// GitHub Actions job as preflight, rollback and final result reporting. Keep
// the late natural-idle window short so the bounded transaction can finish.
export const MAX_POST_PREPARE_IDLE_WAIT_MS=90000;
export const CORE_IDLE_POLL_MS=1500;
const stop=(code,idleObservation=null)=>{throw Object.assign(new Error(code),
 {code,...(idleObservation?{idleObservation}:{})});};
const need=(ok,code)=>{if(!ok)stop(code);};

// Zero window means one immediate locked recheck, not a timed wait.
function boundedBlocker(probe,lock){
 return typeof probe?.enabled==='boolean'&&
  [probe.state,probe.instances,probe.relatedProcesses,probe.unknownProcessLines]
   .every(n=>Number.isSafeInteger(n)&&n>=0)&&typeof lock==='boolean'?
  {enabled:probe.enabled,state:probe.state,instances:probe.instances,
   relatedProcesses:probe.relatedProcesses,unknownProcessLines:probe.unknownProcessLines,
   cycleLockPresent:lock}:null;
}
export function assertInstantCoreIdle(probe,lock,blockCode){
 const code=blockCode(probe,lock);
 if(!code)return;
 const active=code==='WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED';
 const lastBlocker=boundedBlocker(probe,lock);
 stop(code,{windowMs:0,samples:1,readySamples:0,activeSamples:active?1:0,
  otherSamples:active?0:1,maxReadyStreak:0,...(lastBlocker?{lastBlocker}:{})});
}

export async function awaitNaturalCoreIdle({
 sample,wait,clock,isReady,blockCode
},{windowMs=MAX_CORE_IDLE_WAIT_MS}={}){
 need([sample,wait,clock,isReady,blockCode].every(f=>typeof f==='function')&&
  Number.isInteger(windowMs)&&windowMs>=1&&
  windowMs<=MAX_CORE_IDLE_WAIT_MS,
  'WRITER_B_CORE_IDLE_WAIT_CONTRACT_STOP');
 const begin=clock();
 need(Number.isFinite(begin),'WRITER_B_CORE_IDLE_CLOCK_STOP');
 const deadline=begin+windowMs;
 let consecutive=0,samples=0,last=null;
 let readySamples=0,activeSamples=0,otherSamples=0,maxReadyStreak=0;
 let lastBlocker=null;
 // The independent sample cap prevents infinite polling if a test/host clock
 // fails to advance, without turning an active Core into a verified idle.
 const cap=Math.ceil(windowMs/CORE_IDLE_POLL_MS)+2;
 while(clock()<deadline&&samples<cap){
  last=await sample();
  samples++;
  // Bounded numeric-only diagnostic; never include command lines, PIDs or paths.
  lastBlocker=boundedBlocker(last?.probe,last?.lock);
  const ready=isReady(last?.probe,last?.lock);
  consecutive=ready?consecutive+1:0;
  if(ready){
   readySamples++;
   maxReadyStreak=Math.max(maxReadyStreak,consecutive);
  }else if(blockCode(last?.probe,last?.lock)===
    'WRITER_B_CORE_ACTIVE_WINDOW_DEFERRED')activeSamples++;
  else otherSamples++;
  if(consecutive>=2)return {status:'CORE_PREPAUSE_IDLE',samples};
  // Do not spend a full poll interval after the last usable sample or
  // beyond the remaining budget. The two READY samples are still mandatory.
  const remaining=deadline-clock();
  if(remaining<=0||samples>=cap)break;
  await wait(Math.min(CORE_IDLE_POLL_MS,remaining));
 }
 const code=blockCode(last?.probe,last?.lock);
 stop(typeof code==='string'&&/^WRITER_B_CORE_[A-Z0-9_]+$/.test(code)?
  code:'WRITER_B_CORE_WINDOW_UNVERIFIED_DEFERRED',
  {windowMs,samples,readySamples,activeSamples,otherSamples,maxReadyStreak,
   ...(lastBlocker?{lastBlocker}:{})});
}
