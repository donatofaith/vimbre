import { useChatReactions, chatReactionChoices } from './useChatReactions'
import { useChatTyping } from './useChatTyping'
import { uploadValidated } from '../../lib/validated-upload'
import {ChatAttachment} from './ChatAttachment'
import {prepareChatFile,prepareChatFolder,chatFileAccept,fileSize,MAX_MESSAGE_BYTES} from './chat-files'
import {subscribeWorkspaceRefresh} from '../workspace/workspace-refresh'
import {MemberAvatar} from '../people/MemberAvatar'
import {AskVimbreAI} from './AskVimbreAI'
import { ChatMessageSearch } from './ChatMessageSearch'
import { chatLinkFromPart, extractChatLinks, splitChatLinkParts } from './chat-links'
import {useMessageSelection} from './useMessageSelection'
import {placeChatMessageMenu} from './chat-menu-position'
import { shouldFollowMessages } from './chat-scroll'
import { createPortal } from 'react-dom'
import {mentionAt,insertMention,bodyMentions,hasMention,mentionParts} from './chat-mentions'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { roleLabel } from '../team/team-utils'
import { supabase } from '../../lib/supabase'
import { useChat } from './chat-context'
import { chatTime, mergeMessages, recordPath, messageReceipt, canEditMessage } from './chat-types'
import type {
  ChatPerson,
  Conversation,
  ChatDetail,
  Message,
} from './chat-types'


/** Portal contextual actions outside the scroll-clipped message list. */
function ChatFloatingMessageMenu({anchor,id,onDismiss,children}:{
 anchor:HTMLElement;id:string;onDismiss:()=>void;children:ReactNode
}){
 const popupRef=useRef<HTMLDivElement>(null)
 const dismissRef=useRef(onDismiss)
 const [position,setPosition]=useState<ReturnType<typeof placeChatMessageMenu>|null>(null)
 dismissRef.current=onDismiss
 useLayoutEffect(()=>{
  const update=()=>{
   const menu=popupRef.current
   if(!menu)return
   if(!anchor.isConnected){dismissRef.current();return}
   const rect=anchor.getBoundingClientRect(),thread=anchor.closest('.chat-messages')?.getBoundingClientRect()
   if(thread&&(rect.bottom<thread.top||rect.top>thread.bottom)){dismissRef.current();return}
   const vp=window.visualViewport
   setPosition(placeChatMessageMenu(rect,{width:menu.offsetWidth,height:menu.scrollHeight},{
    width:vp?.width??window.innerWidth,height:vp?.height??window.innerHeight,
    left:vp?.offsetLeft??0,top:vp?.offsetTop??0,
   }))
  }
  const outside=(e:PointerEvent)=>{
   const target=e.target
   if(target instanceof Node&&!popupRef.current?.contains(target)&&!anchor.contains(target))dismissRef.current()
  }
  const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();dismissRef.current();anchor.focus()}}
  update()
  document.addEventListener('pointerdown',outside)
  document.addEventListener('keydown',escape)
  window.addEventListener('resize',update)
  window.addEventListener('scroll',update,true)
  window.visualViewport?.addEventListener('resize',update)
  window.visualViewport?.addEventListener('scroll',update)
  return()=>{
   document.removeEventListener('pointerdown',outside)
   document.removeEventListener('keydown',escape)
   window.removeEventListener('resize',update)
   window.removeEventListener('scroll',update,true)
   window.visualViewport?.removeEventListener('resize',update)
   window.visualViewport?.removeEventListener('scroll',update)
  }
 },[anchor])
 const theme=getComputedStyle(anchor)
 const palette={
  '--chat-popup-surface':theme.getPropertyValue('--surface').trim()||'#fff',
  '--chat-popup-text':theme.getPropertyValue('--text').trim()||'#0b1424',
  '--chat-popup-border':theme.getPropertyValue('--border').trim()||'#dde5ee',
  '--chat-popup-accent':theme.getPropertyValue('--blue').trim()||'#2563eb',
  '--chat-popup-accent-soft':theme.getPropertyValue('--blue-soft').trim()||'#edf4ff',
 } as CSSProperties
 return createPortal(<div ref={popupRef} id={id} className="chat-floating-message-menu"
  role="group" aria-label="Message actions"
  style={{...palette,top:position?.top??0,left:position?.left??0,
   maxHeight:position?.maxHeight??'calc(100dvh - 16px)',
   visibility:position?'visible':'hidden'}}
 >{children}</div>,document.body)
}

