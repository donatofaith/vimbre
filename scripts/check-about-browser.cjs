const assert=require('node:assert/strict')
const {mkdir}=require('node:fs/promises')
const {chromium}=require('playwright')

;(async()=>{
  const {preview}=await import('vite')
  const host='127.0.0.1',port=5176,base=`http://${host}:${port}`
  const screenshotDir=process.env.ABOUT_SCREENSHOT_DIR||'/tmp/vimbre-about-screens'
  const server=await preview({preview:{host,port,strictPort:true}})
  let browser
  try{
    await mkdir(screenshotDir,{recursive:true})
    browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})})
    for(const width of [390,1440]){
      const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce'})
      const page=await context.newPage(),errors=[]
      page.on('pageerror',error=>errors.push(error.message))
      await page.goto(base+'/about',{waitUntil:'networkidle'})
      await page.getByRole('heading',{name:"The reasoning behind work shouldn't disappear."}).waitFor()
      await page.locator('#vimbre-boot').waitFor({state:'detached'})
      assert.equal(await page.locator('.vabout > section').count(),9,'About has nine ordered sections')
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),`No horizontal scroll at ${width}px`)
      assert.equal(await page.locator('.vabout-product-live img').count(),0,'Product examples use live components, not screenshots')
      assert.equal(await page.locator('.vabout-story img[loading="lazy"][width][height]').count(),1,'Founder image is sized and lazy-loaded')
      const hrefs=await page.locator('a[href]').evaluateAll(links=>[...new Set(links.map(link=>link.getAttribute('href')).filter(Boolean))])
      for(const href of hrefs){
        if(href.startsWith('mailto:')){assert.match(href,/^mailto:[^@\s]+@[^@\s]+$/);continue}
        const url=new URL(href,base)
        if(url.origin!==base){assert(['http:','https:'].includes(url.protocol),`Valid external link: ${href}`);continue}
        const response=await context.request.get(url.href)
        assert(response.ok(),`Internal link resolves: ${href} (${response.status()})`)
      }
      assert.deepEqual(errors,[],'No page errors')
      await page.screenshot({path:`${screenshotDir}/about-${width}.png`,fullPage:true})
      await context.close()
      console.log(`About passed at ${width}px`)
    }
  }finally{
    await browser?.close()
    await server.close()
  }
})().catch(error=>{console.error(error);process.exitCode=1})
