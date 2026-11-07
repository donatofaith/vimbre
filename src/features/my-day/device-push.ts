import {useEffect,useState} from 'react'
import {supabase} from '../../lib/supabase'
import {daySuite} from './suite-api'
import type {SuiteOverview} from './suite-api'

const pushChanged = 'vimbre:device-push-changed'
const optInKey = (owner: string) => `vimbre:push-opt-in:${owner}`
const registrations = new Map<string, Promise<void>>()
let clearing: Promise<void> | undefined

function supported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}
function optedIn(owner: string) {
  try { return localStorage.getItem(optInKey(owner)) === 'true' } catch { return false }
}
export async function isDevicePushEnabled() {
  if (!supported() || Notification.permission !== 'granted') return false
  const registration = await navigator.serviceWorker.getRegistration()
  return Boolean(await registration?.pushManager.getSubscription())
}
export function useDevicePushEnabled(owner?: string) {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  useEffect(() => {
    let revision = 0
    let checked = false
    function check() {
      if (!owner || document.hidden) return
      const current = ++revision
      const initial = !checked
      checked = true
      async function verify() {
        const subscribed = await isDevicePushEnabled()
        if (!supported() || Notification.permission !== 'granted') return false
        if ((initial && subscribed) || (!subscribed && optedIn(owner!))) {
          const { settings, flags } = await daySuite<SuiteOverview>('overview')
          if (!flags?.push || settings?.push !== true) return false
          await registerPush(owner, false)
          return true
        }
        return subscribed
      }
      void verify().catch(() => false).then(value => {
        if (current === revision) setEnabled(value)
      })
    }
    check()
    window.addEventListener(pushChanged, check)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      revision++
      window.removeEventListener(pushChanged, check)
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [owner])
  return [enabled, setEnabled] as const
}
const decode = (s: string) => Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0))

export async function registerPush(owner?: string, interactive = true) {
  if (!supported()) throw Error('Push is unavailable in this browser. On iPhone, add Vimbre to your Home Screen first.')
  if (interactive && await Notification.requestPermission() !== 'granted') {
    throw Error('Allow notifications in your browser settings to register this device.')
  }
  if (Notification.permission !== 'granted') throw Error('Browser notifications are off.')
  const {data:{session}} = await supabase.auth.getSession()
  const account = session?.user.id
  if (!account || (owner && account !== owner)) throw Error('Sign in again to register this device.')
  const pending = registrations.get(account)
  if (pending && !interactive) return pending
  if (pending) await pending.catch(() => {})
  const setup = (async () => {
    await clearing
    let timer: ReturnType<typeof setTimeout> | undefined
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Error('Reload Vimbre while connected, then register this device.')), 15000)
      }),
    ]).finally(() => clearTimeout(timer))
    const {data,error} = await supabase.functions.invoke('myday-device',{body:{},signal:AbortSignal.timeout(15000)})
    if (error || !data?.public_key) throw Error('Device registration is unavailable. Try again.')
    const applicationServerKey = decode(data.public_key)
    let existing = await registration.pushManager.getSubscription()
    const currentKey = existing?.options.applicationServerKey
    if (existing && currentKey && (currentKey.byteLength !== applicationServerKey.length ||
      new Uint8Array(currentKey).some((value, index) => value !== applicationServerKey[index]))) {
      await existing.unsubscribe()
      existing = null
    }
    const subscription = existing ?? await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey})
    try {
      const {data:{session:current}} = await supabase.auth.getSession()
      if (current?.user.id !== account) throw Error('The signed-in account changed.')
      await daySuite('push_register',null,subscription.toJSON() as Record<string,unknown>)
      if (interactive) await daySuite('preferences',null,{push:true})
      registration.active?.postMessage({type:'PUSH_ACCOUNT',owner:account})
      try { localStorage.setItem(optInKey(account), 'true') } catch { /* Browser storage can be restricted. */ }
      if (interactive) window.dispatchEvent(new Event(pushChanged))
    } catch (error) {
      if (!existing) await subscription.unsubscribe()
      throw error
    }
  })()
  registrations.set(account, setup)
  try { await setup } finally {
    if (registrations.get(account) === setup) registrations.delete(account)
  }
}
export async function clearDevicePush() {
  if (!('serviceWorker' in navigator)) return
  clearing = (async () => {
    const registration = await navigator.serviceWorker.getRegistration()
    registration?.active?.postMessage({type:'PUSH_ACCOUNT',owner:''})
    const subscription = await registration?.pushManager.getSubscription()
    if (subscription) {
      try { await daySuite('push_unregister',null,{endpoint:subscription.endpoint}) }
      catch { /* Unsubscription also revokes this browser’s endpoint. */ }
      await subscription.unsubscribe()
      window.dispatchEvent(new Event(pushChanged))
    }
    for (const notification of await registration?.getNotifications() ?? []) notification.close()
  })()
  try { await clearing } finally { clearing = undefined }
}
