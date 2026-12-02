import {useId,useState,type ReactNode} from 'react'
function read(key:string,fallback=false){try{const value=sessionStorage.getItem(key);return value===null?fallback:value==='closed'}catch{return fallback}}
export function DailySection({owner,day,name,title,actions,children,defaultClosed=false}:{owner:string;day:string;name:string;title:string;actions?:ReactNode;children:ReactNode;defaultClosed?:boolean}){
 const content=useId(),key=`vimbre:daily-panel:${owner}:${day}:${name}`
 const [choice,setChoice]=useState(()=>({key,closed:read(key,defaultClosed)}))
 const closed=choice.key===key?choice.closed:read(key,defaultClosed)
 function toggle(){setChoice({key,closed:!closed});try{sessionStorage.setItem(key,closed?'open':'closed')}catch{/* The panel still works without storage. */}}
 return <div className="daily-section"><div className="daily-heading"><h2>{title}</h2><button type="button"className="daily-panel-toggle"aria-label={`${closed?'Show':'Hide'} ${title.toLowerCase()}`}aria-expanded={!closed}aria-controls={content}onClick={toggle}><span>{closed?'Show':'Hide'}</span><svg viewBox="0 0 20 20"width="18"height="18"fill="none"stroke="currentColor"strokeWidth="1.8"aria-hidden="true"><path d={closed?'m5 7 5 5 5-5':'m5 12 5-5 5 5'}/></svg></button></div><div id={content}hidden={closed}>{actions&&<div className="daily-section-actions">{actions}</div>}{children}</div></div>
}
