// #8072 Pure read-only Watchdog health contract.
export function activationReady(status,pid,underLease,isAlive=pid=>{try{process.kill(pid,0);return true;}catch(e){return e.code==='ESRCH'?false:null;}},now=Date.now()){
 return [pid,status?.standbyPid,status?.secondStandbyPid].every(n=>Number.isSafeInteger(n)&&n>0)&&status?.pid===pid&&status.state===(underLease?'PAUSED':'HEALTHY')&&
  status.standbyReadyCount===2&&status.standbyRole==='READY'&&status.secondStandbyRole==='READY'&&
  status.standbyPid!==status.secondStandbyPid&&status.standbyPid!==pid&&status.secondStandbyPid!==pid&&
  isAlive(pid)===true&&isAlive(status.standbyPid)===true&&isAlive(status.secondStandbyPid)===true&&
  Number.isFinite(Date.parse(status.at))&&now>=Date.parse(status.at)&&now-Date.parse(status.at)<30000;
}
