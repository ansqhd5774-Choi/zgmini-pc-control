/**
 * Immutable operation-to-executor routing registry.
 * This module has no runtime, filesystem, GitHub, or process dependencies.
 */
const routes=Object.freeze({
 'operating-policy-cas-readonly':'CAS',
 'controller-b-policy-readonly':'CONTROLLER_B',
 'writer-install-preimage-readonly':'WRITER_INSTALL',
 'writer-bundle-refresh-preimage-readonly':'WRITER_REFRESH'
});
export function independentCasObservationRoute(operation){
 return Object.prototype.hasOwnProperty.call(routes,operation)?routes[operation]:null;
}
export function independentCasOperationRoutes(){
 return Object.freeze({...routes});
}
