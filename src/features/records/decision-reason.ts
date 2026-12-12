/** Short, vague reasons cannot explain a decision to the next person. */
export function weakDecisionReason(value:string|null|undefined):boolean{
 const reason=(value??'').trim()
 return reason.length<28 || /^(?:to improve\b|for improvement\b|better results\b|because it is good\b)/i.test(reason)
}
