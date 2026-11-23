/** The address is issued only by the authenticated options RPC after server verification. */
export function forwardingAvailable(enabled:boolean,address:string|null){
 return enabled&&typeof address==='string'&&address.length>0
}
