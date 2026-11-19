import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {validateConfiguration,renderMarketing} from '../server/marketing-snippets.mjs'
import {verifyMarketingSection} from '../server/marketing-live-check.mjs'
const fallback=readFileSync('api/generated/llms-base.txt','utf8')
const cfg={defaults:{},pages:{'/':{title:'Confirmed title',description:'Confirmed description',canonical:'https://vimbre.com/'}},robots:'User-agent: *\nAllow: /',llms:'# Vimbre\nApproved description',sitemapExcludes:['/excluded'],snippets:[],verification:[],redirects:[]}
assert.equal(validateConfiguration(cfg).llms,cfg.llms)
assert.throws(()=>validateConfiguration({...cfg,llms:'x'.repeat(24001)}),/llms.txt is too long/)
const html=renderMarketing('<html><head><title>Original</title></head><body>Vimbre</body></html>','/',cfg)
assert.match(html,/<title>Confirmed title<\/title>/)
assert.match(html,/Confirmed description/)
assert.match(html,/rel="canonical" href="https:\/\/vimbre.com\/"/)
const vercel=JSON.parse(readFileSync('vercel.json','utf8'))
assert.ok(vercel.rewrites.some(r=>r.source==='/llms.txt'&&r.destination.includes('/api/public-page')))
assert.match(readFileSync('scripts/stage-marketing-html.mjs','utf8'),/dist\/llms.txt/)
const fake=async url=>{const path=new URL(url).pathname;const body=path==='/'?html:path==='/llms.txt'?cfg.llms:path==='/robots.txt'?cfg.robots:'<urlset></urlset>';return {status:200,text:async()=>body,headers:{get:()=>null}}}
const home=await verifyMarketingSection({section:'SEO',path:'/',configuration:cfg,fetcher:fake})
assert.equal(home.passed,home.total)
const crawlers=await verifyMarketingSection({section:'Crawlers',configuration:cfg,fallbackLlms:fallback,fetcher:fake})
assert.equal(crawlers.passed,crawlers.total)
const stale=await verifyMarketingSection({section:'Crawlers',configuration:{...cfg,llms:'# Not yet live'},fetcher:fake})
assert.ok(stale.checks.some(c=>!c.passed))
console.log('Stage 4 marketing checks passed: homepage SEO, llms.txt, crawler files and mismatches.')
