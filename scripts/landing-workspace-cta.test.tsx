import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {StaticRouter} from 'react-router-dom'
import {LandingPage} from '../src/features/public/LandingPage'

it('keeps the original demo and gives signed-in users professional workspace actions',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/"><LandingPage authenticated/></StaticRouter>)
 expect(html).toContain('Open workspace')
 expect(html).toContain('vh-trust-actions')
 expect(html).toContain('href="/app"')
 expect(html).not.toContain('id="walkthrough"')
 expect(html).toContain('role="tablist" aria-label="Choose your industry"')
 expect(html).toContain('id="product-demo"')
 expect(html).toContain('href="/app/capture?connect=mcp"')
 expect(html).toContain('href="/app/settings#connections"')
 expect(html).not.toContain('href="/tour"')
})
it('keeps login and free signup visible for unauthenticated visitors',()=>{
 const html=renderToStaticMarkup(<StaticRouter location="/"><LandingPage/></StaticRouter>)
 const header=html.slice(html.indexOf('<header'),html.indexOf('</header>'))
 expect(header.match(/>Log in</g)).toHaveLength(1)
 expect(header.match(/>Start free</g)).toHaveLength(1)
 expect(header).toContain('href="/login"')
 expect(html).toContain('href="/signup?plan=free"')
 expect(html).toContain('Start 7-day trial')
 expect(html).toContain('7 days free · Card required')
 expect(html).toContain('No card required for Free.')
})
