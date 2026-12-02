import {Link} from 'react-router-dom'
import {CaptureSourceLogo} from '../capture/CaptureSourceLogo'
import {faq,pricingDisclosure} from './landing-content'
import {integrations} from './public-content'
import {trackMarketing,signupUrl} from './marketing-analytics'
import {PricingShowcase} from './PricingShowcase'
export function FAQ({entries=faq}:{entries?:readonly (readonly string[])[]}){return <div className="rs-faq-list public-faq">{entries.map(([question,answer],i)=><details key={question} onToggle={e=>{if(e.currentTarget.open)trackMarketing('faq_open',{question})}}><summary id={'faq-'+i}>{question}<svg className="public-faq-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></summary><p>{answer}</p></details>)}</div>}
export function Pricing({authenticated=false,showNotes=true}:{authenticated?:boolean;showNotes?:boolean}){return <><PricingShowcase authenticated={authenticated}/>{showNotes&&<><p className="rf-pricing-disclosure">{pricingDisclosure}</p><p className="public-pricing-note">Starter, Growth and Business include a 14-day free trial. No card is required to start. If you don’t add a payment method, the trial ends without a charge.</p></>}</>}
export function IntegrationList({authenticated=false}:{authenticated?:boolean}) {
  return <div className="public-integrations">{integrations.map(tool => (
    <article key={tool.id}>
      <div className="public-integration-brand">
        <CaptureSourceLogo provider={tool.id}/>
        <h3>{tool.name}</h3>

      </div>
      <Link className="public-integration-tag" to={authenticated?'/app/settings#connections':signupUrl()}>{authenticated?'Connect':'Get started'}</Link>
      {tool.detail && <p>{tool.detail}</p>}
    </article>
  ))}<article>
    <div className="public-integration-brand"><span className="public-mcp-icon" aria-hidden="true">↗</span><h3>MCP connector</h3></div>
    <Link className="public-integration-tag" to={authenticated?'/app/capture?connect=mcp':signupUrl()}>{authenticated?'Add connector':'Get started'}</Link>
    <p>Add a custom MCP server URL, choose a resource and review it in Capture.</p>
  </article></div>
}
