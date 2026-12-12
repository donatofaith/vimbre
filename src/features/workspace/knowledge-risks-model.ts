import {weakDecisionReason} from '../records/decision-reason'
export type KnowledgeRisk={
 id:string
 title:string
 detail:string
 href:string
 category:'tasks'|'decisions'|'handovers'
 label:'Task'|'Decision'|'Handover'
 level:'high'|'medium'
}
export type RiskTask={id:string;title:string;owner_id:string|null;due_date:string|null;status:string}
export type RiskDecision={id:string;title:string;reason:string|null;revisit_on:string|null;status:string}
export type RiskHandover={id:string;title:string;starts_on:string|null;cover_id:string|null;status:string}

/** Only uses stored facts. The page must not invent progress, owners or dates. */
export function deriveKnowledgeRisks(
 tasks:readonly RiskTask[],
 decisions:readonly RiskDecision[],
 handovers:readonly RiskHandover[],
 today:string,
):KnowledgeRisk[]{
 const risks:KnowledgeRisk[]=[]
 for(const item of tasks){
  if(!item.owner_id)risks.push({id:'task-unowned-'+item.id,title:'Task has no owner',detail:item.title,href:'/app?task='+encodeURIComponent(item.id),category:'tasks',label:'Task',level:'high'})
  else if(item.due_date&&item.due_date<today&&item.status!=='done')risks.push({id:'task-overdue-'+item.id,title:'Open task is overdue',detail:item.title,href:'/app?task='+encodeURIComponent(item.id),category:'tasks',label:'Task',level:'medium'})
 }
 for(const item of decisions){
  if(weakDecisionReason(item.reason))risks.push({id:'decision-reason-'+item.id,title:'Decision reason needs detail',detail:item.title,href:'/app/decision-log',category:'decisions',label:'Decision',level:'medium'})
  else if(item.revisit_on&&item.revisit_on<=today&&['live','agreed','revisit'].includes(item.status))risks.push({id:'decision-revisit-'+item.id,title:'Decision is due for review',detail:item.title,href:'/app/decision-log',category:'decisions',label:'Decision',level:'medium'})
 }
 for(const item of handovers){
  if(!['draft','pending'].includes(item.status))continue
  if(item.starts_on&&item.starts_on<=today)risks.push({id:'handover-late-'+item.id,title:'Handover is not ready',detail:item.title,href:'/app/handovers/'+encodeURIComponent(item.id),category:'handovers',label:'Handover',level:'high'})
  else if(!item.cover_id)risks.push({id:'handover-cover-'+item.id,title:'Handover has no cover person',detail:item.title,href:'/app/handovers/'+encodeURIComponent(item.id),category:'handovers',label:'Handover',level:'medium'})
 }
 return risks.sort((a,b)=>a.level===b.level?a.title.localeCompare(b.title):a.level==='high'?-1:1)
}
