import {Link} from 'react-router-dom'
import {useCyberPreview} from './use-cyber-preview'
import {discountable,discountedPrice,pounds} from './cyber-campaign'
import {CaptureSourceLogo} from '../capture/CaptureSourceLogo'
import {faq,plans,pricingDisclosure,workspaceAllowanceNote} from './landing-content'
import {integrations} from './public-content'
import {trackMarketing,signupUrl} from './marketing-analytics'
export function FAQ({entries=faq}:{entries?:readonly (readonly string[])[]}){return <div className="rs-faq-list public-faq">{entries.map(([question,answer],i)=><details key={question} onToggle={e=>{if(e.currentTarget.open)trackMarketing('faq_open',{question})}}><summary id={'faq-'+i}>{question}<svg className="public-faq-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></summary><p>{answer}</p></details>)}</div>}
export function Pricing({authenticated=false,showNotes=true}:{authenticated?:boolean;showNotes?:boolean}){const cyber=useCyberPreview();return <><p className="rs-pricing-allowance">{workspaceAllowanceNote}</p><div className="rs-pricing">{plans.map(plan=><article key={plan.name} id={'plan-'+plan.name.toLowerCase()} className={'rs-plan '+(plan.name==='Growth'?'rs-plan-featured':'')}><h3>{plan.name}</h3>{cyber&&plan.amount!==null&&discountable(plan.name)&&<span className="cyber-deal-badge">Cyber Monday offer · 50% OFF</span>}<div className={'rs-plan-price'+(cyber&&plan.amount!==null&&discountable(plan.name)?' cyber-price-stack':'')}>{cyber&&plan.amount!==null&&discountable(plan.name)&&<del className="cyber-price-old">{plan.price}/month</del>}{cyber&&plan.amount!==null&&discountable(plan.name)?<strong>{pounds(discountedPrice(plan.amount))}</strong>:plan.price}{plan.amount!==null&&<span>{cyber&&discountable(plan.name)?'first paid month':'per workspace / month'}</span>}</div>{cyber&&plan.amount!==null&&discountable(plan.name)&&<p className="cyber-price-after">Then {plan.price}/month</p>}<p>{plan.size}</p><p>{plan.positioning}</p><ul>{plan.items.map(item=><li key={item}>{item}</li>)}</ul><Link className="rs-button rs-button-outline" onClick={()=>trackMarketing('cta_click',{location:'pricing'})} to={plan.amount===null?'/#contact':authenticated?'/app/billing?plan='+plan.name.toLowerCase():signupUrl('?plan='+plan.name.toLowerCase())}>{plan.amount===null?'Contact us':'Start free'}</Link></article>)}</div>{showNotes&&<><p className="rf-pricing-disclosure">{pricingDisclosure}</p><p className="public-pricing-note">Starter, Growth and Business include a 14-day free trial. No card is required to start. If you don’t add a payment method, the trial ends without a charge.</p></>}</>}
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