export function ChatPage() {
  useMessageSelection()
  const { profile, company } = useAuth()
  const { revision, refresh } = useChat()
  const [params, setParams] = useSearchParams()
  const selected = params.get('conversation') ?? ''
  const asking=params.get('ask')==='vimbre'; const anchor = params.get('message')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [listError, setListError] = useState('')
  const [listLoading, setListLoading] = useState(true)
  const [listRetry, setListRetry] = useState(0)
  const ensuredTeam=useRef('')
  useEffect(()=>{const refresh=()=>{if(!document.hidden)setListRetry(n=>n+1)};const unsubscribe=subscribeWorkspaceRefresh(refresh);return unsubscribe},[])
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [detailReload, setDetailReload] = useState(0)
  useEffect(() => {
    let alive = true
    void (async () => {
      if(ensuredTeam.current!==profile?.id){const team=await supabase.rpc('chat_team');if(team.error)return {data:null,error:team.error};ensuredTeam.current=profile?.id??''}
      return supabase.rpc('chat_list', { p_page: page })
    })().then(({ data, error }) => {
      if (!alive) return
      setListLoading(false)
      if (error || !Array.isArray(data)) {
        setListError('Your conversations could not be loaded.')
        return
      }
      setListError('')
      const rows = data as unknown as Conversation[]
      setConversations(rows)
      setHasMore(rows.length === 50)
    })
    return () => {
      alive = false
    }
  }, [profile?.id, page, revision, listRetry])
  function open(id: string) {
    setParams({ conversation: id })
    setCreating(false)
  }
  return (
    <section className="chat-page">
      <h1 className="sr-only" tabIndex={-1}>Messages</h1>
      <div className="chat-workspace" data-conversation={Boolean(selected)||asking}>
        <aside className="chat-list" aria-label="Conversations"><div className="chat-list-toolbar"><h2>Conversations</h2>{<button className="button button-secondary chat-new" aria-label="New chat" title="New chat" onClick={()=>setCreating(true)}><span aria-hidden="true">+</span></button>}</div>
          <button className="chat-ask-entry"onClick={()=>{setParams({ask:'vimbre'});setCreating(false)}}aria-current={asking?'page':undefined}><svg viewBox="0 0 24 24"fill="none"stroke="currentColor"strokeWidth="1.7"aria-hidden="true"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/></svg>Ask Vimbre AI</button>
          <label className="chat-search">
            Find a conversation
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats"
              type="search"
            />
          </label>
          {listError && (
            <p role="alert" className="field-error">
              {listError}{' '}
              <button onClick={() => setListRetry((n) => n + 1)}>Retry</button>
            </p>
          )}
          {!listError && listLoading && conversations.length === 0 && (
            <p role="status">Loading conversations…</p>
          )}
          {!listLoading && !listError && conversations.length === 0 && (
            <p className="chat-empty-note">No conversations yet.</p>
          )}
          <ul>
            {conversations
              .filter((c) =>
                c.title
                  .toLocaleLowerCase()
                  .includes(search.toLocaleLowerCase()),
              )
              .map((c) => (
                <li key={c.id}>
                  <button
                    className="chat-conversation"
                    aria-current={selected === c.id ? 'page' : undefined}
                    onClick={() => open(c.id)}
                  >
                    {c.kind==='direct'&&c.person?<MemberAvatar member={c.person}size={40}/>:<span className="chat-avatar"aria-hidden="true">#</span>}
                    <span className="chat-conversation-copy">
                      <strong>{c.title}</strong>
                      <span>{c.preview || 'No messages yet'}</span>
                    </span>
                    {c.unread > 0 && (
                      <span
                        className="chat-count"
                        aria-label={`${c.unread} unread`}
                      >
                        {c.unread > 99 ? '99+' : c.unread}
                      </span>
                    )}
                  </button>
                </li>
              ))}
          </ul>
          {search &&
            conversations.length > 0 &&
            !conversations.some((c) =>
              c.title.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
            ) && <p>No matching conversations.</p>}
          {page > 0 && (
            <button
              className="button button-secondary"
              onClick={() => setPage((p) => p - 1)}
            >
              Previous conversations
            </button>
          )}
          {hasMore && (
            <button
              className="button button-secondary"
              disabled={listLoading}
              onClick={() => setPage((p) => p + 1)}
            >
              More conversations
            </button>
          )}
        </aside>
        {asking?<AskVimbreAI back={()=>setParams({})}/>:selected ? (
          <ConversationPanel
            key={`${selected}:${profile?.id}`}
            id={selected}
            anchor={anchor}
            revision={revision + detailReload+listRetry}
            onBack={() => setParams({})}
            onLatest={() => setParams({ conversation: selected })}
            onJump={(message) => {
              setParams({ conversation: selected, message })
              setDetailReload((n) => n + 1)
            }}
            onSent={() => {
              setParams({ conversation: selected })
              setPage(0)
              refresh()
            }}
          />
        ) : (
          <div className="chat-welcome">
            <span className="chat-welcome-mark" aria-hidden="true">
              ↗
            </span>
            <h2>Select a conversation</h2>
            <p>Choose a conversation or start a new chat.</p>
            <button
              className="button button-primary"
              onClick={() => setCreating(true)}
            >
              Start a chat
            </button>
          </div>
        )}
      </div>
      {creating && (
        <NewChat
          companyCreator={company?.created_by ?? undefined}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            open(id)
            setPage(0)
            refresh()
          }}
        />
      )}
    </section>
  )
}
export function NewChat({
  companyCreator,
  onClose,
  onCreated,
}: {
  companyCreator?: string
  onClose: () => void
  onCreated: (id: string) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [kind, setKind] = useState<'direct' | 'group'>('direct')
  const [groupName,setGroupName]=useState(''),[everyone,setEveryone]=useState(true)
    const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [people, setPeople] = useState<ChatPerson[]>([])
  const [selected, setSelected] = useState<ChatPerson[]>([])
  const [more, setMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [peopleError, setPeopleError] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const node=dialog.current
    if(node&&!node.open)node.showModal()
  }, [])
  useEffect(() => {
    if (kind==='group'&&everyone) return
    let alive = true
    const timer = setTimeout(() => {
      void supabase
        .rpc('chat_people', { p_search: search, p_page: page })
        .then(({ data, error }) => {
          if (!alive) return
          setLoading(false)
          setPeopleError(Boolean(error) || !Array.isArray(data))
          if (!error && Array.isArray(data)) {
            const rows = data as unknown as ChatPerson[]
            setPeople((old) => (page === 0 ? rows : [...old, ...rows]))
            setMore(rows.length === 50)
          }
        })
    }, 200)
    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [search, page, retry, kind,everyone])
  async function create(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const { data, error } = kind === 'group'
        ? await supabase.rpc('chat_group_create',{p_title:groupName,p_members:everyone?null:selected.map(p=>p.id)})
        : await supabase.rpc('chat_create', {
            p_kind: 'direct',
            p_title: '',
            p_members: selected.map((p) => p.id),
          })
      if (error || !data) throw error
      onCreated(data)
    } catch(reason) {
      setError(
        kind === 'group'
          ? ((reason as {message?:string})?.message?.startsWith('Choose up to')?'Choose up to 49 teammates for this chat.':'The team chat could not be created. Check the name and teammates.')
          : 'The chat could not be created. Choose a teammate and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  return createPortal(
    <dialog
      ref={dialog}
      className="vw-dialog chat-new-dialog"
      aria-labelledby="chat-new-title"
      onCancel={(e) => {
        if (busy) e.preventDefault()
      }}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          void create(e)
        }}
      >
        <div className="chat-dialog-heading">
          <h2 id="chat-new-title">New chat</h2>
          <button
            type="button"
            disabled={busy}
            className="button button-secondary"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
        </div>
        <label className="chat-label">
          Conversation type
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as 'direct' | 'group')
              setSelected([])
            }}
          >
            <option value="direct">Direct message</option>
            <option value="group">Team chat</option>
          </select>
        </label>
        {kind==='group'&&<><label className="chat-label">Chat name<input value={groupName}maxLength={80}required onChange={e=>setGroupName(e.target.value)}placeholder="e.g. Product launch"/></label><label className="chat-group-everyone"><input type="checkbox"checked={everyone}onChange={e=>{setEveryone(e.target.checked);setSelected([])}}/>All current teammates</label></>}
        {(kind === 'direct'||!everyone) && (
          <>
            <label className="chat-label">
              Find teammates
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(0)
                }}
                placeholder="Search by name"
                maxLength={100}
              />
            </label>
            <p>
              {selected.length} selected
    
            </p>
            <div className="chat-selected">
              {selected.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() =>
                    setSelected((old) => old.filter((s) => s.id !== p.id))
                  }
                  aria-label={`Remove ${p.full_name}`}
                >
                  {p.full_name} ×
                </button>
              ))}
            </div>
            {loading && <p role="status">Loading teammates…</p>}
            {peopleError && (
              <p className="field-error" role="alert">
                Teammates could not be loaded.{' '}
                <button type="button" onClick={() => setRetry((n) => n + 1)}>
                  Retry
                </button>
              </p>
            )}
            {!loading && !peopleError && people.length === 0 && (
              <p>
                {search
                  ? 'No teammates match your search.'
                  : 'No other active teammates yet.'}
              </p>
            )}
            <fieldset className="chat-people" disabled={busy}>
              <legend>Choose teammates</legend>
              {people.map((p) => (
                <label key={p.id}>
                  <input
                    type={kind==='direct'?'radio':'checkbox'}
                    name="chat-member"
                    checked={selected.some((s) => s.id === p.id)}
                    onChange={()=>setSelected(old=>kind==='direct'?[p]:old.some(s=>s.id===p.id)?old.filter(s=>s.id!==p.id):[...old,p])}
                  />
                  <MemberAvatar member={p.person??p}size={32}/><span>{p.full_name}{(p.person?.job_title||p.job_title)&&<small>{p.person?.job_title||p.job_title}</small>}</span>
                  <small>
                    {roleLabel(p.role ?? 'employee', p.id === companyCreator)}
                  </small>
                </label>
              ))}
            </fieldset>
            {more && (
              <button
                type="button"
                className="button button-secondary"
                disabled={loading}
                onClick={() => setPage((p) => p + 1)}
              >
                More teammates
              </button>
            )}
          </>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="button button-primary"
          disabled={busy||(kind==='direct'?selected.length!==1:!groupName.trim()||!everyone&&!selected.length)}
        >
          {busy ? 'Opening…' : kind === 'group' ? 'Create team chat' : 'Create chat'}
        </button>
      </form>
    </dialog>, document.body
  )
}
function ConversationPanel({
  id,
  anchor,
  revision,
  onBack,
  onLatest,
  onJump,
  onSent,
}: {
  id: string
  anchor: string | null
  revision: number
  onBack: () => void
  onLatest: () => void
  onJump: (message: string) => void
  onSent: () => void
}) {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const { typing, announceTyping } = useChatTyping(id, profile?.id)
  const { refresh } = useChat()
  const [result, setResult] = useState<ChatDetail | null>(null)
  const { reactions, reactTo, reactionError, reacting } = useChatReactions(id, result?.messages.map(message => message.id) ?? [])
  const [reactionPicker, setReactionPicker] = useState<string | null>(null)
  const [extracting,setExtracting]=useState(false)
  const [extractError,setExtractError]=useState('')
  async function extractChat(message?:string){
    if(extracting)return
    setExtracting(true);setExtractError('');setActiveMessage(null);setReactionPicker(null)
    const requestId=crypto.randomUUID()
    try{
      const {data,error}=await supabase.rpc('chat_capture_create',{p_conversation:id,p_message:message??null,p_capture:requestId})
      if(error||!data||typeof data!=='object'||!('capture_id' in data)||typeof data.capture_id!=='string')throw error??Error('Cannot prepare chat')
      navigate(`/app/capture?capture=${data.capture_id}&chat_draft=1`)
    }catch(e){
      const code=(e as {code?:string})?.code
      setExtractError(code==='42501'?'You no longer have access to this conversation.':'Could not prepare this chat for review. Please retry.')
    }finally{setExtracting(false)}
  }
  const touchGesture = useRef<{ x: number; y: number; axis?: 'x' | 'y' } | null>(null)
  const [activeMessage, setActiveMessage] = useState<string | null>(null)
  const [menuMessage,setMenuMessage]=useState<string|null>(null)
  const [menuAnchor,setMenuAnchor]=useState<HTMLElement|null>(null)
  const [pinnedMessages,setPinnedMessages]=useState<{message_id:string;preview:string;pinned_at:string;sender_name:string}[]>([])
  const [pinBusy,setPinBusy]=useState(false)
  const [actionError,setActionError]=useState('')
  const [actionNotice,setActionNotice]=useState('')
  const [forwardMessage,setForwardMessage]=useState<Message|null>(null)
  const [forwardTargets,setForwardTargets]=useState<Conversation[]>([])
  const [forwardPage,setForwardPage]=useState(0)
  const [forwardFilter,setForwardFilter]=useState('')
  const [forwardBusy,setForwardBusy]=useState(false)
  const [forwardError,setForwardError]=useState('')
  const [forwardHasMore,setForwardHasMore]=useState(false)
  const [forwardLoading,setForwardLoading]=useState(false)
  const [copyBusy,setCopyBusy]=useState(false)
  useEffect(()=>{let live=true;void (async()=>{try{
    const {data,error}=await supabase.rpc('chat_pin_action',{p_conversation:id,p_message:null,p_operation:'list'});
    if(live&&!error&&Array.isArray(data))setPinnedMessages(data as typeof pinnedMessages)
  }catch{if(live)setActionError('Pinned messages could not be loaded.')}})();return()=>{live=false}},[id])
  useEffect(()=>{if(!forwardMessage)return;let live=true;setForwardLoading(true);
    void (async()=>{try{
      const {data,error}=await supabase.rpc('chat_list',{p_page:forwardPage});
      if(!live)return;
      if(error||!Array.isArray(data))throw error??Error('Unable to load conversations');
      const list=data as unknown as Conversation[];
      setForwardTargets(list.filter(x=>x.id!==id));setForwardHasMore(list.length===50)
    }catch{if(live)setForwardError('Unable to load conversations.')}finally{if(live)setForwardLoading(false)}})();
    return()=>{live=false}
  },[forwardMessage?.id,forwardPage,id])
  function openForward(message:Message){setMenuMessage(null);setForwardMessage(message);setForwardError('');setForwardPage(0);setForwardFilter('')}
  async function forwardTo(conversation:string){if(!forwardMessage||forwardBusy)return;setForwardBusy(true);setForwardError('');try{const {error}=await supabase.rpc('chat_forward_message',{p_conversation:id,p_message:forwardMessage.id,p_target:conversation,p_new_id:crypto.randomUUID()});if(error)throw error;setForwardMessage(null);setActionNotice('Message forwarded.');refresh()}catch{setForwardError('Could not forward this message. Check access to the destination chat.')}finally{setForwardBusy(false)}}
  async function copyMessageLink(message:Message){const urls=extractChatLinks(message.body);if(copyBusy||!urls.length)return;setCopyBusy(true);setActionError('');try{await navigator.clipboard.writeText(urls[0]);setMenuMessage(null);setActionNotice(urls.length>1?'First link copied.':'Link copied.')}catch{setActionError('Could not copy the link. Please try again.')}finally{setCopyBusy(false)}}
  async function togglePin(message:Message){if(pinBusy)return;setPinBusy(true);setActionError('');const pinned=pinnedMessages.some(x=>x.message_id===message.id);try{const {error}=await supabase.rpc('chat_pin_action',{p_conversation:id,p_message:message.id,p_operation:pinned?'unpin':'pin'});if(error)throw error;const items=await supabase.rpc('chat_pin_action',{p_conversation:id,p_message:null,p_operation:'list'});if(items.error||!Array.isArray(items.data))throw items.error??Error('Pins unavailable');setPinnedMessages(items.data as typeof pinnedMessages);setMenuMessage(null);setActionNotice(pinned?'Message unpinned.':'Message pinned for everyone.')}catch{setActionError('Could not update pinned messages.')}finally{setPinBusy(false)}}
  function jumpToMessage(message:string){const target=document.getElementById('message-'+message);if(target&&scroll.current){setHighlight(message);target.scrollIntoView({behavior:'smooth',block:'center'})}else{jumped.current=null;onJump(message)}}
  const [searchOpen,setSearchOpen]=useState(false)
  const [editing,setEditing]=useState<Message|null>(null)
  const [editText,setEditText]=useState("")
  const [editBusy,setEditBusy]=useState(false)
  const [editError,setEditError]=useState("")
  const [now,setNow]=useState(Date.now())
  const longPress=useRef<ReturnType<typeof setTimeout>|null>(null)
  const ignoreTap=useRef(false)
  function stopPress(){if(longPress.current!==null){clearTimeout(longPress.current);longPress.current=null}}
  useEffect(()=>{const t=setInterval(()=>{setNow(Date.now());if(!document.hidden)setRetry(n=>n+1)},20000);return()=>{clearInterval(t);stopPress()}},[id])
  function startEdit(m:Message){setMenuMessage(null);setEditing(m);setEditText(m.body);setEditError("");setActiveMessage(null);setReactionPicker(null)}
  async function saveEdit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!editing||!result||editBusy)return;const body=editText.trim();if(!body||body.length>4000){setEditError("Enter 1 to 4,000 characters.");return}setEditBusy(true);setEditError("");try{const mentions=bodyMentions(body,result.members,profile?.id);const {data,error}=await supabase.rpc("chat_edit",{p_conversation:id,p_message:editing.id,p_body:body,p_expected_body:editing.body,p_mentions:mentions});if(error||!data)throw error??Error("Save failed");const changed=data as {body:string;edited_at:string|null;mentions:string[]};setResult(old=>old?{...old,messages:old.messages.map(m=>m.id===editing.id?{...m,body:changed.body,edited_at:changed.edited_at,mentions:changed.mentions,mention_names:old.members.filter(p=>changed.mentions.includes(p.id)).map(p=>({id:p.id,name:p.full_name}))}:m.reply?.id===editing.id?{...m,reply:{...m.reply,body:changed.body.slice(0,160)}}:m)}:old);setEditing(null)}catch(e){const message=(e as {message?:string})?.message??"";setEditError(message.includes("30 minutes")?"Editing is no longer available for this message.":message.includes("changed elsewhere")?"Message changed on another device. Reopen and retry.":"Could not edit message. Try again.")}finally{setEditBusy(false)}}
  function replyTo(message: Message) {
    setMenuMessage(null)
    setReactionPicker(null)
    setActiveMessage(null)
    setReply(message)
    document.getElementById('chat-message-input')?.focus()
  }

  const [unreadAfter, setUnreadAfter] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [readError, setReadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [more, setMore] = useState(false)
  const [reply, setReply] = useState<Message | null>(null)
  const [showMembers, setShowMembers] = useState(false)
  const [renaming,setRenaming]=useState(false),[chatName,setChatName]=useState(''),[renameBusy,setRenameBusy]=useState(false),[renameError,setRenameError]=useState('')
  const [awayFromLatest, setAwayFromLatest] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const lastRead = useRef(0)
  const readingThrough = useRef(0)
  const initial = useRef(true)
  const previousAnchor = useRef(anchor)
  const latestSeq = useRef(0)
  const viewing = useRef({ id, anchor })
  useEffect(() => {
    viewing.current = { id, anchor }
  }, [id, anchor])
  const [loadVersion, setLoadVersion] = useState(0)
  const [newerAvailable,setNewerAvailable]=useState(false),[loadingNewer,setLoadingNewer]=useState(false),[highlight,setHighlight]=useState<string|null>(anchor)
  const jumped=useRef<string|null>(null),paging=useRef(false)
  useEffect(() => {
    let alive = true
    if (previousAnchor.current !== anchor) {
      initial.current = true
      previousAnchor.current = anchor
    }
    void supabase
      .rpc('chat_detail', {
        p_conversation: id,
        p_before: null,
        p_anchor: anchor,
      })
      .then(({ data, error }) => {
        if (!alive) return
        if (
          error ||
          !data ||
          typeof data !== 'object' ||
          !('messages' in data) ||
          !Array.isArray(data.messages)
        ) {
          setError('This conversation could not be opened.')
          if (error && (/not available|forbidden|not authorized|permission denied/i.test(error.message) || error.code === '42501')) {
            // Access can be revoked while a conversation is open. Do not leave
            // its previous messages or composer visible after a denial.
            setResult(null)
          }
          // Preserve loaded messages only during a transient refresh failure.
          return
        }
        const detail = data as unknown as ChatDetail
        const readThrough = detail.members.find(member => member.id === profile?.id)?.last_read_seq
        if (typeof readThrough === 'number') setUnreadAfter(old => old ?? readThrough)
        const selection = window.getSelection()
        const selectingMessages = Boolean(selection && !selection.isCollapsed && scroll.current && (scroll.current.contains(selection.anchorNode) || scroll.current.contains(selection.focusNode)))
        const nearBottom =
          !scroll.current ||
          scroll.current.scrollHeight -
            scroll.current.scrollTop -
            scroll.current.clientHeight <
            100
        setError('')
        const reset = initial.current
        const historyGap = latestSeq.current > 0 && (detail.messages[0]?.seq ?? 0) > latestSeq.current
        setResult((old) => {
          if (old && selectingMessages) return old
          const overlap = old?.messages.some(message => detail.messages.some(incoming => incoming.id === message.id))
          // Never join disjoint history windows and silently hide the intervening messages.
          if (!old || reset || (!overlap && detail.messages.length > 0)) return detail
          return { ...detail, messages: mergeMessages(old.messages, detail.messages) }
        })
        if (reset || historyGap) setMore(detail.has_older??detail.messages.length === 50)
        const loadedLatest=reset?(detail.messages.at(-1)?.seq??0):Math.max(latestSeq.current,detail.messages.at(-1)?.seq??0)
        setNewerAvailable((detail.latest_seq??loadedLatest)>loadedLatest)
        const selecting = selectingMessages
        const shouldScroll = !anchor && shouldFollowMessages(initial.current, nearBottom, selecting, latestSeq.current, detail.messages.at(-1)?.seq ?? 0)
        latestSeq.current = loadedLatest
        initial.current = false
        if (shouldScroll)
          requestAnimationFrame(() => {
            if (alive) {
              const currentSelection = window.getSelection()
              if (scroll.current && (!currentSelection || currentSelection.isCollapsed)) {
                scroll.current.scrollTop = scroll.current.scrollHeight
                setAwayFromLatest(false)
              }
              setLoadVersion((n) => n + 1)
            }
          })
        else setLoadVersion((n) => n + 1)
      })
    return () => {
      alive = false
    }
  }, [id, anchor, revision, retry, profile?.id])
  useEffect(()=>{
    const visible=()=>{if(!document.hidden)setLoadVersion(n=>n+1)}
    window.addEventListener('focus',visible);document.addEventListener('visibilitychange',visible)
    return()=>{window.removeEventListener('focus',visible);document.removeEventListener('visibilitychange',visible)}
  },[])
  useEffect(()=>{if(!anchor||!result?.messages.some(m=>m.id===anchor)||jumped.current===anchor)return;jumped.current=anchor;setHighlight(anchor);requestAnimationFrame(()=>{const el=scroll.current,target=document.getElementById(`message-${anchor}`);if(el&&target)el.scrollTop+=target.getBoundingClientRect().top-el.getBoundingClientRect().top-el.clientHeight/3});},[anchor,result])
  useEffect(()=>{if(!highlight)return;const timer=setTimeout(()=>setHighlight(null),1800);return()=>clearTimeout(timer)},[highlight])
  async function newer(){if(!result||paging.current||!newerAvailable)return;paging.current=true;setLoadingNewer(true);try{const r=await supabase.rpc('chat_after',{p_conversation:id,p_after:result.messages.at(-1)?.seq??0});if(r.error)throw r.error;const detail=r.data as unknown as ChatDetail;setResult(old=>old?{...old,messages:mergeMessages(old.messages,detail.messages)}:old);latestSeq.current=Math.max(latestSeq.current,detail.messages.at(-1)?.seq??0);setNewerAvailable(Boolean(detail.has_newer))}catch{setError('Newer messages could not be loaded. Retry or go to latest messages.')}finally{paging.current=false;setLoadingNewer(false)}}
  // Mark only loaded messages at the visible bottom; an older anchor never clears newer messages.
  useEffect(() => {
    if (!result || document.hidden) return
    const max = result.messages.at(-1)?.seq ?? 0
    const el = scroll.current
    if (!el || el.clientHeight === 0 || el.scrollHeight - el.scrollTop - el.clientHeight > 8) return
    if (max <= Math.max(lastRead.current, readingThrough.current)) return
    readingThrough.current = max
    void supabase
      .rpc('chat_read', { p_conversation: id, p_through: max })
      .then(({ error }) => {
        if (readingThrough.current === max) readingThrough.current = 0
        setReadError(Boolean(error))
        if (!error) {
          lastRead.current = Math.max(lastRead.current, max)
          refresh()
        }
      })
  }, [id, anchor, loadVersion, result, refresh])
  async function older() {
    if (!result || loadingOlder || paging.current) return
    paging.current=true
    const key = { ...viewing.current }
    setLoadingOlder(true)
    const el = scroll.current
    const height = el?.scrollHeight ?? 0
    try {
      const { data, error } = await supabase.rpc('chat_detail', {
        p_conversation: id,
        p_before: result.messages[0]?.seq ?? null,
        p_anchor: null,
      })
      if (
        viewing.current.id !== key.id ||
        viewing.current.anchor !== key.anchor
      )
        return
      if (error || !data) throw error
      const detail = data as unknown as ChatDetail
      setResult((old) =>
        old
          ? { ...old, messages: mergeMessages(detail.messages, old.messages) }
          : old,
      )
      setMore(detail.has_older??detail.messages.length === 50)
      requestAnimationFrame(() => {
        if (el) el.scrollTop += el.scrollHeight - height
      })
    } catch {
      setError('Earlier messages could not be loaded. Please retry.')
    } finally {
      setLoadingOlder(false);paging.current=false
    }
  }
  const unreadMessage = unreadAfter === null ? undefined : result?.messages.find(message => message.seq > unreadAfter && message.sender_id !== profile?.id)
  const title =
    result?.kind === 'direct'
      ? (result.members.find((p) => p.id !== profile?.id)?.full_name ??
        'Direct message')
      : (result?.title ?? 'Conversation')
  return (
    <section className="chat-thread" aria-label="Conversation">
      <header className="chat-thread-header">
        <button className="button button-secondary chat-back" aria-label="Back to conversations" title="Back to conversations" onClick={onBack}>
          <span aria-hidden="true">←</span>
        </button>
        {result?.kind === 'direct' && <MemberAvatar member={result.members.find(member => member.id !== profile?.id) ?? { id, full_name: title }} size={36} />}
        <div className="chat-thread-identity">
          <h2 title={title}>{title}</h2>
          <div className="chat-thread-details">
            {result?.kind === 'direct' && result.members.find(member => member.id !== profile?.id)?.job_title && (
              <span className="chat-contact-role">{result.members.find(member => member.id !== profile?.id)?.job_title}</span>
            )}
            {result?.kind !== 'direct' && result && (
              <button
                type="button"
                className="chat-members-button"
                onClick={() => setShowMembers(value => !value)}
                aria-expanded={showMembers}
                aria-label={`View ${result.members.length} ${result.members.length === 1 ? 'participant' : 'participants'}`}
              >
                {result.members.length} {result.members.length === 1 ? 'participant' : 'participants'}
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
            )}
          </div>
        </div>
        {result?.can_rename&&<button className="button button-secondary chat-rename"onClick={()=>{setChatName(result.title);setRenaming(v=>!v);setRenameError('')}}aria-label="Rename chat"title="Rename chat"><svg viewBox="0 0 24 24"width="18"height="18"fill="none"stroke="currentColor"strokeWidth="1.7"aria-hidden="true"><path d="m16 3 5 5-12 12H4v-5ZM14 5l5 5"/></svg></button>}
        <button type="button" className="button button-secondary chat-thread-search-button" aria-label="Search messages" title="Search messages" aria-expanded={searchOpen} onClick={()=>setSearchOpen(value=>!value)}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg></button>
      </header>
      {extractError&&<p className="chat-extract-error" role="alert">{extractError}</p>}
      {actionNotice&&<p className="chat-action-notice" role="status">{actionNotice}<button type="button" onClick={()=>setActionNotice("")} aria-label="Dismiss notification">×</button></p>}
      {actionError&&<p className="chat-extract-error" role="alert">{actionError}<button type="button" onClick={()=>setActionError("")} aria-label="Dismiss error">×</button></p>}
      {pinnedMessages.length>0&&<div className="chat-pin-banner" aria-label="Pinned messages"><span aria-hidden="true">📌</span><button type="button" onClick={()=>jumpToMessage(pinnedMessages[0].message_id)}><strong>Pinned</strong> {pinnedMessages[0].preview}</button><span className="chat-pin-count">{pinnedMessages.length}</span></div>}
      {searchOpen&&<ChatMessageSearch conversation={id} onJump={message=>{setSearchOpen(false);onJump(message)}} onClose={()=>setSearchOpen(false)}/>}
      {renaming&&<form className="chat-rename-form"onSubmit={e=>{e.preventDefault();if(!chatName.trim()||renameBusy)return;setRenameBusy(true);setRenameError('');void Promise.resolve(supabase.rpc('chat_rename',{p_conversation:id,p_title:chatName.trim()})).then(({error})=>{if(error){setRenameError('The chat name could not be changed.');return}setResult(r=>r?{...r,title:chatName.trim()}:r);setRenaming(false);refresh()}).finally(()=>setRenameBusy(false))}}><label>Chat name<input value={chatName}maxLength={80}required onChange={e=>setChatName(e.target.value)}disabled={renameBusy}/></label><button className="button button-primary"disabled={renameBusy}>Save name</button><button className="button button-secondary"type="button"disabled={renameBusy}onClick={()=>setRenaming(false)}>Cancel</button>{renameError&&<p role="alert">{renameError}</p>}</form>}
      {showMembers && result && (
        <ul className="chat-member-list" aria-label="Participants">
          {result.members.map((p) => (
            <li key={p.id}>
              <MemberAvatar member={p}size={30}/><span>{p.full_name}{p.job_title&&<small>{p.job_title}</small>}</span>
              {p.active === false ? ' · Inactive' : ''}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="field-error chat-error" role="alert">
          {error} <button onClick={() => setRetry((n) => n + 1)}>Retry</button>
        </p>
      )}
      {readError && (
        <p className="field-error" role="alert">
          Could not mark messages as read.{' '}
          <button
            onClick={() => {
              lastRead.current = 0
              setLoadVersion((n) => n + 1)
            }}
          >
            Retry
          </button>
        </p>
      )}
      {!result && !error && (
        <p className="chat-empty" role="status">
          Loading messages…
        </p>
      )}
      {forwardMessage&&<div className="chat-forward-overlay" onClick={()=>{if(!forwardBusy)setForwardMessage(null)}}>
        <section className="chat-forward-dialog" role="dialog" aria-modal="true" aria-label="Forward message" onClick={e=>e.stopPropagation()}>
          <div className="chat-forward-head"><h3>Forward message</h3><button type="button" aria-label="Close forward dialog" disabled={forwardBusy} onClick={()=>setForwardMessage(null)}>×</button></div>
          <p className="chat-forward-preview">{forwardMessage.body.slice(0,220)}{forwardMessage.body.length>220?"…":""}</p>
          <label htmlFor="chat-forward-search">Find a conversation</label><input id="chat-forward-search" type="search" placeholder="Search conversations" maxLength={100} autoFocus value={forwardFilter} onChange={e=>setForwardFilter(e.target.value)}/>
          {forwardError&&<p role="alert" className="chat-forward-error">{forwardError}</p>}
          <div className="chat-forward-list">{forwardTargets.filter(c=>c.title.toLowerCase().includes(forwardFilter.toLowerCase())).map(c=><button key={c.id} type="button" disabled={forwardBusy} onClick={()=>void forwardTo(c.id)}>{c.title}</button>)}
          {!forwardLoading&&!forwardTargets.filter(c=>c.title.toLowerCase().includes(forwardFilter.toLowerCase())).length&&<p>No matching conversations.</p>}</div>
          {forwardLoading&&<p role="status">Loading conversations…</p>}{forwardHasMore&&<button className="button button-secondary" disabled={forwardLoading||forwardBusy} onClick={()=>setForwardPage(p=>p+1)}>Next conversations</button>}
        </section></div>}
      <div className="chat-message-viewport">
      <div
        className="chat-messages"
        ref={scroll}
        tabIndex={0}
        aria-label="Messages"
        onScroll={() => {
          const el = scroll.current
          if (el) setAwayFromLatest(el.scrollHeight - el.scrollTop - el.clientHeight > 100)
          if(el&&el.scrollTop<80&&more&&!loadingOlder)void older()
          if(el&&el.scrollHeight-el.scrollTop-el.clientHeight<140&&newerAvailable)void newer()
          if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 100) {
            setAwayFromLatest(false)
            setLoadVersion((n) => n + 1)
          }
        }}
      >
        {more && (
          <button
            className="button button-secondary chat-load-older"
            disabled={loadingOlder}
            onClick={() => {
              void older()
            }}
          >
            {loadingOlder ? 'Loading…' : 'Earlier messages'}
          </button>
        )}
        {result?.messages.length === 0 && (
          <div className="chat-empty">
            <h3>Say hello</h3>
            <p>Send the first message.</p>
          </div>
        )}
        {result?.messages.map((m, index, messages) => {
          const previous = messages[index - 1]
          const grouped = previous?.sender_id === m.sender_id && Date.parse(m.created_at) - Date.parse(previous.created_at) < 5 * 60_000 && unreadMessage?.id !== m.id
          const own = m.sender_id === profile?.id
          const receipt = own ? messageReceipt(m, result.members).replace('Sent · Unread', 'Sent').replace(/^Read/, 'Seen') : null
          return (
          <Fragment key={m.id}>
          {unreadMessage?.id === m.id && <div className="chat-unread-divider">Unread</div>}
          <article
            onKeyDown={event => { if (event.key === 'Escape') setReactionPicker(null) }}
            id={`message-${m.id}`}
            className="chat-message"
            data-own={own}
            data-grouped={grouped}
            data-highlight={highlight === m.id}
            key={m.id}
            aria-label={`Message from ${m.sender_name}`}
          >
            {!grouped && <div className="chat-message-meta">
              <MemberAvatar member={result.members.find(p=>p.id===m.sender_id)??{id:m.sender_id,full_name:m.sender_name}}size={26}/><strong>{m.sender_name}</strong>
              <time dateTime={m.created_at}>{chatTime(m.created_at)}</time>{m.edited_at&&<span className="chat-edited-label">Edited</span>}
            </div>}
              {m.reply && (
                <button
                  className="chat-reply-preview"
                  onClick={() => {const target=document.getElementById(`message-${m.reply!.id}`);if(target&&scroll.current){setHighlight(m.reply!.id);scroll.current.scrollTop+=target.getBoundingClientRect().top-scroll.current.getBoundingClientRect().top-scroll.current.clientHeight/3;}else{jumped.current=null;onJump(m.reply!.id)}}}
                >
                  <strong>↶ Replied to {m.reply.sender_name}</strong>
                  <span className="chat-reply-excerpt">{m.reply.body.trim() || 'Original message'}</span>
                </button>
              )}
            <div className="chat-message-action-frame">
            <div
              className="chat-bubble"
              tabIndex={0}
              aria-label="Message. Tap or press Enter for Reply and reactions."
              onClick={event => {
                if ((event.target as HTMLElement).closest('a, button, textarea, form') || window.getSelection()?.toString().trim()) return
                if(ignoreTap.current){ignoreTap.current=false;return}
                setActiveMessage(open => open === m.id ? null : m.id)
                setReactionPicker(null)
                setMenuMessage(null)
              }}
              onContextMenu={event => {
                if ((event.target as HTMLElement).closest('a, button, textarea, form')) return
                const selectedText = window.getSelection()?.toString().trim()
                if (selectedText || touchGesture.current || window.matchMedia('(hover: none)').matches) return
                event.preventDefault()
                setActiveMessage(m.id)
                setMenuAnchor(event.currentTarget)
                setMenuMessage(m.id)
                setReactionPicker(null)
              }}
              onKeyDown={event => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ' || event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
                  event.preventDefault()
                  setActiveMessage(open => open === m.id ? null : m.id)
                  setReactionPicker(null)
                }
              }}
              onTouchStart={event => {
                stopPress()
                const touch = event.touches[0]
                touchGesture.current = event.touches.length === 1 && !(event.target as HTMLElement).closest('a, button, textarea, form')
                  ? { x: touch.clientX, y: touch.clientY }
                  : null
                if(touchGesture.current){const anchor=event.currentTarget;longPress.current=setTimeout(()=>{longPress.current=null;if(window.getSelection()?.toString().trim())return;ignoreTap.current=true;touchGesture.current=null;setActiveMessage(m.id);setMenuAnchor(anchor);setMenuMessage(m.id);setReactionPicker(null)},650)}
              }}
              onTouchMove={event => {
                const gesture = touchGesture.current
                if (!gesture) return
                if (event.touches.length !== 1) {
                  touchGesture.current = null
                  event.currentTarget.style.removeProperty('--chat-drag')
                  delete event.currentTarget.dataset.dragging
                  return
                }
                const dx = event.touches[0].clientX - gesture.x
                const dy = event.touches[0].clientY - gesture.y
                if(Math.max(Math.abs(dx),Math.abs(dy))>9)stopPress()
                if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
                if (gesture.axis !== 'x') return
                event.currentTarget.dataset.dragging = dx < 0 ? 'left' : 'right'
                event.currentTarget.style.setProperty('--chat-drag', Math.max(-64, Math.min(64, dx)) + 'px')
              }}
              onTouchEnd={event => {
                stopPress()
                const gesture = touchGesture.current
                touchGesture.current = null
                event.currentTarget.style.removeProperty('--chat-drag')
                delete event.currentTarget.dataset.dragging
                if (!gesture) return
                const touch = event.changedTouches[0]
                const dx = Math.abs(touch.clientX - gesture.x)
                const dy = Math.abs(touch.clientY - gesture.y)
                if (gesture.axis === 'x' && dx >= 48 && dx > 1.5 * dy) {
                  replyTo(m)
                }
              }}
              onTouchCancel={event => {
                stopPress()
                touchGesture.current = null
                event.currentTarget.style.removeProperty('--chat-drag')
                delete event.currentTarget.dataset.dragging
              }}
            >
              {editing?.id===m.id?<form className="chat-inline-editor" onSubmit={event=>void saveEdit(event)} onClick={event=>event.stopPropagation()}><label className="sr-only" htmlFor={`edit-${m.id}`}>Edit message</label><textarea id={`edit-${m.id}`} autoFocus rows={3} maxLength={4000} value={editText} disabled={editBusy} onChange={event=>setEditText(event.target.value)}/><div className="chat-edit-actions"><button className="button button-primary" type="submit" disabled={editBusy||!editText.trim()}>{editBusy?"Saving…":"Save"}</button><button className="button button-secondary" type="button" disabled={editBusy} onClick={()=>{setEditing(null);setEditError("")}}>Cancel</button></div>{editError&&<p role="alert" className="field-error">{editError}</p>}</form>:<p className="chat-message-text">{mentionParts(m.body,m.mention_names).map((part,index)=>part.id?<span className="chat-mention-inline" key={index}>{part.text}</span>:messageLinks(part.text))}</p>}
              {grouped&&m.edited_at&&<span className="chat-edited-label">Edited</span>}
              {m.attachments?.map(file=><ChatAttachment key={file.id} file={file}/>)}

              {m.record_path && (
                <Link to={m.record_path}>Open linked record ↗</Link>
              )}
            </div>
            <div className="chat-quick-actions" data-open={activeMessage===m.id||menuMessage===m.id||reactionPicker===m.id} role="group" aria-label={"Actions for "+m.sender_name+" message"}>
              {(["👍","❤️","😂","😮"] as const).map(emoji=><button type="button" className="chat-quick-reaction" key={emoji} title={"React "+emoji} aria-label={"React "+emoji} disabled={reacting} onClick={()=>void reactTo(m.id,emoji)}><span aria-hidden="true">{emoji}</span></button>)}
              <button type="button" className="chat-quick-emoji-more" aria-label="More reactions" title="More reactions" aria-expanded={reactionPicker===m.id} onClick={()=>{setReactionPicker(v=>v===m.id?null:m.id);setMenuMessage(null);setActiveMessage(m.id)}}><span aria-hidden="true">☺</span></button>
              <span className="chat-quick-separator" aria-hidden="true"/>
              <button type="button" className="chat-reply-action" aria-label={"Reply to "+m.sender_name} title="Reply" onClick={()=>replyTo(m)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 17-5-5 5-5"/><path d="M4 12h10a6 6 0 0 1 6 6"/></svg></button>
              <button type="button" className="chat-more-action" aria-label="More message actions" title="More" aria-expanded={menuMessage===m.id} aria-controls={"chat-actions-"+m.id} onClick={event=>{setReactionPicker(null);setActiveMessage(m.id);if(menuMessage===m.id){setMenuMessage(null)}else{setMenuAnchor(event.currentTarget);setMenuMessage(m.id)}}}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>
            </div>
            {menuMessage===m.id&&menuAnchor&&<ChatFloatingMessageMenu anchor={menuAnchor} id={"chat-actions-"+m.id} onDismiss={()=>setMenuMessage(null)}>
              <button type="button" onClick={()=>replyTo(m)}><span aria-hidden="true">↶</span> Reply</button>
              <button type="button" onClick={()=>openForward(m)}><span aria-hidden="true">➦</span> Forward</button>
              {extractChatLinks(m.body).length>0&&<button type="button" disabled={copyBusy} onClick={()=>void copyMessageLink(m)}><span aria-hidden="true">🔗</span> Copy link</button>}
              <button type="button" disabled={extracting} onClick={()=>{setMenuMessage(null);void extractChat(m.id)}}><span aria-hidden="true">▤</span> Extract</button>
              <button type="button" disabled={pinBusy} onClick={()=>void togglePin(m)}><span aria-hidden="true">♧</span> {pinnedMessages.some(x=>x.message_id===m.id)?"Unpin":"Pin for everyone"}</button>
              {own&&canEditMessage(m,profile?.id,now)&&<button type="button" onClick={()=>startEdit(m)}><span aria-hidden="true">✎</span> Edit</button>}
            </ChatFloatingMessageMenu>}
            </div>
            {!!reactions[m.id]?.length && <div className="chat-reactions" aria-label="Reactions">
              {reactions[m.id].map(reaction => <button key={reaction.emoji} type="button" aria-pressed={reaction.mine} aria-label={reaction.emoji + ' reaction, ' + reaction.count} disabled={reacting} onClick={() => void reactTo(m.id, reaction.mine ? null : reaction.emoji)}>{reaction.emoji}{reaction.count > 1 && <span>{reaction.count}</span>}</button>)}
            </div>}
            {receipt && index === messages.length - 1 && <span className="chat-receipt">{receipt}</span>}

            {reactionPicker === m.id && <div className="chat-reaction-picker" role="group" aria-label="Choose a reaction" onKeyDown={event => { if (event.key === 'Escape') setReactionPicker(null) }}>
              {receipt && <span className="chat-receipt">{receipt}</span>}
              {chatReactionChoices.map(([emoji, label]) => <button type="button" key={emoji} aria-label={label} disabled={reacting} onClick={() => {
                setReactionPicker(null)
                void reactTo(m.id, reactions[m.id]?.some(reaction => reaction.mine && reaction.emoji === emoji) ? null : emoji)
              }}>{emoji}</button>)}
            </div>}
          </article>
          </Fragment>
          )
        })}
        {newerAvailable&&<button className="button button-secondary"disabled={loadingNewer}onClick={()=>void newer()}>{loadingNewer?'Loading…':'Newer messages'}</button>}
        <div ref={bottom} />
      </div>
      {(anchor || awayFromLatest || newerAvailable) && (
        <button type="button" className="chat-new-messages" aria-label="Jump to latest messages" title="Jump to latest messages" onClick={() => {
          if (anchor || newerAvailable) {
            initial.current = true
            onLatest()
            setRetry(n => n + 1)
            return
          }
          const el = scroll.current
          if (el) el.scrollTop = el.scrollHeight
          setAwayFromLatest(false)
          setLoadVersion(n => n + 1)
        }}><span aria-hidden="true">↓</span></button>
      )}
      </div>
      {reactionError && <p role="alert" className="chat-reaction-error">{reactionError}</p>}
      {result && typing.some(id => result.members.some(member => member.id === id)) && (
        <div className="chat-typing" role="status"><span className="chat-typing-dots" aria-hidden="true"><i/><i/><i/></span><span className="sr-only">{result.members.filter(member => typing.includes(member.id)).map(member => member.full_name).join(', ')} typing</span></div>
      )}
      {result && (
        <MessageComposer
          key={id}
          conversation={id}
          onTyping={announceTyping}
          members={result.members}
          reply={reply}
          onCancelReply={() => setReply(null)}
          onSent={() => {
            setReply(null)
            initial.current = true
            onSent()
          }}
        />
      )}
    </section>
  )
}
function messageLinks(text: string) {
  return splitChatLinkParts(text).map((part, index) => {
    const link = chatLinkFromPart(part)
    if (!link) return part
    return <span key={index}><a className="chat-message-link" href={link.url} target="_blank" rel="noopener noreferrer">{link.display}</a>{part.slice(link.display.length)}</span>
  })
}

function MessageComposer({
  conversation,
  onTyping,
  members,
  reply,
  onCancelReply,
  onSent,
}: {
  conversation: string
  onTyping: () => void
  members: ChatPerson[]
  reply: Message | null
  onCancelReply: () => void
  onSent: () => void
}) {
  const { profile } = useAuth()
  const [files,setFiles]=useState<File[]>([]),[preparing,setPreparing]=useState(false),[showAttach,setShowAttach]=useState(false)
  const fileInput=useRef<HTMLInputElement>(null),folderInput=useRef<HTMLInputElement>(null)
  const uploads=useRef<{file:File;id:string;path:string;uploaded:boolean}[]>([])
  useEffect(()=>()=>{const pending=uploads.current.map(u=>u.path);if(pending.length)void supabase.storage.from('chat-attachments').remove(pending)},[])
  async function chooseFiles(selected:File[],folder=false){if(preparing||busy)return;setPreparing(true);setError('');try{if(!folder&&selected.length+files.length>5)throw Error('Attach up to five files per message.');const ready=folder?[await prepareChatFolder(selected)]:await Promise.all(selected.map(prepareChatFile));if(files.length+ready.length>5||[...files,...ready].reduce((n,f)=>n+f.size,0)>MAX_MESSAGE_BYTES)throw Error('Attach up to five files, totalling no more than 10 MB.');setFiles(old=>[...old,...ready]);setShowAttach(false)}catch(e){setError((e as Error).message)}finally{setPreparing(false)}}
  const [body, setBody] = useState('')
  const [mentions, setMentions] = useState<ChatPerson[]>([])
  const [showMentions, setShowMentions] = useState(false)
  const [mentionSearch,setMentionSearch]=useState('')
  const [mentionIndex,setMentionIndex]=useState(0)
  const messageInput=useRef<HTMLTextAreaElement>(null)
  const candidates=members.filter(p=>p.id!==profile?.id&&p.active!==false&&p.full_name.toLowerCase().includes(mentionSearch.toLowerCase().trim())).slice(0,20)
  function chooseMention(person:ChatPerson){
    const next=insertMention(body,messageInput.current?.selectionStart??body.length,person.full_name)
    setBody(next.text);setMentions(old=>old.some(p=>p.id===person.id)?old:[...old,person]);setShowMentions(false);setMentionSearch('');setMentionIndex(0)
    requestAnimationFrame(()=>{messageInput.current?.focus();messageInput.current?.setSelectionRange(next.caret,next.caret)})
  }
  const [link, setLink] = useState('')
  const [showLink, setShowLink] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const attempt = useRef<{ fingerprint: string; id: string } | null>(null)
  async function send(event: FormEvent) {
    event.preventDefault()
    if (busy || preparing || (!body.trim()&&!files.length)) return
    const path = link.trim() ? recordPath(link.trim()) : null
    if (link.trim() && !path) {
      setError('Paste a Vimbre role, task, team activity or handover link.')
      return
    }
    const payload = {
      p_conversation: conversation,
      p_body: body.trim()||files.map(f=>f.name).join(', '),
      p_reply: reply?.id ?? null,
      p_mentions: Array.from(new Set([...bodyMentions(body,members,profile?.id),...mentions.filter(p=>hasMention(body,p.full_name)).map(p=>p.id)])),
      p_record_path: path,
    }
    const fingerprint = JSON.stringify([payload,files.map(f=>[f.name,f.size,f.lastModified])])
    if (attempt.current?.fingerprint !== fingerprint)
      attempt.current = { fingerprint, id: crypto.randomUUID() }
    setBusy(true)
    setError('')
    let sendingMessage=false
    try {
      const attachmentIds:string[]=[]
      for(const file of files){let upload=uploads.current.find(u=>u.file===file);if(!upload){const prepared=await supabase.rpc('chat_attachment_prepare',{p_conversation:conversation,p_name:file.name,p_size:file.size,p_mime:file.type||'application/octet-stream'});if(prepared.error)throw prepared.error;const entry=prepared.data as {id:string;path:string};upload={file,...entry,uploaded:false};uploads.current.push(upload)}if(!upload.uploaded){const r=await uploadValidated('chat-attachments',upload.path,file,file.name);if(r.error&&r.error.statusCode!=='409')throw r.error;upload.uploaded=true}attachmentIds.push(upload.id)}
      sendingMessage=true
      const { error } = await supabase.rpc('chat_send_files', {
        ...payload,
        p_id: attempt.current!.id,
        p_attachments:attachmentIds,
      })
      if (error) throw error
      attempt.current = null
      setBody('')
      setFiles([]);uploads.current=[];setShowAttach(false)
      setMentions([])
      setLink('')
      setShowLink(false)
      setShowMentions(false)
      onSent()
    } catch (reason) {
      setError(
        (reason as {message?:string})?.message?.includes('storage limit') ? 'Your workspace has reached its attachment storage limit. Remove unused files or ask your administrator for help.' : (reason as {message?:string})?.message?.includes('100 chat messages') ? 'Your company has reached the Free plan’s 100 chat messages this month. Ask your company owner to upgrade in Plans and billing.' : !sendingMessage&&files.length ? 'Your attachment could not be uploaded. Your message and files are still here. Try again.' : 'Your message was not confirmed as sent. Retry to check or send it safely.',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className="chat-composer"
      onSubmit={(e) => {
        void send(e)
      }}
    >
      {reply && (
        <div className="chat-composer-reply">
          <div>
            <strong>Replying to {reply.sender_name}</strong>
            <p>{reply.body.slice(0, 160)}</p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancelReply}
            aria-label="Cancel reply"
          >
            ×
          </button>
        </div>
      )}
      <label className="sr-only" htmlFor="chat-message-input">
        Message
      </label>

      <input ref={fileInput} className="sr-only"type="file"multiple accept={chatFileAccept}aria-label="Choose chat files"onChange={e=>{void chooseFiles(Array.from(e.target.files??[]));e.target.value=''}}/>
      <input ref={folderInput} className="sr-only"type="file"multiple {...{webkitdirectory:''}}aria-label="Choose chat folder"onChange={e=>{void chooseFiles(Array.from(e.target.files??[]),true);e.target.value=''}}/>
      {preparing&&<p role="status">Preparing attachments…</p>}
      {files.length>0&&<ul className="chat-pending-files">{files.map((file,index)=><li key={index}><span>{file.name}<small>{fileSize(file.size)}</small></span><button type="button"aria-label={`Remove ${file.name}`}disabled={busy||preparing}onClick={()=>{const uploaded=uploads.current.find(v=>v.file===file);if(uploaded){void supabase.storage.from('chat-attachments').remove([uploaded.path]);uploads.current=uploads.current.filter(v=>v!==uploaded)}setFiles(old=>old.filter((_,i)=>i!==index))}}>×</button></li>)}</ul>}
      {showAttach&&<div className="chat-attach-picker"><button className="button button-secondary"type="button"onClick={()=>fileInput.current?.click()}>Images & files</button><button className="button button-secondary"type="button"onClick={()=>folderInput.current?.click()}>Folder</button>        <button
          type="button"
          className="button button-secondary"
          aria-label="Mention participant" title="Mention participant"
          aria-expanded={showMentions}
          disabled={busy}
          onClick={() => {setMentionSearch('');setMentionIndex(0);setShowMentions(v=>!v);setShowAttach(false)}}
        >
          @
        </button>
        <button
          type="button"
          className="button button-secondary"
          aria-label="Link record" title="Link record"
          aria-expanded={showLink}
          disabled={busy}
          onClick={() => { setShowLink(v => !v); setShowAttach(false) }}
        >
          <svg width="20"height="20"viewBox="0 0 24 24"fill="none"stroke="currentColor"strokeWidth="1.7"aria-hidden="true"><path d="m10 14 4-4M8 16l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 1 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"/></svg>
        </button>
        <span className="chat-char-count">{body.length}/4000</span>
<p>Images are resized. Folders become ZIP files. Up to 5 MB per file and 10 MB per message.</p></div>}
      {showMentions && (
        <fieldset id="chat-mention-choices" className="chat-mention-picker" disabled={busy}>
          <legend>Mention a participant</legend>
          {candidates.map((p,index)=><button type="button" key={p.id} className="chat-mention-option" data-highlighted={index===mentionIndex} onClick={()=>chooseMention(p)}>{p.full_name}</button>)}
          {!candidates.length&&<p>No matching participants.</p>}
        </fieldset>
      )}

      {showLink && (
        <label className="chat-label">
          Record link
          <input
            type="text"
            placeholder="Paste a Vimbre record URL"
            value={link}
            maxLength={700}
            onChange={(e) => setLink(e.target.value)}
            disabled={busy}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <div className="chat-composer-actions">
        <button type="button"className="button button-secondary chat-icon-button"aria-label="Message tools"title="Message tools"aria-expanded={showAttach}disabled={busy||preparing}onClick={()=>{setShowAttach(v=>!v)}}><svg width="20"height="20"viewBox="0 0 24 24"fill="none"stroke="currentColor"strokeWidth="1.7"aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
      <textarea
        ref={messageInput}
        id="chat-message-input"
        aria-controls={showMentions?"chat-mention-choices":undefined}
        onPaste={event => {
          const pastedFiles = Array.from(event.clipboardData.files)
          if (!pastedFiles.length || event.clipboardData.getData('text/plain')) return
          event.preventDefault()
          void chooseFiles(pastedFiles)
        }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229 ||
              event.ctrlKey || event.metaKey || event.altKey) return
          if (showMentions) {
            if (event.key === 'Escape') {
              event.preventDefault()
              setShowMentions(false)
              return
            }
            if (candidates.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
              event.preventDefault()
              const direction = event.key === 'ArrowDown' ? 1 : -1
              setMentionIndex(i => (i + direction + candidates.length) % candidates.length)
              return
            }
          }
          if (event.key !== 'Enter' || event.shiftKey) return
          event.preventDefault()
          if (event.repeat) return
          if (showMentions && candidates.length) {
            chooseMention(candidates[Math.min(mentionIndex, candidates.length - 1)])
          } else {
            event.currentTarget.form?.requestSubmit()
          }
        }}
        value={body}
        onChange={(e) => {
          setBody(e.target.value)
          if (e.target.value.trim()) onTyping()
          const match=mentionAt(e.target.value,e.target.selectionStart,[...mentions.map(p=>p.full_name),...members.map(p=>p.full_name)])
          setShowMentions(Boolean(match));setMentionSearch(match?.query??'');setMentionIndex(0)
        }}
        maxLength={4000}
        placeholder="Message"
        rows={1}
        required={!files.length}
        disabled={busy}
      />
        <button
          className="button button-primary chat-send"
          aria-label={busy ? "Sending message" : "Send message"}
          disabled={busy || preparing || (!body.trim()&&!files.length)}
        >
          <span aria-hidden="true">{busy ? '…' : '➤'}</span>
        </button>
      </div>
    </form>
  )
}

