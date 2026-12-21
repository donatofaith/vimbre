import { Link } from 'react-router-dom'
import './public-polish.css'

export function PublicToolsPage({ sentinel = false }: { sentinel?: boolean }) {
  return <main className="rs-container" style={{ maxWidth: 1040, paddingTop: 72, paddingBottom: 88 }}>
    <p className="rs-eyebrow">Vimbre tools</p>
    <h1>{sentinel ? 'Security Sentinel' : 'Tools that extend your Vimbre workspace'}</h1>
    <p style={{ maxWidth: 680, lineHeight: 1.75 }}>
      {sentinel
        ? 'Security Sentinel is being developed to help organisations review suspicious activity, potential fraud, impersonation and cyber-threat signals across Vimbre and connected services.'
        : 'Explore focused add-ons designed to extend how your organisation protects, understands and manages its work.'}
    </p>
    <section style={{ marginTop: 36, padding: 28, border: '1px solid var(--rs-border, #dfe6ed)', borderRadius: 14 }}>
      <p>SECURITY</p>
      <h2>Security Sentinel</h2>
      <p style={{ maxWidth: 650, lineHeight: 1.7 }}>Review potential threats and suspicious activity, understand why an alert was raised, and keep response decisions with authorised people.</p>
      <p><strong>In development</strong> · Activation is not available yet.</p>
      {!sentinel && <Link to="/tools/security-sentinel">Explore Security Sentinel</Link>}
    </section>
    <p style={{ marginTop: 28 }}><Link to="/">Back to Vimbre home</Link></p>
  </main>
}
