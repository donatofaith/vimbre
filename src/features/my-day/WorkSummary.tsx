import {useEffect,useRef,useState} from 'react'
import {Link} from 'react-router-dom'
import {Button} from '../../components/ui/Button'
import {runAI} from '../../lib/ai-gateway'
import type {EvidenceSource} from '../ai/workspace-evidence'
import {periodLabel} from './report-period'
import {trackContextGenerated} from '../../lib/analytics'
function printSummary(title:string,period:string,summary:string){
 const preview=window.open('','_blank')
 if(!preview)return false
 preview.opener=null
 const doc=preview.document
 doc.title=title+' - '+period
 doc.documentElement.lang='en'
 const style=doc.createElement('style')
 style.textContent='@page{margin:18mm}body{margin:0;color:#14263a;font:11pt/1.55 system-ui,sans-serif}header{border-bottom:1px solid #cbd5e1;margin-bottom:20px;padding-bottom:14px;break-inside:avoid}h1{font-size:24pt;margin:4px 0}p{margin:0}article{white-space:pre-wrap;overflow-wrap:anywhere}@media screen{body{max-width:760px;margin:32px auto;padding:0 20px}}'
 doc.head.append(style)
 const header=doc.createElement('header')
 const brand=doc.createElement('strong')
 brand.textContent='Vimbre'
 const heading=doc.createElement('h1')
 heading.textContent=title
 const date=doc.createElement('p')
 date.textContent=period
 header.append(brand,heading,date)
 const body=doc.createElement('article')
 body.textContent=summary
 doc.body.replaceChildren(header,body)
 preview.focus()
 preview.print()
 return true
}

export type SummaryDraft={notes:string;draft:string;sources:EvidenceSource[];truncated:boolean}
export function WorkSummary({start,end,initial,changed,title}:{start:string;end:string;title:string;initial?:SummaryDraft;changed:(value:SummaryDraft)=>void}){
 const [notes,setNotes]=useState(initial?.notes??''),[draft,setDraft]=useState(initial?.draft??''),[sources,setSources]=useState<EvidenceSource[]>(initial?.sources??[]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[truncated,setTruncated]=useState(initial?.truncated??false);const pending=useRef(false),mounted=useRef(true);useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
 useEffect(()=>{changed({notes,draft,sources,truncated})},[notes,draft,sources,truncated,changed]);
 async function generate(){if(pending.current)return;if(draft.trim()&&!window.confirm('Replace this summary with a new draft?'))return;pending.current=true;setBusy(true);setError('');setNotice('');try{const result=await runAI('weekly_summary',notes.trim()||'Summarise this period.',crypto.randomUUID(),undefined,undefined,undefined,{start,end});if(!result.ok)throw Error(result.message);if(!mounted.current)return;setDraft(result.text);setSources(result.sources??[]);setTruncated(result.truncated===true);trackContextGenerated('weekly_summary',result.request_id,'role')}catch(e){setError((e as Error).message)}finally{pending.current=false;setBusy(false)}}
 const period=periodLabel(start,end)
 const emailDraft='mailto:?subject='+encodeURIComponent(title+' · '+period)+'&body='+encodeURIComponent((period+'\n\n'+draft.trim()))
 return <section className="work-report"aria-label="Work summary"><div className="form-actions"><Button disabled={busy}onClick={()=>void generate()}>{busy?'Preparing summary…':'Use my records'}</Button></div><label className="field">Additional notes (optional)<textarea rows={3}maxLength={4000}value={notes}disabled={busy}onChange={e=>setNotes(e.target.value)}placeholder="Add an outcome or follow-up that is not in your records."/></label>{error&&<p role="alert"className="field-error">{error}</p>}<div className="report-result"><label className="field">Summary<textarea rows={draft?18:8}value={draft}onChange={e=>setDraft(e.target.value)}placeholder="Generate a summary from your records, or write here."/></label><div className="form-actions"><Button variant="secondary"disabled={!draft.trim()}onClick={()=>void navigator.clipboard.writeText(draft).then(()=>setNotice('Summary copied.')).catch(()=>setError('Select the summary text to copy it.'))}>Copy summary</Button><Button variant="secondary" disabled={busy||!draft.trim()} onClick={()=>{setError('');if(!printSummary(title,period,draft.trim()))setError('Allow pop-ups to open the PDF print preview.')}}>Export as PDF</Button><Button variant="secondary" disabled={busy||!draft.trim()} onClick={()=>{window.location.href=emailDraft}}>Share by email</Button></div>{notice&&<p role="status">{notice}</p>}</div>{truncated&&<p className="muted">This summary covers a selection of matching records. Use a weekly period for more detail.</p>}{sources.length>0&&<details><summary>Records used · {sources.length}</summary><ul className="report-source-list">{sources.map(s=><li key={s.ref}><Link to={s.path}>{s.title}</Link></li>)}</ul></details>}</section>
}
