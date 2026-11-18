import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { chatTime } from './chat-types'

type Hit={id:string;seq:number;preview:string;sender_name:string;created_at:string;edited_at:string|null}
type SearchResult={hits:Hit[];has_more:boolean}
export function ChatMessageSearch({conversation,onJump,onClose}:{conversation:string;onJump:(id:string)=>void;onClose:()=>void}){
 const [query,setQuery]=useState(''),[hits,setHits]=useState<Hit[]>([]),[more,setMore]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const version=useRef(0)
 useEffect(()=>{
   const current=++version.current;const q=query.trim()
   if(q.length<2){setHits([]);setMore(false);setBusy(false);setError('');return}
   setBusy(true);setError('')
   const timer=setTimeout(()=>{void (async()=>{
     try{const {data,error:failure}=await supabase.rpc('chat_message_search',{p_conversation:conversation,p_query:q,p_before:null});
       if(version.current!==current)return;
       if(failure||!data||!Array.isArray((data as SearchResult).hits))throw failure??Error('Search failed');
       const result=data as SearchResult;setHits(result.hits);setMore(Boolean(result.has_more));
     }catch{if(version.current===current){setError('Search failed. Please retry.');setHits([]);setMore(false)}}
     finally{if(version.current===current)setBusy(false)}
   })()},300)
   return()=>clearTimeout(timer)
 },[conversation,query])
 async function loadMore(){const last=hits.at(-1);if(!last||busy||!more)return;const current=version.current;setBusy(true);setError('')
   try{const {data,error:failure}=await supabase.rpc('chat_message_search',{p_conversation:conversation,p_query:query.trim(),p_before:last.seq});if(failure||!data||!Array.isArray((data as SearchResult).hits))throw failure??Error('Search failed');if(version.current!==current)return;const result=data as SearchResult;setHits(old=>[...old,...result.hits]);setMore(Boolean(result.has_more))}
   catch{if(version.current===current)setError('Could not load more results.')}finally{if(version.current===current)setBusy(false)}
 }
 return <section className='chat-message-search' aria-label='Search messages in this conversation'>
   <form role='search' onSubmit={event=>event.preventDefault()}><label htmlFor='chat-message-search-input'>Search messages<input id='chat-message-search-input' type='search' autoFocus value={query} onChange={event=>setQuery(event.target.value)} maxLength={100} placeholder='Find a message' /></label><button type='button' className='button button-secondary' onClick={onClose} aria-label='Close search'>×</button></form>
   <div className='chat-message-search-results' aria-live='polite'>
   {query.trim().length<2?<p>Type at least two characters to search this chat.</p>:<>
    {busy&&!hits.length&&<p role='status'>Searching…</p>}
    {error&&<p role='alert'>{error}</p>}
    {!busy&&!error&&!hits.length&&<p>No messages found.</p>}
    {!!hits.length&&<ul>{hits.map(hit=><li key={hit.id}><button type='button' className='chat-message-search-hit' onClick={()=>onJump(hit.id)}><strong>{hit.sender_name}</strong><time dateTime={hit.created_at}>{chatTime(hit.created_at)}</time><span>{hit.preview}{hit.edited_at?' · Edited':''}</span></button></li>)}</ul>}
    {more&&<button type='button' className='button button-secondary chat-message-search-more' disabled={busy} onClick={()=>void loadMore()}>{busy?'Loading…':'More matches'}</button>}
   </>}</div>
 </section>
}
