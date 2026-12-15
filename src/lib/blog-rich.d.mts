export interface BlogRichNode {type:string;text?:string;href?:string;size?:number;children?:BlogRichNode[]}
export interface BlogRichDocument {blocks:BlogRichNode[]}
export const RICH_PREFIX:string
export const blogRichTags:Set<string>
export function blogRichDocument(input:unknown):BlogRichDocument|null
export function blogRichLink(value:unknown):string|null
export function blogRichEscape(value:unknown):string
export function blogRichHtml(value:unknown):string|null
