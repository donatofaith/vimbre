import { Link, useParams } from 'react-router-dom'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'
import { getTool, marketplaceTools, workspaceToolPath } from './registry'
import './marketplace.css'

function ToolStatus({ status }: { status: string }) {
  return <span className="vm-tool-status"><i /> {status.replaceAll('_', ' ')}</span>
}

export function MarketplacePage() {
  return (
    <section className="vw-page vm-marketplace" aria-labelledby="vm-marketplace-title">
      <header className="vm-marketplace-top">
        <div>
          <p className="vm-eyebrow">Workspace extensions</p>
          <h1 id="vm-marketplace-title">Marketplace</h1>
          <p className="vm-intro">Add-on tools that extend your Vimbre workspace. Each one is activated by your workspace admin.</p>
        </div>
        <div className="vm-marketplace-mark" aria-hidden="true"><WorkspaceIcon name="store" /></div>
      </header>

      <div className="vm-marketplace-section-heading">
        <div><h2>Explore tools</h2><p>Review what each add-on is designed to do and what is planned.</p></div>
      </div>

      <div className="vm-tool-list">
        {marketplaceTools.map(tool => (
          <article className="vm-tool-card" key={tool.slug}>
            <div className="vm-tool-art" aria-hidden="true">
              <div className="vm-tool-symbol"><WorkspaceIcon name={tool.icon} /></div>
              <span className="vm-art-ring vm-art-ring-one" /><span className="vm-art-ring vm-art-ring-two" />
              <small>VIMBRE / {tool.category.toUpperCase()}</small>
            </div>
            <div className="vm-tool-content">
              <div className="vm-tool-meta"><span className="vm-tool-category">{tool.category}</span><ToolStatus status={tool.status} /></div>
              <h3>{tool.name}</h3>
              <p>{tool.summary}</p>
              <div className="vm-tool-footer">
                <span className="vm-tool-note">Activation is not available yet</span>
                <Link className="vm-text-link" to={workspaceToolPath(tool.slug)}>View details <WorkspaceIcon name="arrow" /></Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export function SecuritySentinelPage() {
  const { slug = 'security-sentinel' } = useParams()
  const tool = getTool(slug)
  if (!tool) return <section className="vw-page"><h1>Tool not found</h1><Link to="/app/marketplace">Back to Marketplace</Link></section>

  return (
    <section className="vw-page vm-marketplace vm-sentinel" aria-labelledby="vm-sentinel-title">
      <Link className="vm-back-link" to="/app/marketplace"><WorkspaceIcon name="arrow" /> Back to Marketplace</Link>
      <header className="vm-sentinel-hero">
        <div className="vm-tool-symbol vm-tool-symbol-large" aria-hidden="true"><WorkspaceIcon name={tool.icon} /></div>
        <div><p className="vm-eyebrow">{tool.category} / Vimbre add-on</p><h1 id="vm-sentinel-title">{tool.name}</h1><p className="vm-intro">{tool.summary}</p><ToolStatus status={tool.status} /><p className="vm-tool-note">{tool.availabilityNote}</p></div>
      </header>

      <section className="vm-sentinel-section">
        <div className="vm-detail-heading"><span className="vm-eyebrow">The problem</span><h2>Why this tool matters</h2><p>{tool.problem}</p></div>
      </section>

      <section className="vm-sentinel-section">
        <div className="vm-detail-heading"><span className="vm-eyebrow">Planned capabilities</span><h2>What it is designed to do</h2></div>
        <ul className="vm-registry-list">{tool.capabilities.map(item => <li key={item}>{item}</li>)}</ul>
      </section>

      <section className="vm-sentinel-section">
        <div className="vm-detail-heading"><span className="vm-eyebrow">How it works</span><h2>Designed around human review</h2></div>
        <ol className="vm-registry-steps">{tool.howItWorks.map((item, index) => <li key={item}><span>{index + 1}</span><p>{item}</p></li>)}</ol>
      </section>

      <section className="vm-sentinel-section">
        <div className="vm-detail-heading"><span className="vm-eyebrow">Data sources</span><h2>Planned connections</h2></div>
        <div className="vm-source-list">{tool.dataSources.map(source => <div key={source.name}><span>{source.name}</span><small>{source.status === 'not_decided' ? 'Not yet decided' : source.status}</small></div>)}</div>
      </section>

      <section className="vm-sentinel-section">
        <div className="vm-detail-heading"><span className="vm-eyebrow">Access requirements</span><h2>Who can use it</h2></div>
        <ul className="vm-registry-list">{tool.requirements.map(item => <li key={item}>{item}</li>)}</ul>
      </section>
      <div className="vm-sentinel-actions"><span>{tool.availabilityNote}</span><Link className="vm-text-link" to="/app/marketplace">Return to Marketplace</Link></div>
    </section>
  )
}
