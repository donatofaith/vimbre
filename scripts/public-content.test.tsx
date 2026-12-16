import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {StaticRouter} from 'react-router-dom'
import {LandingPage} from '../src/features/public/LandingPage'
import {PublicPageContent} from '../src/features/public/PublicPage'
import {BlogPage} from '../src/features/public/BlogPage'
import {publicPages} from '../src/features/public/public-content'
import {handoverEditorial} from '../src/features/public/handover-editorial'
import {schema,plans} from '../src/features/public/landing-content'
import {walkthrough} from '../src/features/public/walkthrough.config'
import {homepageFaq,homepageTitle} from '../src/features/public/homepage-content'

it('keeps the new homepage, pricing and review flows consistent',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/"><LandingPage/></StaticRouter>)
 expect(homepageTitle).toContain('Vimbre')
 expect(html.match(/<h1\b/g)).toHaveLength(1)
 expect(html.match(/<h1\b[^>]*>(.*?)<\/h1>/)?.[1]?.replace(/<[^>]*>/g, '')).toBe('Turn meetings into tasks, decisions and handovers.')
 expect(html).toContain('WORK CONTINUITY SOFTWARE')
 expect(html).not.toContain('story-scene-4')
 expect(html).not.toContain('role="tablist" aria-label="Choose your industry"')
 expect(html).toContain('id="product-demo"')
 expect(html).toContain('Try it on your own chat')
 expect(html).toContain('src="/product/vimbre-demo.mp4"')
 expect(html).toContain('Extract this')
 expect(html).not.toContain('id="walkthrough"')
 expect(html).not.toContain('Explore the workspace')
 expect(html).toContain('GitHub integration')
 expect(html).toContain('Microsoft Teams integration')
 expect(html).toContain('Trello integration')
 expect(html).toContain('Slack integration')
 expect(html).toContain('Outlook integration')
 expect(html).toContain('Asana integration')
 expect(html).toContain('More than 250 people?')
 expect(html).toContain('Talk to our team')
 expect(html).not.toContain('Subscriptions bill monthly per company.')
 expect(html).not.toMatch(/most tools|£29 for your whole team/i)
 expect(plans[0].items.filter(item=>item.includes('AI requests'))).toEqual(['15 AI requests per month'])
 expect(html).not.toContain('Gmail integration')
 expect(html).not.toContain('Yahoo Mail integration')
 expect(html).not.toContain('Notion integration')
 expect(html).toContain('vh-trust-actions')
 expect(html).toContain('14 day trial')
 expect(html).not.toMatch(/3-day (free )?trial|7-day (free )?trial/)
 expect(html).toContain('alt="Vimbre logo"')
 expect(html).toContain('An agency campaign board beside a client proposal and colour swatches.')
 expect(html).not.toContain('Drafts are private until you confirm them.')
 expect(html).not.toMatch(/aggregateRating|ratingValue|reviewCount/)
 const daily=plans.map(plan=>plan.items.find(item=>item.includes('AI requests per day')))
 expect(daily).toEqual([undefined,'40 AI requests per day','200 AI requests per day','1,000 AI requests per day','Custom AI requests per day'])
 for(const plan of plans.slice(1)){
  const items=plan.items.join(' ')
  expect(items.indexOf('AI requests per day')).toBeLessThan(items.indexOf('AI requests per month'))
 }
 expect(homepageFaq.length).toBeGreaterThanOrEqual(6)
 const app=schema['@graph'].find(x=>x['@type']==='SoftwareApplication')!
 expect(app.offers?.map(x=>x.name)).toEqual(plans.filter(x=>x.amount!==null).map(x=>x.name))
})
it('renders requested public pages with one H1 and readable static content',()=>{
 for(const path of Object.keys(publicPages)){
  const html=renderToStaticMarkup(<StaticRouter location={path}><PublicPageContent path={path}/></StaticRouter>)
  expect(html.match(/<h1/g)).toHaveLength(1)
  expect(html).not.toContain('Vimbre in brief')
  expect(html.length).toBeGreaterThan(1500)
 }
})
it('links the public walkthrough to the homepage demo and presents MCP on integrations',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/integrations"><PublicPageContent path="/integrations"/></StaticRouter>)
 expect(html).toContain('href="/#product-demo"')
 expect(html).toContain('MCP connector')
 expect(html).toContain('public-integrations-close')
 expect(html).toContain('Try the demo')
 expect(html).not.toContain('Notion, Asana and Yahoo Mail')
})
it('lays out the six article blog index',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/blog"><BlogPage/></StaticRouter>)
 expect(html).toContain('rf-blog-index')
 expect((html.match(/class="rf-blog-card-copy"/g)??[])).toHaveLength(6)
 expect(html).toContain('rf-blog-card-copy')
})
it('keeps the six verified walkthrough steps with two device sizes',()=>{
 expect(walkthrough.map(s=>s.id)).toEqual(['conversations','tasks','decisions','contacts','handovers','week'])
 for(const step of walkthrough){
  expect(step.route).toMatch(/^\/app/)
  expect(step.screenshots.desktop.twoX).toContain('/walkthrough/')
  expect(step.screenshots.mobile.oneX).toContain('mobile')
 }
})

// Keep handover CTAs focused: no old copy explaining free signup or draft privacy.
it('shows only the signup action after the handover steps',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/use-cases/handover"><PublicPageContent path="/use-cases/handover"/></StaticRouter>)
 expect(html).toContain('public-handover-cta')
 expect(html).toContain('Start free')
 expect(html.split('<main id="rs-main">')[1].split('</main>')[0]).not.toContain('No card required</span>')
 expect(html).not.toContain('Drafts are private until you confirm them.')
})
it('keeps the founder portrait and original quote above the calls to action',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/"><LandingPage/></StaticRouter>)
 expect(html).toContain('vh-founder-editorial')
 expect(html).toContain('vh-founder-portrait')
 expect(html).toContain('vh-founder-message')
 expect(html).not.toContain('vh-founder-attribution')
 expect(html).toContain('vh-integration-marquee')
 expect(html).toContain('vh-integration-set-copy')
 expect(html).toContain('A client once asked me when a decision was made')
 expect(html).not.toContain('data-trust-title')
 expect(html).toContain('Keep the work moving.')
})

it('shares the compact footer identity and navigation across public pages and the blog',()=>{
 const publicHtml=renderToStaticMarkup(<StaticRouter location="/integrations"><PublicPageContent path="/integrations"/></StaticRouter>)
 const blogHtml=renderToStaticMarkup(<StaticRouter location="/blog"><BlogPage/></StaticRouter>)
 for(const html of [publicHtml,blogHtml]){
  expect(html).toContain('public-footer-tagline')
  expect(html).toContain('Conversations become work')
  expect(html).toContain('public-footer-links')
  expect(html).toContain('width="115"')
 }
})

it('renders substantial handover guidance and contextual links in server HTML',()=>{
 const words=handoverEditorial.flatMap(([heading,paragraphs])=>[heading,...paragraphs]).join(' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').trim().split(/\s+/).length
 expect(words).toBeGreaterThanOrEqual(1500)
 const html=renderToStaticMarkup(<StaticRouter location="/use-cases/handover"><PublicPageContent path="/use-cases/handover"/></StaticRouter>)
 expect(html).toContain('data-editorial="handover"')
 expect(html).toContain('href="/blog/employee-handover-template"')
 expect(html).toContain('href="https://www.canada.ca/')
 expect(html.match(/<h1\b/g)).toHaveLength(1)
})
