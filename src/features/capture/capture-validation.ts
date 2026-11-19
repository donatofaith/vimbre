import type {CaptureDraft} from './capture-types'
export type Issue={id:string;field:string;message:string}
export function draftIssues(items:CaptureDraft[]):Issue[]{
 const result:Issue[]=[]
 for(const item of items){
  const title=(item.payload.title??'').trim()||'Untitled draft'
  const add=(field:string,message:string)=>result.push({id:item.id,field,message:title+': '+message})
  if(!(item.payload.title??'').trim())add('title','Add a title.')
  if(item.kind==='decision'&&!(item.payload.reason??'').trim())add('reason','Fill in Why to explain the decision.')
  if(item.kind==='action'&&item.payload.due_time&&!item.payload.due_date)add('due_date','Add a due date for the specified time.')
  if(item.kind==='action'&&item.payload.due_time&&!/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(item.payload.due_time))add('due_time','Enter a valid due time, such as 14:30.')
  if(item.kind==='decision'&&item.payload.decided_on&&!/^\d{4}-\d{2}-\d{2}$/.test(item.payload.decided_on))add('decided_on','Enter a valid decision date.')
 }
 return result
}