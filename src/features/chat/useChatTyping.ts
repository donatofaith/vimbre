import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabase'

export function useChatTyping(conversation: string, user: string | undefined) {
  const [typing, setTyping] = useState<string[]>([])
  const send = useRef<(() => void) | null>(null)

  useEffect(() => {
    setTyping([])
    if (!user) return
    const expiry = new Map<string, ReturnType<typeof setTimeout>>()
    let lastSent = 0
    const channel = supabase.channel('chat-typing:' + conversation, { config: { private: true } })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const sender = payload?.sender
        if (typeof sender !== 'string' || sender === user || !/^[\da-f-]{36}$/i.test(sender)) return
        clearTimeout(expiry.get(sender))
        setTyping(ids => ids.includes(sender) ? ids : [...ids, sender])
        expiry.set(sender, setTimeout(() => {
          expiry.delete(sender)
          setTyping(ids => ids.filter(id => id !== sender))
        }, 3500))
      })
      .subscribe(status => {
        send.current = status === 'SUBSCRIBED' ? () => {
          if (Date.now() - lastSent < 1200) return
          lastSent = Date.now()
          void channel.send({ type: 'broadcast', event: 'typing', payload: { sender: user } })
        } : null
      })
    return () => {
      send.current = null
      expiry.forEach(timer => clearTimeout(timer))
      void supabase.removeChannel(channel)
    }
  }, [conversation, user])

  const announceTyping = useCallback(() => send.current?.(), [])
  return { typing, announceTyping }
}
