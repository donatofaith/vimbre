import { useEffect, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { supabase } from '../../lib/supabase'

type Resource = { uri: string; name: string }

export function CustomMcp({ disabled, onUse }: { disabled: boolean; onUse: (text: string) => void }) {
  const [enabled, setEnabled] = useState(false)
  const [endpoint, setEndpoint] = useState('')
  const [token, setToken] = useState('')
  const [resources, setResources] = useState<Resource[] | null>(null)
  const [uri, setUri] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [quota, setQuota] = useState<{used: number; limit: number} | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/capture-mcp', { signal: controller.signal })
      .then(response => response.json()).then(data => setEnabled(data.enabled === true)).catch(() => {})
    return () => controller.abort()
  }, [])

  if (!enabled) return null

  function reset() {
    setResources(null)
    setUri('')
    setText('')
    setError('')
  }

  async function load(resource?: string, disconnect = false) {
    if (busy || disabled) return
    setBusy(true)
    setError('')
    setText('')
    if (!resource) setResources(null)
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session) throw new Error('Sign in to continue.')
      const response = await fetch('/api/capture-mcp', {
        method: 'POST',
        signal: AbortSignal.timeout(35000),
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session.access_token },
        body: JSON.stringify({ endpoint: endpoint.trim(), token, uri: resource, action: disconnect ? 'disconnect' : undefined }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not connect.')
      if (disconnect) { reset(); setQuota(result); return }
      if (result.quota) setQuota(result.quota)
      if (resource) setText(result.text)
      else {
        setResources(result.resources)
        setUri(result.resources[0]?.uri ?? '')
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not connect.')
    } finally {
      setBusy(false)
    }
  }

  return <details className="vc-details vc-mcp-panel" defaultOpen={typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('connect')==='mcp'}>
    <summary>Connect a custom MCP server</summary>
    <div className="vc-fields">
      <form className="vc-fields" onSubmit={event => { event.preventDefault(); void load() }}>
        <label className="field">MCP endpoint<input type="url" required maxLength={1024} value={endpoint} disabled={busy || disabled} placeholder="https://tools.example.com/mcp" onChange={event => { setEndpoint(event.target.value); reset() }} /></label>
        <label className="field">Server access token (optional)<input type="password" maxLength={4096} value={token} autoComplete="off" disabled={busy || disabled} onChange={event => { setToken(event.target.value); reset() }} /></label>
        <Button type="submit" variant="secondary" disabled={busy || disabled || !endpoint}>{busy && !resources ? 'Connecting…' : 'Find resources'}</Button>
      </form>
      {quota && <p role="status">{Math.max(0, quota.limit - quota.used)} of {quota.limit} connection slots available.</p>}
      <Button type="button" variant="secondary" disabled={busy || disabled || !endpoint} onClick={() => void load(undefined, true)}>Disconnect this endpoint</Button>
      {resources?.length ? <>
        <label className="field">Resource<select value={uri} disabled={busy || disabled} onChange={event => { setUri(event.target.value); setText('') }}>{resources.map((item, index) => <option key={index} value={item.uri}>{item.name}</option>)}</select></label>
        <Button variant="secondary" disabled={busy || disabled || !uri} onClick={() => void load(uri)}>{busy ? 'Reading…' : 'Preview resource'}</Button>
      </> : resources && <p role="status">No resources were found.</p>}
      {text && <><label className="field">Resource preview<textarea readOnly rows={6} value={text} /></label><Button disabled={busy || disabled} onClick={() => { onUse(text); setToken(''); reset() }}>Use in Capture</Button></>}
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  </details>
}

