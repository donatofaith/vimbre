import { Link } from 'react-router-dom'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'
import './marketplace.css'

const sentinelCapabilities = [
  {
    title: 'Suspicious activity review',
    description: 'Bring unusual workspace activity together so authorised people can investigate it.',
  },
  {
    title: 'Message and email threat signals',
    description: 'Review potential fraud, impersonation and phishing indicators from connected sources.',
  },
  {
    title: 'Human-approved responses',
    description: 'Receive evidence and recommended next steps. A permitted person decides what happens.',
  },
]

export function MarketplacePage() {
  return (
    <section className="vw-page vm-marketplace" aria-labelledby="vm-marketplace-title">
      <header className="vm-marketplace-heading">
        <div>
          <p className="vm-eyebrow">Vimbre tools</p>
          <h1 id="vm-marketplace-title">Marketplace</h1>
          <p className="vm-intro">
            Add focused capabilities to your Vimbre workspace. Each tool has its own purpose,
            access rules and setup.
          </p>
        </div>
        <div className="vm-marketplace-mark" aria-hidden="true">
          <WorkspaceIcon name="store" />
        </div>
      </header>

      <div className="vm-marketplace-section-heading">
        <div>
          <h2>Available tools</h2>
          <p>Explore the first tool being prepared for the Vimbre Marketplace.</p>
        </div>
        <span className="vm-count">1 listing</span>
      </div>

      <article className="vm-tool-card">
        <div className="vm-tool-symbol" aria-hidden="true">
          <WorkspaceIcon name="shield-alert" />
        </div>
        <div className="vm-tool-content">
          <div className="vm-tool-meta">
            <span className="vm-tool-category">Security</span>
            <span className="vm-tool-status">In development</span>
          </div>
          <h3>Security Sentinel</h3>
          <p>
            A security review tool for identifying suspicious activity, potential fraud,
            impersonation and cyber-threat signals across Vimbre and connected services.
          </p>
          <ul className="vm-tool-points">
            <li>Review workspace and connected-source activity</li>
            <li>Understand why an alert was raised</li>
            <li>Keep response decisions with authorised people</li>
          </ul>
          <div className="vm-tool-footer">
            <span className="vm-tool-note">Not available to activate yet</span>
            <Link className="vm-text-link" to="/app/tools/security-sentinel">
              View tool details <WorkspaceIcon name="arrow" />
            </Link>
          </div>
        </div>
      </article>

      <p className="vm-marketplace-footnote">
        Only tools that have completed setup and release checks will be offered for activation.
      </p>
    </section>
  )
}

export function SecuritySentinelPage() {
  return (
    <section className="vw-page vm-marketplace vm-sentinel" aria-labelledby="vm-sentinel-title">
      <Link className="vm-back-link" to="/app/marketplace">
        <WorkspaceIcon name="arrow" /> Back to Marketplace
      </Link>

      <header className="vm-sentinel-hero">
        <div className="vm-tool-symbol vm-tool-symbol-large" aria-hidden="true">
          <WorkspaceIcon name="shield-alert" />
        </div>
        <div>
          <p className="vm-eyebrow">Security tool</p>
          <h1 id="vm-sentinel-title">Security Sentinel</h1>
          <p className="vm-intro">
            A security review layer for the conversations, activity and connected services
            your company chooses to protect.
          </p>
          <span className="vm-tool-status">In development · Activation is not available</span>
        </div>
      </header>

      <section className="vm-sentinel-section" aria-labelledby="vm-sentinel-purpose">
        <h2 id="vm-sentinel-purpose">What it is being built to do</h2>
        <div className="vm-capability-grid">
          {sentinelCapabilities.map((capability, index) => (
            <article className="vm-capability" key={capability.title}>
              <span className="vm-capability-index">0{index + 1}</span>
              <h3>{capability.title}</h3>
              <p>{capability.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="vm-sentinel-section" aria-labelledby="vm-sentinel-sources">
        <h2 id="vm-sentinel-sources">Planned protection sources</h2>
        <div className="vm-source-list">
          <div><span>Vimbre</span><small>Workspace activity and explicitly selected Vimbre conversations</small></div>
          <div><span>Slack</span><small>Authorised workspaces and sources connected by the company</small></div>
          <div><span>Email</span><small>The email provider connected and approved by the company</small></div>
        </div>
      </section>

      <section className="vm-review-policy">
        <WorkspaceIcon name="checklist" />
        <div>
          <h2>Human review stays in control</h2>
          <p>
            Sentinel is being designed to detect, explain and recommend. It will not automatically
            block users, delete messages or take enforcement action. An authorised person must
            review and approve any response.
          </p>
        </div>
      </section>

      <div className="vm-sentinel-actions">
        <span>Activation and pricing will appear here after the tool passes its release checks.</span>
        <Link className="vm-text-link" to="/app/marketplace">Return to Marketplace</Link>
      </div>
    </section>
  )
}
