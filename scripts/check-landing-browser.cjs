const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {chromium}=require('playwright');

(async()=>{
 const {preview}=await import('vite');
 const server=await preview({preview:{host:'127.0.0.1',port:5174,strictPort:true}});
 let browser;
 try {
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{})});
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:1440,height:900}});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  for(const url of ['https://www.googletagmanager.com/**','https://www.google-analytics.com/**','https://stats.g.doubleclick.net/**']){
   await page.route(url,route=>route.fulfill({status:200,contentType:'application/javascript',body:''}));
  }
  const html=await readFile('dist/index.html','utf8');
  assert(html.includes('Your tools track the what. Vimbre keeps the why.'),'Prerendered homepage matches the current headline');
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert(html.includes('application/ld+json'),'Structured data included');
  await page.goto('http://127.0.0.1:5174/');
  const heading=page.getByRole('heading',{name:'Your tools track the what. Vimbre keeps the why.'});
  await heading.waitFor();
  assert.equal(await page.locator('h1').count(),1);
  assert.match(await page.title(),/Vimbre/);
  assert.equal(await page.getByRole('link',{name:'Log in',exact:true}).first().getAttribute('href'),'/login');
  assert.equal(await page.locator('.vh-hero').getByRole('link',{name:'Start free',exact:true}).getAttribute('href'),'/signup');
  assert.equal(await page.locator('.story-scene').count(),0,'Unapproved illustrated story is absent');
  assert.equal(await page.locator('.vh-hero .vgs-card').count(),3,'Three live glass cards follow the hero copy');
  assert.equal(await page.locator('.vh-hero img').count(),0);
  const heroTabs=page.locator('.vh-hero').getByRole('tab');
  assert.deepEqual(await heroTabs.allTextContents(),['Agencies','Consulting','Tech','Recruitment','Real Estate','Non-profits','Individuals']);
  await heroTabs.first().press('ArrowRight');
  assert.equal(await heroTabs.nth(1).getAttribute('aria-selected'),'true');
  assert((await page.locator('.vgs-sr').textContent()).includes('the client signed off the deliverables.'));
  assert.equal(await page.locator('.vh-hero .vh-note').textContent(),'No credit card required, start free');
  assert(html.includes('Keep the agreed retainer'),'Agencies story is prerendered');
  assert.equal(await page.locator('.vgs-caption[data-current="true"]').textContent(),'Someone’s away? The handover shows what comes first, and why.');
  assert.equal(await page.locator('.vh-integration-set:first-child .vc-source-logo').count(),6,'Six supported built-in providers have coloured logos');
  assert.equal(await page.locator('.vh-integration-set-copy a').count(),0,'The visual duplicate cannot capture focus or clicks');
  assert.equal(await page.locator('.vh-integration-marquee').count(),1,'One continuous logo marquee');
  for (const name of ['Microsoft Teams','Trello','Slack','Outlook','GitHub','Asana']) assert.equal(await page.locator('.vh-integration-row').getByRole('link',{name:name+' integration'}).count(),1);
  assert.equal(await page.locator('.vh-integration-row').getByText('Notion').count(),0);
  assert.equal(await page.locator('.vh-integration-row').getByText('Yahoo Mail').count(),0);
  assert.equal(await page.locator('.vh-integration-row').getByRole('link',{name:'MCP connector'}).getAttribute('href'),'/signup');
  assert.equal(await page.locator('.vh-integration-row').getByRole('link',{name:'MCP connector'}).count(),1);
  assert.equal(await page.locator('#walkthrough').count(),0,'Removed the unapproved workspace walkthrough');
  assert.equal(await page.getByText('Explore the workspace').count(),0);
  assert.equal(await page.locator('.vh-trust-actions .vh-button').count(),2,'Mid-page CTAs are styled as buttons');
  assert.equal(await page.locator('.vh-founder-editorial .vh-founder-portrait img').count(),1,'Founder image leads the editorial story');
  assert.equal(await page.locator('.vh-founder-editorial .vh-founder-message blockquote').count(),1,'Founder quote is separate from privacy details');
  assert.equal(await page.locator('.vh-founder-attribution').count(),0,'Founder name is shown only on the portrait');
  assert.equal(await page.locator('.vh-data-trust li').count(),5,'All five original data statements remain');
  assert.equal(await page.locator('.vh-enterprise').getByRole('link',{name:'Talk to our team'}).getAttribute('href'),'mailto:hello@vimbre.com?subject=Vimbre%20Enterprise');
  assert.equal(await page.locator('#pricing .vh-note').count(),3,'The pricing section only shows brief trial notes inside paid cards');
  assert.equal(await page.locator('#integrations + #product .vh-three .vh-card').count(),3,'All three scenario cards follow the tools strip');
  assert.equal(await page.locator('#product .vh-three .vh-card').first().getByText('Monday, 9am.',{exact:false}).count(),1);
  assert.equal(await page.locator('#product').getByRole('heading',{name:'Every tool you use stores the task. None of them stores the reason.'}).count(),1);
  assert.equal(await page.locator('#product .vh-comparison > .vh-card').count(),2);
  assert.equal(await page.getByText('Your team already said all of this.',{exact:false}).count(),0);
  assert.equal(await page.locator('#product + #how-it-works').count(),1,'How it works follows the comparison section');
  assert.equal(await page.locator('#how-it-works .hiw-step').count(),3,'Three live steps retained');
  assert.equal(await page.locator('#how-it-works img').count(),0,'Scenes render as HTML');
  assert.equal(await page.locator('#how-it-works .hiw-mobile-scene:visible').count(),3,'Reduced motion shows all scenes');
  assert.equal(await page.locator('#pricing .vh-pricing article[data-popular="true"]').count(),1,'One recommended plan remains');

  const demo=page.locator('#product-demo');
  const industries=demo.getByRole('tablist',{name:'Choose an example'}).getByRole('tab');
  assert.deepEqual(await industries.allTextContents(),['Agencies','Consulting','Tech','Recruitment','Real Estate','Non-profits','Individuals']);
  await industries.first().press('ArrowRight');
  assert.equal(await industries.nth(1).getAttribute('aria-selected'),'true');
  assert((await demo.locator('.sample-messages').textContent()).includes('the client signed off the deliverables.'));
  await demo.getByRole('button',{name:'Extract this'}).click();
  await demo.getByRole('heading',{name:'Handover draft'}).waitFor();
  assert.equal(await demo.locator('[aria-live="polite"] .vgs-row').count(),3);
  assert.equal(await demo.getByRole('link',{name:'Start free'}).getAttribute('href'),'/signup');
  await demo.getByRole('button',{name:'Try again'}).click();
  assert(await demo.getByRole('button',{name:'Extract this'}).evaluate(el=>document.activeElement===el));
  assert.equal(await industries.nth(1).getAttribute('aria-selected'),'true');
  const plans=page.locator('.vh-pricing > article');
  assert.equal(await plans.count(),4);
  assert((await plans.first().locator('li').allInnerTexts()).includes('3 AI requests per day'));
  assert((await plans.first().locator('li').allInnerTexts()).includes('15 AI requests per month'));
  assert.equal(await plans.nth(1).getByRole('link',{name:'Start 7-day trial'}).getAttribute('href'),'/signup?plan=starter');
  assert((await page.locator('#pricing').innerText()).includes('7-day trial'));
  for(const width of [320,360,390,430,640,768,834,1024,1440,1920]){
   await page.setViewportSize({width,height:900});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow at '+width);
   const closing=await page.locator('.vh-closing h2').evaluate(element=>({center:element.getBoundingClientRect().x+element.getBoundingClientRect().width/2,alignment:getComputedStyle(element).textAlign}));
   assert(Math.abs(closing.center-width/2)<4&&closing.alignment==='center','Closing headline centered at '+width);
   const order=await plans.evaluateAll(cards=>cards.map(card=>({name:card.querySelector('h3').textContent,r:card.getBoundingClientRect()})).sort((a,b)=>Math.abs(a.r.y-b.r.y)>2?a.r.y-b.r.y:a.r.x-b.r.x).map(card=>card.name));
   assert.deepEqual(order,['Free','Starter','Growth','Business']);
   if (width === 360 || width === 390) {
    await page.evaluate(()=>document.fonts.ready);
    const tabsFit=await heroTabs.evaluateAll(tabs=>tabs.every(tab=>{
     const text=document.createRange();
     text.selectNodeContents(tab);
     const label=text.getBoundingClientRect(),button=tab.getBoundingClientRect();
     return text.getClientRects().length===1 && label.left>=button.left-1 && label.right<=button.right+1;
    }));
    assert(tabsFit,'Hero tab labels fit on one line at '+width+'px');
   }
   if (width <= 767) {
    const login=page.locator('.rs-header .rs-login');
    assert(await login.isVisible(),'Log in must be visible at '+width+'px');
    assert.equal(await login.getAttribute('href'),'/login');
    const actions=await page.locator('.rs-header .rs-brand, .rs-header .rs-login, .rs-header .rs-header-cta, .rs-header .rs-menu').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {x:r.x,right:r.right,width:r.width};}));
    assert(actions.every(a=>a.x>=-1&&a.right<=width+1),'Header fits at '+width+'px');
    assert(actions.every((a,i)=>i===0||a.x>=actions[i-1].right-1),'Header links do not overlap at '+width+'px');
   }
  }
  await page.setViewportSize({width:390,height:844});
  const menu=page.locator('.rs-menu');
  await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');
  await page.waitForFunction(()=>typeof window.gtag==='function');
  const defaults=await page.evaluate(()=>{const command=window.dataLayer.find(item=>item[0]==='consent'&&item[1]==='default');return command?.[2]&&Object.fromEntries(['analytics_storage','ad_storage','ad_user_data','ad_personalization'].map(key=>[key,command[2][key]]))});
  assert.deepEqual(defaults,{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),1);
  await page.addScriptTag({url:'/vimbre-analytics.js'});
  assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),1);
  assert.deepEqual(errors,[]);
  await context.close();
  const noJs=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const staticPage=await noJs.newPage();
  await staticPage.goto('http://127.0.0.1:5174/');
  await staticPage.getByRole('heading',{name:'Your tools track the what. Vimbre keeps the why.'}).waitFor();
  assert.equal(await staticPage.locator('h1').count(),1);
  await noJs.close();
  console.log('Landing browser checks passed: 3D hero previews, integrations, CTA styling, sample demo, pricing, mobile, analytics and static rendering.');
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1});
