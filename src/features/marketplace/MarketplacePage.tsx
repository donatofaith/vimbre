import { Link } from 'react-router-dom'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'
import './marketplace.css'

const sentinelCapabilities = [
  { title: 'Suspicious activity review', description: 'Bring unusual workspace activity together so authorised people can investigate it.' },
  { title: 'Message and email threat signals', description: 'Review potential fraud, impersonation and phishing indicators from connected sources.' },
  { title: 'Human-approved responses', description: 'Receive evidence and recommended next steps. A permitted person decides what happens.' },
]

export function MarketplacePage() {
  return (
    <section className="vw-page vm-marketplace" aria-labelledby="vm-marketplace-title">
      <header className="vm-marketplace-top">
        <div>
          <p className="vm-eyebrow">Workspace extensions</p>
          <h1 id="vm-marketplace-title">Marketplace</h1>
          <p className="vm-intro">Discover focused tools designed to extend your Vimbre workspace. Review each tool before it becomes available to your team.</p>
        </div>
        <div className="vm-marketplace-mark" aria-hidden="true"><WorkspaceIcon name="store" /></div>
      </header>

      <section className="vm-marketplace-overview" aria-label="Marketplace overview">
        <div><span className="vm-overview-label">Tools listed</span><strong>01</strong><small>In the catalogue</small></div>
        <div><span className="vm-overview-label">Available to activate</span><strong>00</strong><small>Release checks required</small></div>
        <div><span className="vm-overview-label">Workspace add-ons</span><strong>00</strong><small>Currently active</small></div>
      </section>

      <div className="vm-marketplace-section-heading">
        <div><h2>Explore tools</h2><p>Tools are listed here as they move through development and release.</p></div>
        <span className="vm-count">01 listing</span>
      </div>

      <article className="vm-tool-card">
        <div className="vm-tool-art" aria-hidden="true">
          <div className="vm-tool-symbol"><WorkspaceIcon name="shield-alert" /></div>
          <span className="vm-art-ring vm-art-ring-one" /><span className="vm-art-ring vm-art-ring-two" />
          <small>VIMBRE / SECURITY</small>
        </div>
        <div className="vm-tool-content">
          <div className="vm-tool-meta"><span className="vm-tool-category">SECURITY</span><span className="vm-tool-status"><i /> In development</span></div>
          <h3>Security Sentinel</h3>
          <p>A security review tool being developed to help identify suspicious activity, potential fraud, impersonation and cyber-threat signals across Vimbre and connected services.</p>
          <ul className="vm-tool-points">
            <li>Review selected workspace and connected-source activity</li>
            <li>Understand why a signal may need attention</li>
            <li>Keep response decisions with authorised people</li>
          </ul>
          <div className="vm-tool-footer">
            <span className="vm-tool-note">Activation is not available yet</span>
            <Link className="vm-text-link" to="/app/tools/security-sentinel">Review tool <WorkspaceIcon name="arrow" /></Link>
          </div>
        </div>
      </article>

      <div className="vm-marketplace-guidance">
        <WorkspaceIcon name="activity" />
        <p><strong>How add-ons will work</strong><span>Workspace owners and authorised admins will manage availability and access. Employees will only see tools that have been activated and assigned to them.</span></p>
      </div>
      <p className="vm-marketplace-footnote">No tool can be activated until its setup, permissions, security and release checks are complete.</p>
    </section>
  )
}

export function SecuritySentinelPage() {
  return (
    <section className="vw-page vm-marketplace vm-sentinel" aria-labelledby="vm-sentinel-title">
      <Link className="vm-back-link" to="/app/marketplace"><WorkspaceIcon name="arrow" /> Back to Marketplace</Link>
      <header className="vm-sentinel-hero">
        <div className="vm-tool-symbol vm-tool-symbol-large" aria-hidden="true"><WorkspaceIcon name="shield-alert" /></div>
        <div><p className="vm-eyebrow">Security / Vimbre add-on</p><h1 id="vm-sentinel-title">Security Sentinel</h1><p className="vm-intro">A security review layer for the conversations, activity and connected services your company chooses to protect.</p><span className="vm-tool-status"><i /> In development · Not available to activate</span></div>
      </header>

      <section className="vm-sentinel-section" aria-labelledby="vm-sentinel-purpose">
        <div className="vm-detail-heading"><span className="vm-eyebrow">Planned capabilities</span><h2 id="vm-sentinel-purpose">Make important signals easier to review.</h2><p>Sentinel is being designed to support investigation and decision-making—not to take action on its own.</p></div>
        <div className="vm-capability-grid">{sentinelCapabilities.map((capability, index) => <article className="vm-capability" key={capability.title}><span className="vm-capability-index">0{index + 1}</span><h3>{capability.title}</h3><p>{capability.description}</p></article>)}</div>
      </section>

      <section className="vm-sentinel-section" aria-labelledby="vm-sentinel-sources">
        <div className="vm-detail-heading"><span className="vm-eyebrow">Planned connections</span><h2 id="vm-sentinel-sources">Protection sources</h2><p>Only sources explicitly selected and authorised by the company are intended to be included.</p></div>
        <div className="vm-source-list"><div><span>Vimbre</span><small>Workspace activity and selected conversations</small></div><div><span>Slack</span><small>Authorised workspaces and selected sources</small></div><div><span>Email</span><small>Provider and scope to be confirmed before release</small></div></div>
      </section>

      <section className="vm-review-policy"><WorkspaceIcon name="checklist" /><div><h2>Human review stays in control</h2><p>Sentinel is being designed to detect, explain and recommend. It will not automatically block users, delete messages or take enforcement action. An authorised person must review and approve any response.</p></div></section>
      <div className="vm-sentinel-actions"><span>Pricing, setup and activation will be published after release checks.</span><Link className="vm-text-link" to="/app/marketplace">Return to Marketplace</Link></div>
    </section>
  )
}
