const assert=require('node:assert/strict');
const {readFile,stat}=require('node:fs/promises');
const {chromium}=require('playwright');

(async()=>{
 const {preview}=await import('vite');
 const server=await preview({preview:{host:'127.0.0.1',port:5174,strictPort:true}});
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})});
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:1440,height:900}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const url of ['https://www.googletagmanager.com/**','https://www.google-analytics.com/**','https://stats.g.doubleclick.net/**']){
   await page.route(url,route=>route.fulfill({status:200,contentType:'application/javascript',body:''}));
  }
  const html=await readFile('dist/index.html','utf8');
  assert.match(html,/<span class="vh-hero-sr">Turn chats into tasks, decisions and handovers\.<\/span>/,'Prerender contains the accessible homepage headline');
  assert.equal((html.match(/<h1\b/g)||[]).length,1,'Homepage has one primary heading');
  assert(html.includes('application/ld+json'),'Structured data is present');
  const video=await stat('public/product/vimbre-demo.mp4');
  assert(video.size>100000,'The approved demo video is present in the public assets');
  await page.goto('http://127.0.0.1:5174/');
  await page.locator('#hero-title .vh-hero-sr').waitFor();
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.locator('#hero-title .vh-hero-sr').textContent(),'Turn chats into tasks, decisions and handovers.');
  assert.equal(await page.title(),'Vimbre | Work Continuity Software');
  assert.equal(await page.getByRole('link',{name:'Log in',exact:true}).first().getAttribute('href'),'/login');
  assert.equal(await page.locator('.vh-hero').getByRole('link',{name:'Start free',exact:true}).getAttribute('href'),'/signup');
  const heroVideo=page.locator('.vh-hero-demo video');
  assert.equal(await heroVideo.locator('source').getAttribute('src'),'/product/vimbre-demo.mp4','The supplied demo video follows the hero copy and CTAs');
  assert(await heroVideo.evaluate(video=>video.controls&&video.playsInline&&video.preload==='metadata'),'Hero demo is user-controlled and does not eagerly load the full video');
  assert.equal(await page.locator('.vh-hero-background-video, .vh-hero-video-scrim').count(),0,'No full-screen background video or overlay remains');
  assert.equal(await page.locator('.vh-hero .vh-hero-demo-wrap').count(),1,'The demo is placed directly after the hero copy and CTAs');
  assert.equal(await page.locator('.vh-hero').getByRole('link',{name:'Watch the demo'}).getAttribute('href'),'#hero-demo-video');
  const heroOrder=await page.locator('.vh-hero').evaluate(el=>Array.from(el.children).map(child=>child.className));
  assert(heroOrder.findIndex(name=>name.includes('vh-hero-grid'))<heroOrder.findIndex(name=>name.includes('vh-hero-demo-wrap')),'Demo appears after hero words, CTAs and trust details');
  const trust=page.locator('.vh-hero-actions-block .vh-note');
  assert.deepEqual(await trust.locator('span').allTextContents(),['Free for up to 3 users','No card required','14-day free trial on paid plans'],'Hero trust details are separate, concise and centered');
  const grant=page.locator('.vh-backed-glass');
  assert.equal(await page.locator('.vh-partners-label').textContent(),'Partners');
  assert.deepEqual(await page.locator('.vh-partners-logos [aria-label]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('aria-label'))),['Anthropic','OpenAI']);
  assert.equal(await page.locator('.vh-partner-elevenlabs img').getAttribute('alt'),'ElevenLabs','ElevenLabs remains represented in the Partners section');

  assert.equal(await page.locator('.story-scene').count(),0,'Removed 3D story scenes stay absent');
  assert.equal(await page.locator('.vh-hero .vgs-object-card').count(),0,'The old industry mockup is absent');
  assert.equal(await page.getByRole('tab',{name:/Agencies|Consulting|Tech/}).count(),0,'The removed industry tabs stay absent');
  const copy=page.locator('.vh-hero-copy-block');
  const bounds=await copy.evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,center:r.left+r.width/2,textAlign:getComputedStyle(el).textAlign}});
  const actionsBounds=await page.locator('.vh-hero-actions-block').evaluate(el=>{const r=el.getBoundingClientRect();return {center:r.left+r.width/2}});
  assert(bounds.width>0&&bounds.left>=0&&bounds.right<=1440,'Hero copy stays inside the desktop viewport');
  assert(Math.abs(bounds.center-720)<2&&Math.abs(actionsBounds.center-720)<2&&bounds.textAlign==='center','Hero copy and actions are centered');
  for(const width of [320,360,390,430,640,768,834,900,1024,1180,1280,1366,1440,1920]){
   await page.setViewportSize({width,height:900});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow at '+width+'px');
   const hero=await page.locator('.vh-hero-copy-block').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right}});
   const bg=await heroVideo.evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width,height:r.height}});
   assert(hero.left>=-1&&hero.right<=width+1,'Hero copy fits at '+width+'px');
   assert(bg.width>0&&bg.left>=-1&&bg.right<=width+1&&bg.height>0,'Demo video remains inside the viewport at '+width+'px');
   const grantBounds=await grant.evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}});
   const grantText=await grant.locator('p').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,whiteSpace:getComputedStyle(el).whiteSpace}});
   assert(grantBounds.left>=-1&&grantBounds.right<=width+1,'ElevenLabs recognition stays inside '+width+'px viewport');
   assert(grantText.left>=grantBounds.left&&grantText.right<=grantBounds.right+1&&grantText.whiteSpace!=='nowrap','Grant recognition text wraps within its glass strip at '+width+'px');
   assert(await page.locator('.vh-hero-actions-block .vh-note span').count()===3,'All three trust details remain visible at '+width+'px');

  }
  assert.equal(await page.locator('#pricing .vp-plans > article').count(),4,'All four pricing plans render');
  const pricing=await page.locator('#pricing').innerText();
  for(const allowance of ['15 AI requests a month, 3 a day','500 AI requests a month, 40 a day','3,000 AI requests a month, 200 a day','15,000 AI requests a month, 1,000 a day']){
   assert(pricing.includes(allowance),'Pricing displays backend allowance: '+allowance);
  }
  assert.equal(await page.locator('.vh-founder-editorial .vh-founder-portrait img').count(),1,'Founder portrait is present');
  assert(!pricing.includes('Normal price')&&!pricing.includes('First month price')&&!pricing.includes('up to'),'Pricing avoids extra price labels and up-to wording');
  assert.equal(await page.locator('#pricing .vp-cta').first().evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)','Pricing CTA text is white and readable');
  assert.equal(await page.locator('.vh-trust-actions .vh-button span').count(),0,'Closing CTA buttons have no decorative arrow symbols');
  assert.equal(await page.locator('footer a[href="/privacy"]').count(),1,'Privacy policy remains linked');
  assert.equal(errors.length,0,JSON.stringify(errors));
  console.log(JSON.stringify({accessibleHero:'passed',demoVideoAsset:'passed',demoNavigation:'passed',pricingAllowances:'passed',founderAndFooter:'passed',responsiveWidths:[320,360,390,430,640,768,834,900,1024,1180,1280,1366,1440,1920],pageErrors:errors}));
 }finally{await browser.close();await server.close();}
})().catch(error=>{console.error(error);process.exit(1)});
