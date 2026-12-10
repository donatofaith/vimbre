import {useState,type FormEvent} from 'react'
import {supabase} from '../../lib/supabase'
import {extractWordNote} from './record-word-import'

export type RecordNote={
 id:string
 record_id:string|null
 author_id:string
 body:string
 source_kind:string
 is_private:boolean
 created_at:string
}
type Person={id:string;full_name:string}
export function RecordNotes({
 recordId,companyId,authorId,notes,people,onSaved
}:{
 recordId:string
 companyId:string
 authorId:string
 notes:RecordNote[]
 people:Person[]
 onSaved:()=>void
}){
 const [open,setOpen]=useState(false),[title,setTitle]=useState(''),[body,setBody]=useState('')
 const [privateNote,setPrivate]=useState(false),[busy,setBusy]=useState(false)
 const [query,setQuery]=useState(''),[visibility,setVisibility]=useState<'all'|'shared'|'private'>('all')
 const [error,setError]=useState(''),[notice,setNotice]=useState('')
 const [importName,setImportName]=useState('')
 const filtered=notes.filter(note=>
  note.source_kind==='manual' && (recordId==='unfiled'?!note.record_id:note.record_id===recordId)
  &&(visibility==='all'||(visibility==='private'?note.is_private:!note.is_private))
  &&note.body.toLowerCase().includes(query.toLowerCase())
 )
 async function importWord(file:File|undefined){
  if(!file)return
  setError('');setNotice('')
  try {
   if(!/\.docx$/i.test(file.name))throw Error('Choose a .docx Word document. Older .doc files are not supported.')
   const content=extractWordNote(new Uint8Array(await file.arrayBuffer()))
   const documentTitle=file.name.replace(/\.docx$/i,'').slice(0,160)
   if(content.length+documentTitle.length+2>10000)throw Error('This document is too long for a note. Shorten it and import again.')
   setTitle(documentTitle)
   setBody(content)
   setImportName(file.name)
   setOpen(true)
   setNotice('Word text is ready. Review it before saving; the file is not uploaded.')
  }catch(e){setError(e instanceof Error?e.message:'Could not read the Word document.')}
 }
 async function save(e:FormEvent){
  e.preventDefault()
  const cleanTitle=title.trim(),cleanBody=body.trim()
  if(!cleanTitle||!cleanBody||cleanTitle.length>160||cleanTitle.length+cleanBody.length+2>10000){setError('Add a title and note text (10,000 characters maximum).');return}
  setBusy(true);setError('')
  const raw=supabase as unknown as {from:(table:string)=>any}
  try{
   const {error:saveError}=await raw.from('record_context_items').insert({
    company_id:companyId,record_id:recordId==='unfiled'?null:recordId,
    author_id:authorId,source_kind:'manual',body:cleanTitle+'\n\n'+cleanBody,is_private:privateNote
   })
   if(saveError)throw Error('Could not save the note. Check your Record access and try again.')
   setTitle('');setBody('');setPrivate(false);setOpen(false);setImportName('')
   setNotice('Note saved.');onSaved()
  }catch(e){setError(e instanceof Error?e.message:'Could not save the note.')}
  finally{setBusy(false)}
 }
 return <section className="wr-notes" aria-label="Record notes">
  <div className="wr-notes-heading">
   <h2>Notes <small>{filtered.length}</small></h2>
   <div className="wr-compact-actions">
    <label className="wr-icon-button wr-import-button" title="Import Word document" aria-label="Import Word document">
     <span aria-hidden="true">⇧</span>
     <input aria-label="Import Word document" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';void importWord(f)}}/>
    </label>
    <button type="button" className="wr-icon-button wr-new-record" aria-label="Add note" title="Add note" onClick={()=>setOpen(v=>!v)}>+</button>
   </div>
  </div>
  <div className="wr-note-filters">
   <input aria-label="Search notes" placeholder="Search notes" type="search" value={query} onChange={e=>setQuery(e.target.value)} />
   <select aria-label="Filter note visibility" value={visibility} onChange={e=>setVisibility(e.target.value as 'all'|'shared'|'private')}>
    <option value="all">All visible</option><option value="shared">Shared</option><option value="private">Private</option>
   </select>
  </div>
  {notice&&<p role="status" className="wr-note-notice">{notice}</p>}
  {error&&<p role="alert" className="field-error">{error}</p>}
  {open&&<form className="wr-note-form" onSubmit={e=>void save(e)}>
   <h3>{importName?'Review imported note':'New note'}</h3>
   <label>Title<input autoFocus required maxLength={160} value={title} onChange={e=>setTitle(e.target.value)} /></label>
   <label>Note<textarea required maxLength={10000} rows={6} value={body} onChange={e=>setBody(e.target.value)} /></label>
   <label className="wr-private"><input type="checkbox" checked={privateNote} onChange={e=>setPrivate(e.target.checked)}/>Private to me and HR</label>
   <div className="wr-note-actions"><button type="button" disabled={busy} onClick={()=>setOpen(false)}>Cancel</button><button type="submit" disabled={busy}>{busy?'Saving…':'Save note'}</button></div>
  </form>}
  <div className="wr-note-list">
   {filtered.map(note=>{
    const [heading,...rest]=note.body.split(/\n\n/)
    const content=rest.join('\n\n')
    return <article className="wr-note-item" key={note.id}>
     <h3>{content?heading:'Note'}</h3>
     <p>{content||note.body}</p>
     <small>{note.created_at.slice(0,10)} · {people.find(p=>p.id===note.author_id)?.full_name??'Team member'}{note.is_private?' · Private':''}</small>
    </article>
   })}
   {!filtered.length&&<p>{notes.some(note=>note.source_kind==='manual'&&(recordId==='unfiled'?!note.record_id:note.record_id===recordId))?'No notes match these filters.':'No notes yet. Add a note or import a Word document.'}</p>}
  </div>
 </section>
}
