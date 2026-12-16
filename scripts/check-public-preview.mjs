import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile,mkdir} from 'node:fs/promises'
const base=process.env.PUBLIC_PREVIEW_URL;if(!base)throw Error('Set PUBLIC_PREVIEW_URL to the review build.')
const paths=['/','/pricing','/faq','/how-it-works','/integrations','/use-cases/handover','/use-cases/decisions','/use-cases/workday-planner','/for-individuals','/for-founders','/for-companies','/tour','/login','/signup']
const widths=[320,390,768,1024,1440,1920]
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})})
await mkdir('/tmp/vimbre-public-screens',{recursive:true})
try {
 for(const width of widths){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  for(const path of paths){
   await page.goto(base+path)
   await page.locator('h1').waitFor()
   await page.locator('#vimbre-boot').waitFor({state:'detached'})
   assert.equal(await page.locator('h1').count(),1,path)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow '+path+' '+width)
   assert.equal(await page.locator('img:not([alt])').count(),0,'Image missing alt')
   assert(await page.title(),'Missing title')
   await page.screenshot({path:'/tmp/vimbre-public-screens/'+width+'-'+(path.replaceAll('/','-')||'home')+'.png'})
   if(path==='/'){
    const header=page.locator('.rs-header')
    assert.equal(await header.getByRole('link',{name:'Log in',exact:true}).count(),1)
    assert.equal(await header.getByRole('link',{name:'Start free',exact:true}).count(),1)
    assert.equal(await page.locator('.vh-hero-centred').count(),1,'Centred hero layout is present')
    assert.equal(await page.locator('.vh-hero-video-player source').getAttribute('src'),'/product/vimbre-demo.mp4','Hero demo video is present')
    for (const selector of ['.vh-hero-copy-block','.vh-hero-actions-block','.vh-hero-media-wrap']) {
     const alignment=await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,center:r.left+r.width/2}})
     assert(Math.abs(alignment.center-innerWidth/2)<=2,selector+' is horizontally centred at '+width+'px')
    }
    assert.equal(await page.locator('.vh-hero-actions-block .vh-actions .vh-button').count(),2,'Both hero actions are visible')
    assert.equal(await page.locator('.vh-hero-video').count(),1,'Hero video is visible')
   }
  }
  assert.deepEqual(errors,[]);await context.close();console.log('Passed '+width+'px')
 }
 const context=await browser.newContext({javaScriptEnabled:false}),page=await context.newPage()
 for(const path of paths.filter(p=>!['/login','/signup'].includes(p))){
  await page.goto(base+path);assert.equal(await page.locator('h1').count(),1,'No-JS heading '+path);assert(await page.locator('main').innerText(),'No-JS text '+path)
 }
 await context.close()
 const html=await readFile('dist/index.html','utf8')
 const all=Array.from(html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)).map(x=>JSON.parse(x[1]))
 assert(all.length>0,'Structured data exists')
 assert(all.some(x=>x['@graph']?.some(item=>item['@type']==='SoftwareApplication')),'Software schema exists')
 console.log('No-JS public content and structured data passed')
}finally{await browser.close()}
