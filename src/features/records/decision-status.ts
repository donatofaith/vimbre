export type DecisionStatusRow={status:string;revisit_on:string|null}
export const decisionStatusChoices=[
 {value:'proposed',label:'Proposed'},
 {value:'agreed',label:'Agreed'},
 {value:'reversed',label:'Reversed'},
 {value:'revisit',label:'Revisit'}
] as const
export function decisionStatusLabel(row:DecisionStatusRow,today=new Date().toISOString().slice(0,10)):string{
 if(row.status==='revisit'||(['agreed','live'].includes(row.status)&&row.revisit_on&&row.revisit_on<=today))return 'Revisit'
 return ({live:'Agreed',agreed:'Agreed',proposed:'Proposed',reversed:'Reversed',replaced:'Replaced'} as Record<string,string>)[row.status]??row.status
}
export function matchesDecisionStatus(row:DecisionStatusRow,filter:string,today=new Date().toISOString().slice(0,10)):boolean{
 if(filter==='all')return true
 if(filter==='agreed')return ['agreed','live'].includes(row.status)&&decisionStatusLabel(row,today)==='Agreed'
 if(filter==='revisit')return decisionStatusLabel(row,today)==='Revisit'
 return row.status===filter
}
