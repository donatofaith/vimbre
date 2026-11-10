import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

export const chatReactionChoices = [['❤️','Heart'],['😂','Laugh'],['😮','Surprised'],['😢','Sad'],['👍','Thumbs up'],['🔥','Fire']] as const

type Reactions = Record<string, { emoji: string; count: number; mine: boolean }[]>

export function useChatReactions(conversation: string, messages: string[]) {
  const [reactions, setReactions] = useState<Reactions>({})
  const [reactionError, setReactionError] = useState('')
  const [reacting, setReacting] = useState(false)
  const busy = useRef(false)
  const ids = messages.slice(-500).join(',')
  const version = useRef(0)
  const load = useCallback(async () => {
    const request = ++version.current
    const { data, error } = await supabase.rpc('chat_reactions', {
      p_conversation: conversation,
      p_messages: ids.split(',').filter(Boolean),
    })
    if (!error && request === version.current) setReactions((data ?? {}) as Reactions)
  }, [conversation, ids])
  useEffect(() => {
    if (!ids) return
    void load()
    const timer = window.setInterval(() => { if (!document.hidden) void load() }, 8000)
    window.addEventListener('focus', load)
    return () => {
      version.current++
      clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [ids, load])
  async function reactTo(message: string, emoji: string | null) {
    if (busy.current) return
    busy.current = true
    setReacting(true)
    setReactionError('')
    try {
      const { error } = await supabase.rpc('chat_reaction_set', {
        p_conversation: conversation,
        p_message: message,
        ...(emoji ? {p_emoji: emoji} : {}),
      })
      if (error) throw error
      await load()
    } catch { setReactionError('Could not save your reaction. Try again.') }
    finally { busy.current = false; setReacting(false) }
  }
  return {reactions, reactTo, reactionError, reacting}
}
