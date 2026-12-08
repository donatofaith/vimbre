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
  assert.equal(html.match(/<h1\b[^>]*>(.*?)<\/h1>/)?.[1]?.replace(/<[^>]*>/g,''),'Turn meetings into tasks, decisions and handovers.','Prerendered homepage matches the current headline');
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert(html.includes('application/ld+json'),'Structured data included');
  await page.goto('http://127.0.0.1:5174/');
  const heading=page.getByRole('heading',{name:/^Turn (meetings|chats|emails) into tasks, decisions and handovers\.$/});
  await heading.waitFor();
  assert.equal(await page.locator('h1').count(),1);
  assert.equal(await page.title(),'Vimbre | Work Continuity Software');
  assert.equal(await page.getByRole('link',{name:'Log in',exact:true}).first().getAttribute('href'),'/login');
  assert.equal(await page.locator('.vh-hero').getByRole('link',{name:'Start free',exact:true}).getAttribute('href'),'/signup');
  assert.equal(await page.locator('.story-scene').count(),0,'Unapproved illustrated story is absent');
  assert.equal(await page.locator('.vh-hero .vgs-object-card').count(),1,'Exactly one scene card');
  assert.equal(await page.locator('.vh-hero :is(.vgs-card,.vgs-frame,.vgs-agency-record)').count(),0);
  assert.equal(await page.locator('.vgs-object-body').count(),1);
  assert.equal(await page.locator('.vgs-object-tag').textContent(),'Scope approved');
  assert(await page.locator('.vgs-object-card').getByText('Keep the agreed retainer').isVisible());
  const heroTabs=page.locator('.vh-hero').getByRole('tab');
  assert.deepEqual(await heroTabs.allTextContents(),['Agencies','Consulting','Tech','Recruitment','Real Estate','Non-profits','Individuals']);
  await heroTabs.first().press('ArrowRight');
  assert.equal(await heroTabs.nth(1).getAttribute('aria-selected'),'true');
  assert.equal(await page.locator('.vgs-object-body').getAttribute('src'),'/product/hero/consulting-body.webp');
  assert.equal(await page.locator('.vgs-object-tag').textContent(),'Signed off');
  assert.equal(await page.locator('.vgs-counter').count(),0);
  assert.equal(await page.locator('.vh-hero-copy-block + .vgs-tabs + .vh-hero-actions-block').count(),1,'Tabs precede the CTA block');
  assert(await page.locator('.vgs-object-stage').evaluate(stage=>
   stage.getBoundingClientRect().left-document.querySelector('.vh-hero-copy-block').getBoundingClientRect().right>=64),
   'The desktop stage has a visible gutter from the hero copy');
  assert.match(await page.locator('.vgs-why-text').textContent(),/client signed off the deliverables/);
  assert.equal(await page.locator('.vh-hero .vh-note').textContent(),'No credit card needed. Free for teams up to 3.');
  assert.equal((html.match(/Keep the agreed retainer/g)||[]).length,1,'The Agencies decision appears once in prerendered HTML');
  assert.match(html,/rel="preload" as="image"[^>]*hero-agencies/);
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
  assert.equal(await page.locator('.vh-founder-editorial .vh-founder-message blockquote').count(),1,'Founder quote appears beside the portrait');
  assert.equal(await page.locator('.vh-founder-attribution').count(),0,'Founder name is shown only on the portrait');
  assert.equal(await page.locator('#data-trust-title').count(),0,'The data block is removed');
  assert.equal(await page.locator('.vh-founder-editorial + .vh-trust-links .vh-button').count(),2,'Both calls to action follow the founder story');
  assert.equal(await page.locator('footer a[href="/privacy"]').count(),1,'The privacy policy remains linked in the footer');
  assert.equal(await page.locator('.vp-enterprise').getByRole('link',{name:'Talk to our team'}).getAttribute('href'),'mailto:hello@vimbre.com?subject=Vimbre%20Enterprise');
  assert.equal(await page.locator('#pricing .vp-trial').count(),3,'The pricing section only shows brief trial notes inside paid cards');
  assert.equal(await page.locator('#integrations + #product .vh-three .vh-card').count(),3,'All three scenario cards follow the tools strip');
  assert.equal(await page.locator('#product .vh-three .vh-card').first().getByText('Monday, 9am.',{exact:false}).count(),1);
  assert.equal(await page.locator('#product').getByRole('heading',{name:'Every tool you use stores the task. None of them stores the reason.'}).count(),1);
  assert.equal(await page.locator('#product .vh-comparison > .vh-card').count(),2);
  assert.equal(await page.getByText('Your team already said all of this.',{exact:false}).count(),0);
  assert.equal(await page.locator('#product + #how-it-works').count(),1,'How it works follows the comparison section');
  assert.equal(await page.locator('#how-it-works .hiw-step').count(),3,'Three live steps retained');
  assert.equal(await page.locator('#how-it-works img').count(),0,'Scenes render as HTML');
  const stage=page.locator('#how-it-works .hiw-stage');
  assert.equal(await stage.locator('.hiw-scene[data-active="true"]').count(),1);
  await stage.getByRole('button',{name:'Extract',exact:true}).press('Enter');
  assert.equal(await page.locator('#steps-title').evaluate(el=>getComputedStyle(el).textAlign),'center');
  const save=stage.getByRole('button',{name:'Save 3 drafts'});
  await save.press('Space');
  await stage.getByRole('button',{name:'Saved ✓'}).waitFor();
  await page.getByRole('button',{name:'It keeps working for you'}).waitFor();
  await stage.locator('.hiw-scene[data-active="true"]').getByText('Ada is away from Monday').waitFor();
  assert.equal(await page.locator('#pricing .vp-plans article[data-popular="true"]').count(),1,'One recommended plan remains');

  assert.equal(await page.getByRole('navigation',{name:'Public'}).getByRole('link',{name:'Product',exact:true}).getAttribute('href'),'/#product-demo');
  await page.getByRole('navigation',{name:'Public'}).getByRole('link',{name:'How it works',exact:true}).click();
  await page.waitForURL('**/#how-it-works');
  await page.locator('#how-it-works').getByRole('heading',{name:'How it works',exact:true}).waitFor();
  await page.getByRole('navigation',{name:'Public'}).getByRole('link',{name:'Product',exact:true}).click();
  await page.waitForURL('**/#product-demo');

  const demo=page.locator('#product-demo');
  await page.getByRole('link',{name:'Try it below'}).click();
  await page.waitForURL('**/#product-demo');
  await demo.getByRole('heading',{name:'Test Vimbre at work',exact:true}).waitFor();
  assert.equal(await demo.locator('.sample-eyebrow:has(+ #sample-title)').textContent(),'Try the demo');
  assert.equal(await demo.getByRole('tab').count(),0);
  assert.match(await demo.locator('.sample-messages').textContent(),/revised quote/);
  assert.match(await demo.locator('.sample-messages').textContent(),/supplier has already confirmed it/);
  assert.equal(await demo.locator('.sample-after').isVisible(),false);
  await demo.getByRole('button',{name:'Extract this'}).click();
  await demo.getByRole('heading',{name:'Result',exact:true}).waitFor();
  assert.equal(await demo.locator('[aria-live="polite"] .vgs-row').count(),3);
  await demo.getByRole('button',{name:'Generate handover',exact:true}).click();
  await demo.locator('.sample-handover pre').waitFor();
  assert.equal(await demo.getByRole('link',{name:'Start free'}).getAttribute('href'),'/signup');
  assert.equal(await demo.locator('.sample-grid + .sample-after').count(),1,'The actions sit below both demo panels');
  assert(await demo.locator('.sample-after').evaluate(actions=>{
   const [primary,secondary]=actions.children;
   return getComputedStyle(primary).backgroundColor==='rgb(37, 99, 196)' &&
    getComputedStyle(secondary).color==='rgb(165, 205, 255)';
  }),'The actions use a blue primary fill and readable blue secondary text');
  await demo.getByRole('button',{name:'Try again'}).click();
  assert(await demo.getByRole('button',{name:'Extract this'}).evaluate(el=>document.activeElement===el));
  assert.equal(await page.locator('#live-title').count(),0);
  assert.equal(await page.locator('[aria-labelledby="audience-title"]').count(),0);
  assert.equal(await page.locator('footer').getByRole('link',{name:'Handover',exact:true}).getAttribute('href'),'/use-cases/handover');
  const socials=page.locator('.public-footer-socials a');
  assert.equal(await socials.count(),4);
  assert(await socials.evaluateAll(links=>links.every(link=>link.target==='_blank'&&link.rel==='noopener noreferrer'&&link.ariaLabel)));
  assert.equal(await page.locator('.vh-founder-portrait figcaption span').textContent(),'Founder');
  const plans=page.locator('.vp-plans > article');
  assert.equal(await plans.count(),4);
  assert(!(await plans.first().locator('li').allInnerTexts()).includes('3 AI requests per day'));
  assert((await plans.first().locator('li').allInnerTexts()).includes('15 AI requests per month'));
  assert.equal(await plans.nth(1).getByRole('link',{name:'Start 14-day trial'}).getAttribute('href'),'/signup?plan=starter&interval=month');
  assert((await page.locator('#pricing').innerText()).includes('14-day trial'));
  for (const index of [1,2,3]) assert.equal(await plans.nth(index).locator('.vp-trial').textContent(),'14 days free · No card required');
  for(const width of [320,360,390,430,640,768,834,899,900,1023,1024,1366,1440,1920]){
   await page.setViewportSize({width,height:900});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal overflow at '+width);
   assert.equal(await stage.isVisible(),width>=900);
   assert.equal(await page.locator('.hiw-mobile-scene:visible').count(),width>=900?0:3);
   const closing=await page.locator('.vh-closing h2').evaluate(element=>({center:element.getBoundingClientRect().x+element.getBoundingClientRect().width/2,alignment:getComputedStyle(element).textAlign}));
   assert(Math.abs(closing.center-width/2)<4&&closing.alignment==='center','Closing headline centered at '+width);
   const order=await plans.evaluateAll(cards=>cards.map(card=>({name:card.querySelector('h3').textContent,r:card.getBoundingClientRect()})).sort((a,b)=>Math.abs(a.r.y-b.r.y)>2?a.r.y-b.r.y:a.r.x-b.r.x).map(card=>card.name));
   assert.deepEqual(order,['Free','Starter','Growth','Business'],'Pricing card order at '+width+'px');
   if(width<640){
    const rows=await plans.evaluateAll(cards=>new Set(cards.map(card=>Math.round(card.getBoundingClientRect().top))).size);
    assert.equal(rows,4,'Pricing cards stack at '+width+'px');
   }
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
   if (width === 1366) {
    const fontSize = selector => page.locator(selector).evaluate(node => parseFloat(getComputedStyle(node).fontSize));
    assert(await fontSize('#hero-title') <= 44, 'Hero headline stays within the laptop type scale');
    for (const selector of ['#steps-title', '#sample-title', '#pricing-title', '#closing-title']) {
     assert(await fontSize(selector) <= 36, 'Homepage section heading stays within the laptop type scale: '+selector);
    }
   }
   if (width === 390 || width === 1366) {
    const heights = await page.locator('.vh-hero .vh-actions .vh-button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));
    assert.deepEqual(heights, width === 390 ? [44,44] : [40,40], 'Hero button heights at '+width+'px');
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
  const mobileSteps=page.locator('.hiw-step');
  await mobileSteps.first().getByRole('button',{name:'Extract',exact:true}).click();
  assert.equal(await mobileSteps.nth(1).getAttribute('data-active'),'true');
  await mobileSteps.nth(1).getByRole('button',{name:'Save 3 drafts'}).click();
  await mobileSteps.nth(1).getByRole('button',{name:'Saved ✓'}).waitFor();
  await page.waitForFunction(()=>document.querySelectorAll('.hiw-step')[2]?.dataset.active==='true');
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
  await staticPage.getByRole('heading',{name:/^Turn (meetings|chats|emails) into tasks, decisions and handovers\.$/}).waitFor();
  assert.equal(await staticPage.locator('h1').count(),1);
  assert.equal(await staticPage.locator('#live-title').count(),0);
  await staticPage.locator('#product-demo').getByRole('heading',{name:'Test Vimbre at work',exact:true}).waitFor();
  assert.equal(await staticPage.locator('.hiw-mobile-scene:visible').count(),3);
  await noJs.close();
  console.log('Landing browser checks passed: 3D hero previews, integrations, CTA styling, sample demo, pricing, mobile, analytics and static rendering.');
 }finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.httpServer.close(resolve));
 }
})().catch(error=>{console.error(error);process.exitCode=1});
