import { Link } from 'react-router-dom'
import { BrandLogo } from '../../components/ui/BrandLogo'
import './public-tools.css'

const capabilities = [
  {
    number: '01',
    title: 'Spot unusual signals',
    description: 'Bring potential fraud, impersonation and suspicious activity into a clearer review process.',
  },
  {
    number: '02',
    title: 'Understand the context',
    description: 'Give authorised reviewers a place to examine why something was flagged before deciding what to do.',
  },
  {
    number: '03',
    title: 'Keep people in control',
    description: 'Recommendations support the team. Any response remains subject to an authorised person’s approval.',
  },
]

export function PublicToolsPage({ sentinel = false }: { sentinel?: boolean }) {
  return (
    <main className="vt-page">
      <section className="vt-hero">
        <div className="vt-container">
          <div className="vt-breadcrumb"><Link to="/">Vimbre</Link><span>/</span><Link to="/tools">Tools</Link>{sentinel && <><span>/</span><span>Security Sentinel</span></>}</div>
          <div className="vt-hero-grid">
            <div className="vt-hero-copy">
              <span className="vt-kicker">{sentinel ? 'Security · Vimbre add-on' : 'The Vimbre tools collection'}</span>
              <h1>{sentinel ? <>A clearer view of the risks around your work.</> : <>More capability.<br/><em>One connected workspace.</em></>}</h1>
              <p>{sentinel
                ? 'Security Sentinel is being developed to help teams identify and review potential fraud, impersonation and cyber-threat signals across the work they choose to protect.'
                : 'Extend Vimbre with focused tools built to support the way your organisation works. Each add-on is designed to fit into your workspace, permissions and processes.'}</p>
              <div className="vt-hero-actions">
                {sentinel
                  ? <Link className="vt-button" to="/tools">Explore all tools <span aria-hidden="true">→</span></Link>
                  : <a className="vt-button" href="#available-tools">Explore tools <span aria-hidden="true">↓</span></a>}
                <Link className="vt-secondary-link" to="/">Back to Vimbre <span aria-hidden="true">↗</span></Link>
              </div>
              <div className="vt-trust-note"><span className="vt-status-dot" /> Built to work within Vimbre’s access and permission model</div>
            </div>
            <div className="vt-hero-visual" aria-label="Illustration of a Vimbre security review interface">
              <div className="vt-window">
                <div className="vt-window-top"><span className="vt-window-brand"><BrandLogo /></span><span className="vt-window-label">SECURITY OVERVIEW</span><span className="vt-window-avatar">A</span></div>
                <div className="vt-window-body">
                  <div className="vt-window-heading"><div><small>WORKSPACE SECURITY</small><strong>Review centre</strong></div><span className="vt-demo-tag">Illustrative preview</span></div>
                  <div className="vt-signal-card"><span className="vt-signal-icon">!</span><div><small>REVIEW SIGNAL</small><strong>Unusual activity pattern</strong><p>Requires an authorised review</p></div><span className="vt-signal-arrow">↗</span></div>
                  <div className="vt-review-row"><span className="vt-review-line" /><span><b>Context gathered</b><small>Supporting information organised</small></span><span className="vt-review-check">✓</span></div>
                  <div className="vt-review-row"><span className="vt-review-line" /><span><b>Human review</b><small>Decision remains with your team</small></span><span className="vt-review-pending">Pending</span></div>
                  <div className="vt-window-footer"><span>Vimbre · Connected work</span><span>Preview concept</span></div>
                </div>
              </div>
              <div className="vt-visual-caption"><span /> Designed around clarity, context and control.</div>
            </div>
          </div>
        </div>
      </section>

      {sentinel ? (
        <>
          <section className="vt-section vt-container">
            <div className="vt-section-heading"><span className="vt-kicker">What it is being built to do</span><h2>Make important signals easier to review.</h2><p>Security Sentinel is planned as a review layer—not an automatic enforcement system.</p></div>
            <div className="vt-capability-grid">{capabilities.map(item => <article className="vt-capability" key={item.number}><span>{item.number}</span><h3>{item.title}</h3><p>{item.description}</p></article>)}</div>
          </section>
          <section className="vt-control-band"><div className="vt-container vt-control-inner"><div className="vt-control-icon">✓</div><div><span className="vt-kicker">Human oversight by design</span><h2>Your team stays in control.</h2><p>Sentinel is being designed to detect, explain and recommend. It will not independently block users, delete messages or take enforcement action. An authorised person must review and approve a response.</p></div></div></section>
          <section className="vt-container vt-bottom-cta"><div><span className="vt-kicker">Coming to Vimbre</span><h2>Security that supports better decisions.</h2><p>Activation details will be shared when Security Sentinel is ready for release.</p></div><Link className="vt-button" to="/tools">View all tools <span aria-hidden="true">→</span></Link></section>
        </>
      ) : (
        <section className="vt-section vt-container" id="available-tools">
          <div className="vt-section-heading vt-list-heading"><div><span className="vt-kicker">Explore the collection</span><h2>Tools for the work that matters.</h2><p>Focused add-ons, designed to work as part of your Vimbre environment.</p></div><span className="vt-count">01 tool in development</span></div>
          <article className="vt-product-card">
            <div className="vt-product-art"><div className="vt-shield">✳</div><span className="vt-art-orbit vt-orbit-one" /><span className="vt-art-orbit vt-orbit-two" /><span className="vt-art-caption">VIMBRE / SECURITY</span></div>
            <div className="vt-product-copy"><div className="vt-product-meta"><span>SECURITY</span><span className="vt-product-status"><i /> In development</span></div><h3>Security Sentinel</h3><p>Help your organisation review suspicious activity, potential fraud, impersonation and cyber-threat signals across Vimbre and connected services.</p><ul><li>Potential threat and fraud signals</li><li>Context for authorised human review</li><li>Recommendations without automatic enforcement</li></ul><Link className="vt-text-link" to="/tools/security-sentinel">Explore Security Sentinel <span aria-hidden="true">→</span></Link></div>
          </article>
          <div className="vt-coming-note"><span>More tools are being planned.</span><p>New add-ons will appear here as they move through development and release checks.</p></div>
        </section>
      )}
    </main>
  )
}
