import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BrandLogo } from '../../components/ui/BrandLogo'
import { WorkspaceIcon } from '../../components/ui/WorkspaceIcon'
import { getTool, marketplaceCategories, marketplaceTools, publicToolPath } from '../marketplace/registry'
import './public-tools.css'

export function PublicMarketplacePage() {
  const { slug } = useParams()
  const tool = slug ? getTool(slug) : undefined
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All categories')
  const filteredTools = useMemo(() => marketplaceTools.filter(item => {
    const query = search.trim().toLowerCase()
    const matchesQuery = !query || [item.name, item.category, item.summary].some(value => value.toLowerCase().includes(query))
    return matchesQuery && (category === 'All categories' || item.category === category)
  }), [search, category])

  if (slug && !tool) {
    return <main className="vt-page"><section className="vt-section vt-container"><div className="vt-breadcrumb"><Link to="/">Vimbre</Link><span>/</span><Link to="/marketplace">Marketplace</Link></div><h1>Tool not found</h1><p>This Marketplace listing does not exist.</p><Link className="vt-button" to="/marketplace">Back to Marketplace</Link></section></main>
  }

  return (
    <main className="vt-page">
      <section className="vt-hero">
        <div className="vt-container">
          <div className="vt-breadcrumb"><Link to="/">Vimbre</Link><span>/</span>{tool ? <><Link to="/marketplace">Marketplace</Link><span>/</span><span>{tool.name}</span></> : <span>Marketplace</span>}</div>
          <div className="vt-hero-grid">
            <div className="vt-hero-copy">
              <span className="vt-kicker">{tool ? tool.category : 'Vimbre Marketplace'}</span>
              <h1>{tool ? tool.name : <>Marketplace</>}</h1>
              <p>{tool ? tool.summary : 'Add-on tools that extend your Vimbre workspace. Each one is activated by your workspace admin.'}</p>
              {!tool && <div className="vt-hero-actions"><a className="vt-button" href="#available-tools">Explore tools <span aria-hidden="true">↓</span></a><Link className="vt-secondary-link" to="/">Back to Vimbre <span aria-hidden="true">↗</span></Link></div>}
              {tool && <p className="vt-availability">{tool.availabilityNote}</p>}
            </div>
            <div className="vt-hero-visual vt-marketplace-visual" aria-label="Vimbre Marketplace">
              <div className="vt-marketplace-visual-card"><BrandLogo /><div className="vt-marketplace-visual-icon"><WorkspaceIcon name={tool?.icon ?? 'store'} /></div><strong>{tool?.name ?? 'Marketplace'}</strong><span>{tool ? tool.category : 'Workspace add-ons'}</span></div>
            </div>
          </div>
        </div>
      </section>

      {tool ? (
        <section className="vt-section vt-container vt-public-tool-detail">
          <div className="vt-section-heading"><span className="vt-kicker">The problem</span><h2>Why this tool matters</h2><p>{tool.problem}</p></div>
          <div className="vt-detail-block"><h2>What it is designed to do</h2><ul>{tool.capabilities.map(item=><li key={item}>{item}</li>)}</ul></div>
          <div className="vt-detail-block"><h2>How it works</h2><ol>{tool.howItWorks.map(item=><li key={item}>{item}</li>)}</ol></div>
          <div className="vt-detail-block"><h2>Data sources</h2><ul>{tool.dataSources.map(item=><li key={item.name}>{item.name} — {item.status === 'not_decided' ? 'Not yet decided' : item.status}</li>)}</ul></div>
          <div className="vt-detail-block"><h2>Access requirements</h2><ul>{tool.requirements.map(item=><li key={item}>{item}</li>)}</ul></div>
          <p className="vt-availability">{tool.availabilityNote}</p>
          <Link className="vt-secondary-link" to="/marketplace">← Back to Marketplace</Link>
        </section>
      ) : (
        <section className="vt-section vt-container" id="available-tools">
          <div className="vt-section-heading"><span className="vt-kicker">Explore the collection</span><h2>Tools for the work that matters.</h2></div>
          <div className="vt-marketplace-filters">
            <label>Search tools<input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search by name or description" /></label>
            <label>Category<select value={category} onChange={event=>setCategory(event.target.value)}><option>All categories</option>{marketplaceCategories.map(item=><option key={item}>{item}</option>)}</select></label>
          </div>
          {filteredTools.length ? <div className="vt-public-tool-list">
            {filteredTools.map(item=><article className="vt-product-card" key={item.slug}>
              <div className="vt-product-art"><div className="vt-shield"><WorkspaceIcon name={item.icon}/></div><span className="vt-art-orbit vt-orbit-one"/><span className="vt-art-orbit vt-orbit-two"/><span className="vt-art-caption">VIMBRE / {item.category.toUpperCase()}</span></div>
              <div className="vt-product-copy"><div className="vt-product-meta"><span>{item.category}</span><span className="vt-product-status"><i/> {item.status.replaceAll('_',' ')}</span></div><h3>{item.name}</h3><p>{item.summary}</p><Link className="vt-text-link" to={publicToolPath(item.slug)}>View details <span aria-hidden="true">→</span></Link></div>
            </article>)}
          </div> : <p className="vt-empty-state">No tools match your search. Try another name or category.</p>}
        </section>
      )}
    </main>
  )
}
