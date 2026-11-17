export type BlogInlinePart={kind:'text'|'bold'|'italic'|'underline'|'link';text:string;href?:string}
export function blogInline(value:unknown):BlogInlinePart[]
